/** Intermarket correlation from aligned daily closes. */

import { loadMarket } from "@/lib/market";
import { getSymbol } from "@/lib/symbols";

export type CorrAsset = { id: string; label: string; detail: string };

export type CorrelationSnapshot = {
  window: number;
  observations: number;
  from: string;
  to: string;
  assets: CorrAsset[];
  matrix: number[][];
  fetchedAt: number;
  note: string;
  demo: boolean;
  error?: string;
};

const ASSETS: CorrAsset[] = [
  { id: "XAU", label: "XAU", detail: "Gold Spot (XAU/USD)" },
  { id: "XAG", label: "XAG", detail: "Silver Spot (XAG/USD)" },
  { id: "DXY", label: "DXY", detail: "US Dollar index (FRED broad measure)" },
  { id: "US10Y", label: "US10Y", detail: "US 10-year Treasury yield" },
  { id: "SPY", label: "SPY", detail: "S&P 500 index" },
];

const TTL = 60 * 60 * 1000;
const globalCache = globalThis as unknown as {
  __etCorr?: Map<number, { snapshot: CorrelationSnapshot; expires: number }>;
};

function cache(): Map<number, { snapshot: CorrelationSnapshot; expires: number }> {
  if (!globalCache.__etCorr) globalCache.__etCorr = new Map();
  return globalCache.__etCorr;
}

async function fredSeries(id: string): Promise<Map<string, number>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  const map = new Map<string, number>();
  try {
    const res = await fetch(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}`, {
      signal: controller.signal,
      headers: { "User-Agent": "EdgeTerminal/1.0" },
      cache: "no-store",
    });
    if (!res.ok) return map;
    const text = await res.text();
    for (const line of text.trim().split("\n").slice(1)) {
      const [date, raw] = line.split(",");
      const value = Number(raw);
      if (!date || raw === "." || !Number.isFinite(value) || value <= 0) continue;
      map.set(date.trim(), value);
    }
    return map;
  } catch {
    return map;
  } finally {
    clearTimeout(timer);
  }
}

async function marketCloses(symbolId: string): Promise<{ map: Map<string, number>; demo: boolean }> {
  const symbol = getSymbol(symbolId);
  const map = new Map<string, number>();
  if (!symbol) return { map, demo: false };
  try {
    const data = await loadMarket({
      symbol,
      timeframe: "D1",
      count: 320,
      includeSignals: false,
      includeIndicators: false,
      includeLevels: false,
    });
    for (const candle of data.candles) {
      const date = new Date(candle.time * 1000).toISOString().slice(0, 10);
      map.set(date, candle.close);
    }
    return { map, demo: data.source === "demo" };
  } catch {
    /* an empty map removes the asset from the matrix */
    return { map, demo: false };
  }
}

function pearson(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 3) return 0;
  const meanA = a.reduce((sum, value) => sum + value, 0) / n;
  const meanB = b.reduce((sum, value) => sum + value, 0) / n;
  let cov = 0;
  let varA = 0;
  let varB = 0;
  for (let index = 0; index < n; index += 1) {
    const da = a[index] - meanA;
    const db = b[index] - meanB;
    cov += da * db;
    varA += da * da;
    varB += db * db;
  }
  if (varA === 0 || varB === 0) return 0;
  return cov / Math.sqrt(varA * varB);
}

/** Daily percentage change between two close series on the same dates. */
function percentChanges(series: Map<string, number>, dates: string[]): number[] {
  const values: number[] = [];
  for (let index = 1; index < dates.length; index += 1) {
    const previous = series.get(dates[index - 1]);
    const current = series.get(dates[index]);
    if (previous === undefined || current === undefined || previous === 0) {
      values.push(0);
    } else {
      values.push(((current - previous) / previous) * 100);
    }
  }
  return values;
}

/** The matrix for one lookback window. One cached call an hour per window. */
export async function getCorrelation(windowDays: number): Promise<CorrelationSnapshot> {
  const window = [30, 60, 90, 180].includes(windowDays) ? windowDays : 90;
  const hit = cache().get(window);
  if (hit && hit.expires > Date.now()) return hit.snapshot;

  const [goldFeed, silverFeed, dollar, tenYear, spx] = await Promise.all([
    marketCloses("XAUUSD"),
    marketCloses("XAGUSD"),
    fredSeries("DTWEXBGS"),
    fredSeries("DGS10"),
    fredSeries("SP500"),
  ]);

  const gold = goldFeed.map;
  const silver = silverFeed.map;
  const maps = [gold, silver, dollar, tenYear, spx];
  const usable = ASSETS.filter((_, index) => maps[index].size > 0);
  const usableMaps = maps.filter((map) => map.size > 0);

  // Keep only the dates that every source shares, then take the window.
  const shared = [...usableMaps[0].keys()].filter((date) => usableMaps.every((map) => map.has(date))).sort();
  const dates = shared.slice(-(window + 1));

  const snapshot: CorrelationSnapshot = {
    window,
    observations: Math.max(0, dates.length - 1),
    from: dates[0] ?? "",
    to: dates[dates.length - 1] ?? "",
    assets: usable,
    matrix: [],
    fetchedAt: Date.now(),
    note: "Pearson correlation of aligned daily percentage changes.",
    demo: goldFeed.demo || silverFeed.demo,
  };

  if (!usableMaps.length || dates.length < 10) {
    snapshot.error = "Not enough shared daily data to build the matrix.";
    snapshot.matrix = usable.map((_, row) => usable.map((__, col) => (row === col ? 1 : 0)));
  } else {
    const series = usableMaps.map((map) => percentChanges(map, dates));
    snapshot.matrix = usable.map((_, row) =>
      usable.map((__, col) => (row === col ? 1 : Number(pearson(series[row], series[col]).toFixed(2)))),
    );
    snapshot.observations = dates.length - 1;
  }

  cache().set(window, { snapshot, expires: Date.now() + TTL });
  return snapshot;
}
