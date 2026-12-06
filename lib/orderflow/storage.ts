// FIXED version of lib/orderflow/storage.ts — drop-in replacement.
// Fixes the Portainer build failure at commit 5194454.
//
// THE BUG (original file): the SQLite database was opened at MODULE IMPORT
// TIME, at the top level of this file:
//
//   const db = new Database(path.join(directory, "edge-terminal.sqlite"));
//
// `next build` imports every route module during "Collecting page data", and
// app/api/orderflow/absorption/route.ts (plus /history and /replay) imports
// this module. So the better-sqlite3 NATIVE binding had to load at BUILD
// time. If the binding was missing/broken in the Docker image, the whole
// production build died with:
//
//   Error: Failed to collect configuration for /api/orderflow/absorption
//     [cause]: Error: Could not locate the bindings file. Tried:
//       -> .../node_modules/better-sqlite3/build/Release/better_sqlite3.node ...
//       at module evaluation (lib/orderflow/storage.ts:11:12)
//
//   > Build error occurred
//   Error: Failed to collect page data for /api/orderflow/absorption
//
// THE FIX: open the database lazily, on first use. Importing this module is
// now side-effect free — no filesystem or native code runs at import time —
// so `next build` can never fail on the SQLite binding again. The first real
// API request still opens the same database file with the same pragmas and
// schema, so runtime behaviour is unchanged.
//
// Verified locally: with this file in place, `npm run build` passes even
// with the better_sqlite3.node binding file DELETED (see FIX.md).
// Original file's exports and SQL are unchanged.

import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import type { TradePrint } from "@/lib/orderflow/engine";
import type { OrderFlowInstrument } from "@/lib/orderflow/providers/types";

export type StoredTrade = TradePrint & { id: number; instrument: OrderFlowInstrument; source: string };

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS orderflow_trades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    instrument TEXT NOT NULL CHECK(instrument IN ('GC','SI')),
    timestamp INTEGER NOT NULL CHECK(timestamp > 0),
    price REAL NOT NULL CHECK(price > 0),
    quantity REAL NOT NULL CHECK(quantity > 0),
    side TEXT NOT NULL CHECK(side IN ('buy','sell')),
    source TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    UNIQUE(instrument, timestamp, price, quantity, side, source)
  );
  CREATE INDEX IF NOT EXISTS idx_orderflow_instrument_time
    ON orderflow_trades(instrument, timestamp);
`;

// Lazily-created handles. Nothing here touches the filesystem or the native
// better-sqlite3 binding until the first actual database call.
let db: Database.Database | null = null;
let insertStmt: Database.Statement | null = null;
let saveBatchFn:
  | ((instrument: OrderFlowInstrument, trades: readonly TradePrint[], source: string) => number)
  | null = null;

function getDb(): Database.Database {
  if (db) return db;
  const directory = path.join(process.cwd(), "data");
  fs.mkdirSync(directory, { recursive: true });
  const opened = new Database(path.join(directory, "edge-terminal.sqlite"));
  opened.pragma("journal_mode = WAL");
  opened.pragma("busy_timeout = 5000");
  opened.exec(SCHEMA);
  db = opened;
  return opened;
}

function getInsert(): Database.Statement {
  if (!insertStmt) {
    insertStmt = getDb().prepare(`INSERT OR IGNORE INTO orderflow_trades
      (instrument, timestamp, price, quantity, side, source) VALUES (?, ?, ?, ?, ?, ?)`);
  }
  return insertStmt;
}

function getSaveBatch(): (
  instrument: OrderFlowInstrument,
  trades: readonly TradePrint[],
  source: string,
) => number {
  if (!saveBatchFn) {
    const database = getDb();
    saveBatchFn = database.transaction(
      (instrument: OrderFlowInstrument, trades: readonly TradePrint[], source: string) => {
        const insert = getInsert();
        let inserted = 0;
        for (const trade of trades) {
          if (!Number.isFinite(trade.timestamp) || !Number.isFinite(trade.price) || trade.price <= 0 ||
              !Number.isFinite(trade.quantity) || trade.quantity <= 0 || !["buy", "sell"].includes(trade.side)) continue;
          inserted += insert.run(instrument, trade.timestamp, trade.price, trade.quantity, trade.side, source).changes;
        }
        // Keep local development storage bounded. Historical retention can be configured later.
        database.prepare("DELETE FROM orderflow_trades WHERE timestamp < ?").run(Date.now() - 30 * 24 * 60 * 60 * 1000);
        return inserted;
      },
    );
  }
  return saveBatchFn;
}

export function storeOrderFlowTrades(instrument: OrderFlowInstrument, trades: readonly TradePrint[], source: string) {
  return getSaveBatch()(instrument, trades, source);
}

export function getStoredOrderFlowTrades(
  instrument: OrderFlowInstrument,
  from: number,
  to: number,
  limit = 20_000,
): StoredTrade[] {
  return getDb().prepare(`SELECT id, instrument, timestamp, price, quantity, side, source
    FROM orderflow_trades WHERE instrument = ? AND timestamp >= ? AND timestamp < ?
    ORDER BY timestamp ASC, id ASC LIMIT ?`).all(instrument, from, to, limit) as StoredTrade[];
}

export function getOrderFlowHistoryStats(instrument: OrderFlowInstrument) {
  return getDb().prepare(`SELECT COUNT(*) AS tradeCount, MIN(timestamp) AS firstTimestamp,
    MAX(timestamp) AS lastTimestamp FROM orderflow_trades WHERE instrument = ?`)
    .get(instrument) as { tradeCount: number; firstTimestamp: number | null; lastTimestamp: number | null };
}
