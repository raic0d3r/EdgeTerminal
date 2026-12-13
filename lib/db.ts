import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const DB_PATH = process.env.DATABASE_PATH || path.join(DATA_DIR, "edgeterminal.db");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  plan TEXT NOT NULL DEFAULT 'free',
  status TEXT NOT NULL DEFAULT 'active',
  created_at INTEGER NOT NULL,
  last_login_at INTEGER
);

CREATE TABLE IF NOT EXISTS features (
  key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'free',
  enabled INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS user_features (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  feature_key TEXT NOT NULL REFERENCES features(key) ON DELETE CASCADE,
  enabled INTEGER NOT NULL,
  PRIMARY KEY (user_id, feature_key)
);

CREATE TABLE IF NOT EXISTS watchlist (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  symbol TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(user_id, symbol)
);

CREATE TABLE IF NOT EXISTS audit_log (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  action TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pine_scripts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(user_id, name)
);

CREATE TABLE IF NOT EXISTS ticks (
  symbol TEXT NOT NULL,
  time INTEGER NOT NULL,
  bid REAL,
  ask REAL,
  PRIMARY KEY (symbol, time)
);

CREATE INDEX IF NOT EXISTS ticks_symbol_time ON ticks (symbol, time);

CREATE TABLE IF NOT EXISTS tick_coverage (
  symbol TEXT NOT NULL,
  from_ms INTEGER NOT NULL,
  to_ms INTEGER NOT NULL,
  fetched_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS chart_state (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  document TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
`;

export const DEFAULT_FEATURES: {
  key: string;
  name: string;
  description: string;
  tier: "free" | "pro";
  sortOrder: number;
}[] = [
  {
    key: "chart.live",
    name: "Live chart",
    description: "Candlestick chart with zoom, crosshair and volume.",
    tier: "free",
    sortOrder: 10,
  },
  {
    key: "chart.timeframes.pro",
    name: "H4, D1 and W1 timeframes",
    description: "Higher timeframes for swing analysis.",
    tier: "pro",
    sortOrder: 20,
  },
  {
    key: "watchlist",
    name: "Watchlist",
    description: "Save symbols for fast access.",
    tier: "free",
    sortOrder: 30,
  },
  {
    key: "analysis.indicators",
    name: "Indicator panel",
    description: "RSI, MACD, ATR, Bollinger Bands and moving averages.",
    tier: "free",
    sortOrder: 40,
  },
  {
    key: "analysis.signals",
    name: "Signal engine and trade levels",
    description: "Weighted bias score, confidence, stop and target levels.",
    tier: "pro",
    sortOrder: 50,
  },
  {
    key: "analysis.levels",
    name: "Support, resistance and pivots",
    description: "Swing levels and classic pivot points.",
    tier: "pro",
    sortOrder: 60,
  },
  {
    key: "analysis.volume_profile",
    name: "Volume profile and footprint",
    description: "Volume at price, point of control, value area and estimated footprint levels.",
    tier: "pro",
    sortOrder: 55,
  },
  {
    key: "analysis.liquidity_heatmap",
    name: "Institutional liquidity heatmap",
    description: "Price and time activity map with depth profile and liquidity zones.",
    tier: "pro",
    sortOrder: 65,
  },
  {
    key: "analysis.book_depth",
    name: "Institutional liquidity and book depth map",
    description: "Liquidity zones from swing highs, swing lows and volume nodes.",
    tier: "pro",
    sortOrder: 66,
  },
  {
    key: "analysis.scorecard",
    name: "Master scorecard and key levels",
    description: "Bias score, technical summary, timeframe alignment and key levels.",
    tier: "pro",
    sortOrder: 67,
  },
  {
    key: "analysis.cot",
    name: "COT institutional sentiment",
    description: "Weekly CFTC gold positioning, retail proxy and 16-week net smart money history.",
    tier: "pro",
    sortOrder: 68,
  },
  {
    key: "analysis.correlation",
    name: "Intermarket correlation heatmap",
    description: "Pearson correlation of aligned daily returns for gold, silver, DXY, US10Y and SPY.",
    tier: "pro",
    sortOrder: 69,
  },
  {
    key: "analysis.journal",
    name: "Trade journal and analytics",
    description: "Log trades with emotion, session and notes, then review win rate and simple insights.",
    tier: "pro",
    sortOrder: 70,
  },
  {
    key: "export.csv",
    name: "CSV export",
    description: "Download the candles and the analysis as CSV.",
    tier: "pro",
    sortOrder: 80,
  },
];

type DB = Database.Database;

const globalCache = globalThis as unknown as { __etDb?: DB };

function seed(db: DB): void {
  const insertFeature = db.prepare(`
    INSERT INTO features (key, name, description, tier, enabled, sort_order)
    VALUES (@key, @name, @description, @tier, 1, @sortOrder)
    ON CONFLICT(key) DO UPDATE SET name = excluded.name, description = excluded.description
  `);
  db.transaction(() => {
    for (const f of DEFAULT_FEATURES) insertFeature.run(f);
  })();

  const count = db.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number };
  if (count.n > 0) return;

  const now = Date.now();
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@edgeterminal.local").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@12345";
  const demoPassword = "Trader@12345";

  const insertUser = db.prepare(`
    INSERT INTO users (id, email, name, password_hash, role, plan, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'active', ?)
  `);

  db.transaction(() => {
    insertUser.run(
      crypto.randomUUID(),
      adminEmail,
      "Administrator",
      bcrypt.hashSync(adminPassword, 10),
      "admin",
      "pro",
      now,
    );
    insertUser.run(
      crypto.randomUUID(),
      "trader@edgeterminal.local",
      "Demo Trader",
      bcrypt.hashSync(demoPassword, 10),
      "user",
      "free",
      now,
    );
  })();
}

function init(): DB {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);
  seed(db);
  return db;
}

export function getDb(): DB {
  if (!globalCache.__etDb) globalCache.__etDb = init();
  return globalCache.__etDb;
}

export function logAudit(actorId: string | null, action: string, detail: string): void {
  getDb()
    .prepare("INSERT INTO audit_log (id, actor_id, action, detail, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(crypto.randomUUID(), actorId, action, detail, Date.now());
}
