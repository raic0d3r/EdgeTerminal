import type { Candle } from "@/lib/types";

export type Series = (number | null)[];

export function sma(values: number[], period: number): Series {
  const out: Series = new Array(values.length).fill(null);
  if (period <= 0) return out;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

/** EMA seeded with the SMA of the first `period` values, like most charting platforms. */
export function ema(values: number[], period: number): Series {
  const out: Series = new Array(values.length).fill(null);
  if (period <= 0 || values.length < period) return out;
  const k = 2 / (period + 1);

  let seed = 0;
  for (let i = 0; i < period; i++) seed += values[i];
  let prev = seed / period;
  out[period - 1] = prev;

  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

/** EMA over a series that can start with nulls. */
export function emaOnSeries(series: Series, period: number): Series {
  const first = series.findIndex((v) => v !== null);
  const out: Series = new Array(series.length).fill(null);
  if (first === -1) return out;
  const tail = series.slice(first) as number[];
  const computed = ema(tail, period);
  for (let i = 0; i < computed.length; i++) out[first + i] = computed[i];
  return out;
}

export function stdev(values: number[], period: number): Series {
  const out: Series = new Array(values.length).fill(null);
  const means = sma(values, period);
  for (let i = period - 1; i < values.length; i++) {
    const mean = means[i];
    if (mean === null) continue;
    let acc = 0;
    for (let j = i - period + 1; j <= i; j++) acc += (values[j] - mean) ** 2;
    out[i] = Math.sqrt(acc / period);
  }
  return out;
}

/** Relative Strength Index with Wilder smoothing. */
export function rsi(values: number[], period = 14): Series {
  const out: Series = new Array(values.length).fill(null);
  if (values.length <= period) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const diff = values[i] - values[i - 1];
    if (diff >= 0) gain += diff;
    else loss -= diff;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = period + 1; i < values.length; i++) {
    const diff = values[i] - values[i - 1];
    const up = diff > 0 ? diff : 0;
    const down = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + up) / period;
    avgLoss = (avgLoss * (period - 1) + down) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

export function trueRange(candles: Candle[]): number[] {
  return candles.map((c, i) => {
    if (i === 0) return c.high - c.low;
    const prev = candles[i - 1].close;
    return Math.max(c.high - c.low, Math.abs(c.high - prev), Math.abs(c.low - prev));
  });
}

/** Average True Range with Wilder smoothing. */
export function atr(candles: Candle[], period = 14): Series {
  const out: Series = new Array(candles.length).fill(null);
  if (candles.length <= period) return out;
  const tr = trueRange(candles);
  let seed = 0;
  for (let i = 1; i <= period; i++) seed += tr[i];
  let prev = seed / period;
  out[period] = prev;
  for (let i = period + 1; i < tr.length; i++) {
    prev = (prev * (period - 1) + tr[i]) / period;
    out[i] = prev;
  }
  return out;
}

export function macd(values: number[], fast = 12, slow = 26, signalPeriod = 9) {
  const fastEma = ema(values, fast);
  const slowEma = ema(values, slow);
  const line: Series = values.map((_, i) =>
    fastEma[i] !== null && slowEma[i] !== null ? (fastEma[i] as number) - (slowEma[i] as number) : null,
  );
  const signal = emaOnSeries(line, signalPeriod);
  const hist: Series = line.map((v, i) =>
    v !== null && signal[i] !== null ? v - (signal[i] as number) : null,
  );
  return { line, signal, hist };
}

export function bollinger(candles: Candle[], period = 20, mult = 2) {
  const closes = candles.map((c) => c.close);
  const middle = sma(closes, period);
  const dev = stdev(closes, period);
  const upper: Series = middle.map((m, i) =>
    m !== null && dev[i] !== null ? m + mult * (dev[i] as number) : null,
  );
  const lower: Series = middle.map((m, i) =>
    m !== null && dev[i] !== null ? m - mult * (dev[i] as number) : null,
  );
  return { upper, middle, lower };
}

export function stochastic(candles: Candle[], kPeriod = 14, dPeriod = 3) {
  const raw: Series = new Array(candles.length).fill(null);
  for (let i = kPeriod - 1; i < candles.length; i++) {
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = i - kPeriod + 1; j <= i; j++) {
      hi = Math.max(hi, candles[j].high);
      lo = Math.min(lo, candles[j].low);
    }
    raw[i] = hi === lo ? 50 : ((candles[i].close - lo) / (hi - lo)) * 100;
  }
  const k = emaOnSeries(raw, 3);
  const first = k.findIndex((v) => v !== null);
  const aligned: Series = new Array(candles.length).fill(null);
  if (first !== -1) {
    const tail = k.slice(first).map((v) => v ?? 0);
    const d = sma(tail, dPeriod);
    for (let i = 0; i < d.length; i++) aligned[first + i] = d[i];
  }
  return { k, d: aligned };
}

/** ADX with Wilder smoothing, following the classic 14 period definition. */
export function adx(candles: Candle[], period = 14) {
  const len = candles.length;
  const plusDI: Series = new Array(len).fill(null);
  const minusDI: Series = new Array(len).fill(null);
  const adxLine: Series = new Array(len).fill(null);
  if (len <= period * 2) return { adx: adxLine, plusDI, minusDI };

  const tr: number[] = [];
  const plusDM: number[] = [];
  const minusDM: number[] = [];

  for (let i = 0; i < len; i++) {
    if (i === 0) {
      tr.push(candles[0].high - candles[0].low);
      plusDM.push(0);
      minusDM.push(0);
      continue;
    }
    const upMove = candles[i].high - candles[i - 1].high;
    const downMove = candles[i - 1].low - candles[i].low;
    plusDM.push(upMove > downMove && upMove > 0 ? upMove : 0);
    minusDM.push(downMove > upMove && downMove > 0 ? downMove : 0);
    const prevClose = candles[i - 1].close;
    tr.push(
      Math.max(
        candles[i].high - candles[i].low,
        Math.abs(candles[i].high - prevClose),
        Math.abs(candles[i].low - prevClose),
      ),
    );
  }

  let trSum = 0;
  let plusSum = 0;
  let minusSum = 0;
  for (let i = 1; i <= period; i++) {
    trSum += tr[i];
    plusSum += plusDM[i];
    minusSum += minusDM[i];
  }

  const dx: Series = new Array(len).fill(null);
  const push = (i: number, trS: number, plusS: number, minusS: number) => {
    if (trS === 0) return;
    const pdi = (plusS / trS) * 100;
    const mdi = (minusS / trS) * 100;
    plusDI[i] = pdi;
    minusDI[i] = mdi;
    const sum = pdi + mdi;
    dx[i] = sum === 0 ? 0 : (Math.abs(pdi - mdi) / sum) * 100;
  };

  push(period, trSum, plusSum, minusSum);

  for (let i = period + 1; i < len; i++) {
    trSum = trSum - trSum / period + tr[i];
    plusSum = plusSum - plusSum / period + plusDM[i];
    minusSum = minusSum - minusSum / period + minusDM[i];
    push(i, trSum, plusSum, minusSum);
  }

  const firstDx = dx.findIndex((v) => v !== null);
  if (firstDx === -1) return { adx: adxLine, plusDI, minusDI };

  let sum = 0;
  for (let i = firstDx; i < firstDx + period; i++) {
    if (dx[i] === null) return { adx: adxLine, plusDI, minusDI };
    sum += dx[i] as number;
  }
  let prev = sum / period;
  adxLine[firstDx + period - 1] = prev;
  for (let i = firstDx + period; i < len; i++) {
    if (dx[i] === null) continue;
    prev = (prev * (period - 1) + (dx[i] as number)) / period;
    adxLine[i] = prev;
  }

  return { adx: adxLine, plusDI, minusDI };
}

export function last(series: Series): number | null {
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i] !== null) return series[i] as number;
  }
  return null;
}

export function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
