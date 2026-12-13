import type { Candle, SymbolInfo, Timeframe } from "@/lib/types";
import { timeframeMinutes } from "@/lib/symbols";

function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Small deterministic PRNG so the demo chart is stable across reloads. */
export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rand: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rand();
  while (v === 0) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const VOL_BY_CATEGORY: Record<string, number> = {
  Forex: 0.00055,
  Metals: 0.0011,
  Indices: 0.0013,
  Crypto: 0.0038,
  Energy: 0.0022,
};

function isWeekend(seconds: number, category: string): boolean {
  if (category === "Crypto") return false;
  const day = new Date(seconds * 1000).getUTCDay();
  return day === 0 || day === 6;
}

/**
 * Deterministic synthetic candles for local work and for the cTrader fallback.
 * The series is rescaled so the newest close sits near the symbol reference price.
 */
export function demoCandles(symbol: SymbolInfo, timeframe: Timeframe, count: number): Candle[] {
  const minutes = timeframeMinutes(timeframe);
  const stepSeconds = minutes * 60;
  const rand = mulberry32(hash(`${symbol.id}:${timeframe}:${new Date().toISOString().slice(0, 10)}`));

  const times: number[] = [];
  let cursor = Math.floor(Date.now() / 1000 / stepSeconds) * stepSeconds;
  let guard = 0;
  while (times.length < count && guard < count * 8) {
    if (!isWeekend(cursor, symbol.category)) times.push(cursor);
    cursor -= stepSeconds;
    guard++;
  }
  times.reverse();

  const baseVol = (VOL_BY_CATEGORY[symbol.category] ?? 0.001) * Math.sqrt(Math.max(1, minutes / 60));
  let price = symbol.basePrice * (0.97 + rand() * 0.06);
  let trendBias = (rand() - 0.5) * baseVol * 0.9;

  const candles: Candle[] = [];
  for (let i = 0; i < times.length; i++) {
    if (i % 35 === 0) trendBias = (rand() - 0.5) * baseVol * 1.1;
    const shock = gaussian(rand) * baseVol;
    const open = price;
    const close = Math.max(open * (1 + shock + trendBias), 0.0001);
    const wick = Math.abs(gaussian(rand)) * baseVol * open * 0.7;
    const high = Math.max(open, close) + wick;
    const low = Math.max(0.0001, Math.min(open, close) - wick);
    const volume = Math.round(400 + rand() * 4200 * (1 + Math.abs(shock) / baseVol / 3));

    candles.push({ time: times[i], open, high, low, close, volume });
    price = close;
  }

  const lastClose = candles[candles.length - 1].close;
  const factor = symbol.basePrice / lastClose;
  const digits = symbol.digits;

  return candles.map((c) => ({
    time: c.time,
    open: Number((c.open * factor).toFixed(digits)),
    high: Number((c.high * factor).toFixed(digits)),
    low: Number((c.low * factor).toFixed(digits)),
    close: Number((c.close * factor).toFixed(digits)),
    volume: c.volume,
  }));
}
