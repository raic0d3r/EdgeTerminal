import type { Candle, SymbolInfo, Timeframe } from "@/lib/types";
import { timeframeMinutes } from "@/lib/symbols";
import { gaussian, mulberry32 } from "@/lib/market/demo";
import type { CTraderTick } from "@/lib/ctrader/client";

/** Most price rows one bar may carry. A wider bar gets a coarser row instead. */
export const MAX_ROWS = 40;
/** Default price rows per bar, in ticks (1 tick = 10^-digits). */
export const DEFAULT_ROW_TICKS = 5;

/** One price row of one bar: how many ticks moved up and how many moved down. */
export type FootprintLevel = { price: number; buy: number; sell: number };

export type FootprintBar = {
  /** Bar open, UTC seconds (same unit as `Candle.time`). */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  /** Total ticks in the bar (the sum of every level). */
  volume: number;
  /** Buys minus sells, in ticks. */
  delta: number;
  /** Price of the busiest row. */
  poc: number;
  /** Row height actually used for this bar, in price units. */
  rowSize: number;
  levels: FootprintLevel[];
};

export type FootprintPayload = {
  symbol: string;
  timeframe: Timeframe;
  digits: number;
  /** Requested row height, in ticks. */
  rowTicks: number;
  source: "ctrader" | "demo";
  from: number;
  to: number;
  bars: FootprintBar[];
  notice?: string;
};

export type TickPoint = {
  /** Epoch milliseconds. */
  time: number;
  price: number;
  /** Tick volume of this sample. Live ticks weigh 1. */
  weight?: number;
};

function round(value: number, digits: number): number {
  return Number(value.toFixed(digits));
}

function midPrice(tick: CTraderTick): number | null {
  if (tick.bid !== undefined && tick.ask !== undefined) return (tick.bid + tick.ask) / 2;
  if (tick.bid !== undefined) return tick.bid;
  if (tick.ask !== undefined) return tick.ask;
  return null;
}

/**
 * Turn ticks into footprint bars.
 *
 * The split is the tick rule, not real aggression: a tick above the last price counts
 * as a buy, a tick below counts as a sell, and a flat tick keeps the last side.
 */
export function footprintFromTicks(
  ticks: TickPoint[],
  options: { timeframe: Timeframe; rowSize: number; digits: number },
): FootprintBar[] {
  const { timeframe, rowSize, digits } = options;
  const step = timeframeMinutes(timeframe) * 60;
  if (!(rowSize > 0) || !(step > 0)) return [];

  type Row = { buy: number; sell: number };
  type Acc = {
    time: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    rows: Map<number, Row>;
  };

  const bars = new Map<number, Acc>();
  let lastPrice: number | null = null;
  let lastSide: "buy" | "sell" = "buy";

  for (const tick of ticks) {
    if (!Number.isFinite(tick.price) || tick.price <= 0) continue;
    const weight = Number.isFinite(tick.weight ?? 1) ? Math.max(0, tick.weight ?? 1) : 1;
    if (weight === 0) continue;

    const time = Math.floor(tick.time / 1000 / step) * step;
    let bar = bars.get(time);
    if (!bar) {
      bar = {
        time,
        open: tick.price,
        high: tick.price,
        low: tick.price,
        close: tick.price,
        volume: 0,
        rows: new Map(),
      };
      bars.set(time, bar);
    }

    if (tick.price > bar.high) bar.high = tick.price;
    if (tick.price < bar.low) bar.low = tick.price;
    bar.close = tick.price;
    bar.volume += weight;

    if (lastPrice !== null) {
      if (tick.price > lastPrice) lastSide = "buy";
      else if (tick.price < lastPrice) lastSide = "sell";
    }
    lastPrice = tick.price;

    const index = Math.floor(tick.price / rowSize);
    const row = bar.rows.get(index) ?? { buy: 0, sell: 0 };
    if (lastSide === "buy") row.buy += weight;
    else row.sell += weight;
    bar.rows.set(index, row);
  }

  const out: FootprintBar[] = [];
  for (const bar of [...bars.values()].sort((a, b) => a.time - b.time)) {
    // A wide bar would carry too many rows: merge neighbours until it fits.
    const merge = Math.max(1, Math.ceil(bar.rows.size / MAX_ROWS));
    const merged = new Map<number, Row>();
    for (const [index, row] of bar.rows) {
      const key = Math.floor(index / merge);
      const acc = merged.get(key) ?? { buy: 0, sell: 0 };
      acc.buy += row.buy;
      acc.sell += row.sell;
      merged.set(key, acc);
    }

    const used = rowSize * merge;
    const levels: FootprintLevel[] = [...merged.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([index, row]) => ({
        price: round(index * used, digits),
        buy: round(row.buy, 4),
        sell: round(row.sell, 4),
      }));

    let poc = levels[0]?.price ?? round(bar.close, digits);
    let best = -1;
    let delta = 0;
    for (const level of levels) {
      const total = level.buy + level.sell;
      if (total > best) {
        best = total;
        poc = level.price;
      }
      delta += level.buy - level.sell;
    }

    out.push({
      time: bar.time,
      open: round(bar.open, digits),
      high: round(bar.high, digits),
      low: round(bar.low, digits),
      close: round(bar.close, digits),
      volume: round(bar.volume, 4),
      delta: round(delta, 4),
      poc,
      rowSize: round(used, digits),
      levels,
    });
  }

  return out;
}

/** Ticks from the candles API, for a live history request. */
export function ticksFromCtrader(ticks: CTraderTick[]): TickPoint[] {
  const out: TickPoint[] = [];
  for (const tick of ticks) {
    const price = midPrice(tick);
    if (price === null) continue;
    out.push({ time: tick.time, price, weight: 1 });
  }
  return out;
}

/**
 * Synthetic ticks for demo mode. Each candle gets a small path inside its high and low,
 * and the samples share the candle's volume, so bar totals match the candles exactly.
 */
export function demoTicks(symbol: SymbolInfo, timeframe: Timeframe, candles: Candle[]): TickPoint[] {
  const step = timeframeMinutes(timeframe) * 60;
  const out: TickPoint[] = [];

  for (const candle of candles) {
    const span = Math.max(candle.high - candle.low, 10 ** -symbol.digits);
    const rand = mulberry32(Math.floor(candle.time) ^ symbol.name.length * 7919);
    const samples = Math.max(12, Math.min(240, Math.round(candle.volume / 12)));
    const weight = candle.volume / samples;

    let price = candle.open;
    for (let i = 0; i < samples; i++) {
      const target = candle.open + (candle.close - candle.open) * ((i + 1) / samples);
      const jitter = gaussian(rand) * span * 0.07;
      price = Math.min(candle.high, Math.max(candle.low, price + (target - price) * 0.18 + jitter));
      const time = candle.time + ((i + 0.5) / samples) * step;
      out.push({ time: time * 1000, price, weight });
    }
  }

  return out;
}
