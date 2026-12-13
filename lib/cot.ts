/** CFTC Commitments of Traders data for the institutional sentiment block. */

export type CotWeek = { date: string; net: number; long: number; short: number };
export type CotGroup = { long: number; short: number; net: number };

export type CotSnapshot = {
  contract: string;
  exchange: string;
  unit: string;
  reportDate: string;
  openInterest: number;
  smart: CotGroup;
  commercial: CotGroup;
  small: CotGroup;
  wowChange: number;
  wowPct: number | null;
  bullish: boolean;
  history: CotWeek[];
  fetchedAt: number;
  error?: string;
};

type Row = Record<string, string>;

const ENDPOINT = "https://publicreporting.cftc.gov/resource/72hh-3qpy.json";
const TTL = 6 * 60 * 60 * 1000;
const WEEKS = 16;

const globalCache = globalThis as unknown as {
  __etCot?: { snapshot: CotSnapshot; expires: number };
};

function num(row: Row, key: string): number {
  const value = Number(row[key]);
  return Number.isFinite(value) ? value : 0;
}

function group(long: number, short: number): CotGroup {
  return { long, short, net: long - short };
}

/** Read the weekly gold report from CFTC. One call every six hours is enough. */
export async function getCot(): Promise<CotSnapshot> {
  const hit = globalCache.__etCot;
  if (hit && hit.expires > Date.now()) return hit.snapshot;

  const snapshot: CotSnapshot = {
    contract: "GOLD",
    exchange: "COMEX",
    unit: "contracts of 100 troy ounces",
    reportDate: "",
    openInterest: 0,
    smart: { long: 0, short: 0, net: 0 },
    commercial: { long: 0, short: 0, net: 0 },
    small: { long: 0, short: 0, net: 0 },
    wowChange: 0,
    wowPct: null,
    bullish: false,
    history: [],
    fetchedAt: Date.now(),
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const query = `?$where=contract_market_name='GOLD'&$order=report_date_as_yyyy_mm_dd DESC&$limit=${WEEKS}`;
    const res = await fetch(ENDPOINT + encodeURI(query), {
      signal: controller.signal,
      headers: { "User-Agent": "EdgeTerminal/1.0" },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(String(res.status));
    const rows = (await res.json()) as Row[];
    if (!Array.isArray(rows) || rows.length === 0) throw new Error("empty");

    const latest = rows[0];
    snapshot.contract = latest.commodity_name || latest.contract_market_name || "GOLD";
    snapshot.exchange = (latest.cftc_market_code || "CMX").trim();
    snapshot.unit = latest.contract_units || "contracts";
    snapshot.reportDate = (latest.report_date_as_yyyy_mm_dd || "").slice(0, 10);
    snapshot.openInterest = num(latest, "open_interest_all");

    // Managed money is the speculative side. Commercials are producers and swap dealers.
    // Non-reportable positions are the small accounts, the closest public retail proxy.
    snapshot.smart = group(num(latest, "m_money_positions_long_all"), num(latest, "m_money_positions_short_all"));
    snapshot.commercial = group(
      num(latest, "prod_merc_positions_long") + num(latest, "swap_positions_long_all"),
      num(latest, "prod_merc_positions_short") + num(latest, "swap__positions_short_all"),
    );
    snapshot.small = group(num(latest, "nonrept_positions_long_all"), num(latest, "nonrept_positions_short_all"));

    snapshot.history = rows
      .slice()
      .reverse()
      .map((row) => ({
        date: (row.report_date_as_yyyy_mm_dd || "").slice(0, 10),
        net: num(row, "m_money_positions_long_all") - num(row, "m_money_positions_short_all"),
        long: num(row, "m_money_positions_long_all"),
        short: num(row, "m_money_positions_short_all"),
      }));

    const previous = snapshot.history[snapshot.history.length - 2];
    snapshot.wowChange = previous ? snapshot.smart.net - previous.net : 0;
    snapshot.wowPct =
      previous && previous.net !== 0 ? (snapshot.wowChange / Math.abs(previous.net)) * 100 : null;
    snapshot.bullish = snapshot.smart.net >= 0;
  } catch {
    snapshot.error = "The CFTC report did not answer. Try again later.";
  } finally {
    clearTimeout(timer);
  }

  globalCache.__etCot = { snapshot, expires: Date.now() + TTL };
  return snapshot;
}
