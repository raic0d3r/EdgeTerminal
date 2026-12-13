import { getDb } from "@/lib/db";
import type { CTraderTick } from "@/lib/ctrader/client";
import type { SymbolInfo } from "@/lib/types";
import { marketSession, resetMarketSession } from "@/lib/market";
import { mergeRanges, missingRanges, type TimeRange } from "@/lib/market/ranges";

/** Keep this many days of ticks in SQLite; older rows are pruned on write. */
const KEEP_DAYS = 30;
/** One cTrader request covers one week at most. */
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Historical ticks for one symbol.
 *
 * Stored ticks are served from SQLite. A request only fetches the gaps in the stored
 * coverage — usually just the time since the last call — never the whole window again.
 * cTrader gives prices only: each tick is one unit of tick volume.
 */
export async function loadTicks(
  symbol: SymbolInfo,
  fromMs: number,
  toMs: number,
): Promise<CTraderTick[]> {
  const from = Math.floor(fromMs);
  const to = Math.floor(toMs);
  const db = getDb();

  const covered = db
    .prepare("SELECT from_ms AS \"from\", to_ms AS \"to\" FROM tick_coverage WHERE symbol = ?")
    .all(symbol.id) as TimeRange[];
  const gaps = missingRanges(covered, from, to);

  if (gaps.length) {
    const session = await marketSession();
    const fetched: CTraderTick[] = [];
    try {
      for (const gap of gaps) {
        for (let start = gap.from; start <= gap.to; start += WEEK_MS) {
          const end = Math.min(gap.to, start + WEEK_MS - 1);
          fetched.push(...(await session.ticks(symbol.name, start, end)));
        }
      }
    } catch (error) {
      resetMarketSession();
      throw error;
    }

    saveTicks(symbol.id, fetched);
    recordCoverage(symbol.id, gaps);
  }

  return readTicks(symbol.id, from, to);
}

function readTicks(symbolId: string, from: number, to: number): CTraderTick[] {
  const rows = getDb()
    .prepare("SELECT time, bid, ask FROM ticks WHERE symbol = ? AND time BETWEEN ? AND ? ORDER BY time")
    .all(symbolId, from, to) as { time: number; bid: number | null; ask: number | null }[];

  return rows.map((r) => ({
    time: r.time,
    ...(r.bid === null ? {} : { bid: r.bid }),
    ...(r.ask === null ? {} : { ask: r.ask }),
  }));
}

function saveTicks(symbolId: string, ticks: CTraderTick[]): void {
  if (!ticks.length) return;
  const db = getDb();
  const insert = db.prepare(
    "INSERT OR IGNORE INTO ticks (symbol, time, bid, ask) VALUES (?, ?, ?, ?)",
  );
  db.transaction(() => {
    for (const t of ticks) insert.run(symbolId, t.time, t.bid ?? null, t.ask ?? null);
    db.prepare("DELETE FROM ticks WHERE symbol = ? AND time < ?").run(
      symbolId,
      Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000,
    );
  })();
}

/** Add the fetched gaps to the coverage table and fold it back into few spans. */
function recordCoverage(symbolId: string, gaps: readonly TimeRange[]): void {
  const db = getDb();
  const now = Date.now();
  const insert = db.prepare(
    "INSERT INTO tick_coverage (symbol, from_ms, to_ms, fetched_at) VALUES (?, ?, ?, ?)",
  );

  db.transaction(() => {
    for (const gap of gaps) insert.run(symbolId, gap.from, gap.to, now);
    const rows = db
      .prepare("SELECT from_ms AS \"from\", to_ms AS \"to\" FROM tick_coverage WHERE symbol = ?")
      .all(symbolId) as TimeRange[];
    const merged = mergeRanges(rows);
    db.prepare("DELETE FROM tick_coverage WHERE symbol = ?").run(symbolId);
    for (const range of merged) insert.run(symbolId, range.from, range.to, now);
  })();
}

/** How many ticks are stored for a symbol. Used by the admin connection check. */
export function tickCount(symbolId: string): number {
  const row = getDb().prepare("SELECT COUNT(*) AS n FROM ticks WHERE symbol = ?").get(symbolId) as {
    n: number;
  };
  return row.n;
}
