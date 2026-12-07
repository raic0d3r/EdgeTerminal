-- Persistent, per-user broker candle history for cached chart rendering.
-- Apply once to the existing Edge Terminal PostgreSQL database.
CREATE TABLE IF NOT EXISTS market_candles (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('ctrader', 'exness')),
  symbol text NOT NULL,
  interval text NOT NULL,
  candle_time timestamptz NOT NULL,
  open double precision NOT NULL,
  high double precision NOT NULL,
  low double precision NOT NULL,
  close double precision NOT NULL,
  volume double precision,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, provider, symbol, interval, candle_time)
);
CREATE INDEX IF NOT EXISTS market_candles_lookup_idx
  ON market_candles (user_id, provider, symbol, interval, candle_time DESC);
