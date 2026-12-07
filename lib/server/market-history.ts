import { query } from "@/lib/server/db";

export type StoredMarketCandle = {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number | null;
};

export async function saveMarketCandles(input: {
  userId: string;
  provider: "ctrader" | "exness";
  symbol: string;
  interval: string;
  candles: StoredMarketCandle[];
}) {
  if (!input.candles.length) return;
  // Store broker-reported OHLC candles only; no generated or interpolated prices.
  await query(
    `INSERT INTO market_candles
      (user_id, provider, symbol, interval, candle_time, open, high, low, close, volume, updated_at)
     SELECT $1::uuid, $2, $3, $4, c.time, c.open, c.high, c.low, c.close, c.volume, now()
     FROM jsonb_to_recordset($5::jsonb) AS c(
       time timestamptz, open double precision, high double precision,
       low double precision, close double precision, volume double precision
     )
     ON CONFLICT (user_id, provider, symbol, interval, candle_time)
     DO UPDATE SET open = EXCLUDED.open, high = EXCLUDED.high, low = EXCLUDED.low,
       close = EXCLUDED.close, volume = EXCLUDED.volume, updated_at = now()`,
    [input.userId, input.provider, input.symbol, input.interval, JSON.stringify(input.candles.map(c => ({
      time: c.time, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume ?? null,
    })))],
  );
}

export async function loadMarketCandles(input: {
  userId: string;
  provider: "ctrader" | "exness";
  symbol: string;
  interval: string;
  limit: number;
}): Promise<StoredMarketCandle[]> {
  const result = await query<{
    candle_time: Date | string; open: number; high: number; low: number; close: number; volume: number | null;
  }>(
    `SELECT candle_time, open, high, low, close, volume
       FROM market_candles
      WHERE user_id = $1::uuid AND provider = $2 AND symbol = $3 AND interval = $4
      ORDER BY candle_time DESC
      LIMIT $5`,
    [input.userId, input.provider, input.symbol, input.interval, input.limit],
  );
  return result.rows.reverse().map(row => ({
    time: new Date(row.candle_time).toISOString(),
    open: Number(row.open), high: Number(row.high), low: Number(row.low),
    close: Number(row.close), volume: row.volume == null ? null : Number(row.volume),
  }));
}
