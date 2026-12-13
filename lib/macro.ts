/** Macro data for the Fed policy module. The values come from FRED CSV files. */

export type Series = { date: string; value: number }[];

export type MacroSnapshot = {
  fedFunds: { value: number; date: string } | null;
  cpi: { value: number; date: string; yoy: number | null } | null;
  pce: { value: number; date: string; yoy: number | null } | null;
  unemployment: { value: number; date: string; change3m: number | null } | null;
  yield2: { value: number; date: string; change5d: number | null } | null;
  yield10: { value: number; date: string; change5d: number | null } | null;
  pressure: { score: number; label: string; available: number; total: number } | null;
  fetchedAt: number;
  error?: string;
};

const SERIES_IDS = ["DFF", "CPIAUCSL", "PCEPI", "UNRATE", "DGS2", "DGS10"] as const;
type SeriesId = (typeof SERIES_IDS)[number];

const TTL = 60 * 60 * 1000;
const globalCache = globalThis as unknown as {
  __etMacro?: { snapshot: MacroSnapshot; expires: number };
};

async function fetchSeries(id: SeriesId): Promise<Series> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetch(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}`, {
      signal: controller.signal,
      headers: { "User-Agent": "EdgeTerminal/1.0" },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const text = await res.text();
    const rows: Series = [];
    for (const line of text.trim().split("\n").slice(1)) {
      const [date, raw] = line.split(",");
      const value = Number(raw);
      if (!date || raw === "." || !Number.isFinite(value)) continue;
      rows.push({ date: date.trim(), value });
    }
    return rows;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function last(series: Series) {
  return series.length ? series[series.length - 1] : null;
}

/** Value 12 months before the last one, matched on the calendar month. */
function yearAgo(series: Series): number | null {
  const latest = last(series);
  if (!latest) return null;
  const [year, month] = latest.date.split("-");
  const target = `${Number(year) - 1}-${month}`;
  const hit = series.find((row) => row.date.startsWith(target));
  return hit ? hit.value : null;
}

/** Change against the value three monthly observations back. */
function change3m(series: Series): number | null {
  const index = series.length - 4;
  const latest = last(series);
  if (!latest || index < 0) return null;
  return Number((latest.value - series[index].value).toFixed(2));
}

/** Change against five business-day observations back. */
function change5d(series: Series): number | null {
  const index = series.length - 6;
  const latest = last(series);
  if (!latest || index < 0) return null;
  return Number((latest.value - series[index].value).toFixed(2));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function build(series: Record<SeriesId, Series>): MacroSnapshot {
  const fed = last(series.DFF);
  const cpi = last(series.CPIAUCSL);
  const pce = last(series.PCEPI);
  const unemployment = last(series.UNRATE);
  const two = last(series.DGS2);
  const ten = last(series.DGS10);

  const cpiAgo = yearAgo(series.CPIAUCSL);
  const pceAgo = yearAgo(series.PCEPI);

  const snapshot: MacroSnapshot = {
    fedFunds: fed ? { value: fed.value, date: fed.date } : null,
    cpi:
      cpi && cpiAgo
        ? { value: cpi.value, date: cpi.date, yoy: Number((((cpi.value - cpiAgo) / cpiAgo) * 100).toFixed(2)) }
        : null,
    pce:
      pce && pceAgo
        ? { value: pce.value, date: pce.date, yoy: Number((((pce.value - pceAgo) / pceAgo) * 100).toFixed(2)) }
        : null,
    unemployment:
      unemployment !== null
        ? { value: unemployment.value, date: unemployment.date, change3m: change3m(series.UNRATE) }
        : null,
    yield2: two ? { value: two.value, date: two.date, change5d: change5d(series.DGS2) } : null,
    yield10: ten ? { value: ten.value, date: ten.date, change5d: change5d(series.DGS10) } : null,
    pressure: null,
    fetchedAt: Date.now(),
  };

  // Each signal runs from -1 (dovish pressure) to +1 (hawkish pressure).
  const signals: number[] = [];
  const inflation = snapshot.cpi?.yoy ?? snapshot.pce?.yoy ?? null;
  if (inflation !== null) signals.push(clamp((inflation - 2.5) / 1.5, -1, 1));
  if (snapshot.unemployment?.change3m !== null && snapshot.unemployment?.change3m !== undefined) {
    signals.push(clamp(-snapshot.unemployment.change3m / 0.4, -1, 1));
  }
  if (snapshot.yield2?.change5d !== null && snapshot.yield2?.change5d !== undefined) {
    signals.push(clamp(snapshot.yield2.change5d / 0.15, -1, 1));
  }
  if (snapshot.yield10?.change5d !== null && snapshot.yield10?.change5d !== undefined) {
    signals.push(clamp(snapshot.yield10.change5d / 0.15, -1, 1));
  }

  if (signals.length > 0) {
    const score = Math.round((signals.reduce((sum, item) => sum + item, 0) / signals.length) * 100);
    snapshot.pressure = {
      score,
      label: score >= 25 ? "Hawkish pressure" : score <= -25 ? "Dovish pressure" : "Mixed / neutral",
      available: signals.length,
      total: 4,
    };
  }

  if (!snapshot.fedFunds && !snapshot.cpi && !snapshot.unemployment) {
    snapshot.error = "The macro data source did not answer. Try again later.";
  }
  return snapshot;
}

/** Read the macro data. One cached call an hour keeps FRED traffic low. */
export async function getMacro(): Promise<MacroSnapshot> {
  const hit = globalCache.__etMacro;
  if (hit && hit.expires > Date.now()) return hit.snapshot;

  const results = await Promise.all(SERIES_IDS.map((id) => fetchSeries(id)));
  const series = Object.fromEntries(SERIES_IDS.map((id, index) => [id, results[index]])) as Record<
    SeriesId,
    Series
  >;
  const snapshot = build(series);
  globalCache.__etMacro = { snapshot, expires: Date.now() + TTL };
  return snapshot;
}
