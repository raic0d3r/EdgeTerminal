import type {
  Analysis,
  Bias,
  Candle,
  SignalRow,
  Timeframe,
} from "@/lib/types";
import {
  adx,
  atr,
  bollinger,
  clamp,
  ema,
  last,
  macd,
  median,
  rsi,
  stochastic,
} from "@/lib/analysis/indicators";

type AnalyzeOptions = {
  symbol: string;
  timeframe: Timeframe;
  digits: number;
  includeSignals: boolean;
  includeLevels: boolean;
};

function round(value: number, digits: number): number {
  return Number(value.toFixed(digits));
}

function fmt(value: number, digits: number): string {
  return value.toFixed(digits);
}

/** Fractal swing points: a pivot needs `wing` lower highs / higher lows on each side. */
function swingLevels(candles: Candle[], wing = 2, lookback = 160) {
  const start = Math.max(wing, candles.length - lookback);
  const highs: number[] = [];
  const lows: number[] = [];

  for (let i = start; i < candles.length - wing; i++) {
    let isHigh = true;
    let isLow = true;
    for (let j = i - wing; j <= i + wing; j++) {
      if (j === i) continue;
      if (candles[j].high >= candles[i].high) isHigh = false;
      if (candles[j].low <= candles[i].low) isLow = false;
    }
    if (isHigh) highs.push(candles[i].high);
    if (isLow) lows.push(candles[i].low);
  }

  return { highs, lows };
}

function pickLevels(candles: Candle[], price: number) {
  const { highs, lows } = swingLevels(candles);
  const below = lows.filter((v) => v < price).sort((a, b) => b - a);
  const above = highs.filter((v) => v > price).sort((a, b) => a - b);

  const support = below[0] ?? Math.min(...candles.slice(-20).map((c) => c.low));
  const resistance = above[0] ?? Math.max(...candles.slice(-20).map((c) => c.high));
  return { support, resistance };
}

function biasFromScore(score: number): Bias {
  if (score >= 0.45) return "strong_buy";
  if (score >= 0.15) return "buy";
  if (score <= -0.45) return "strong_sell";
  if (score <= -0.15) return "sell";
  return "neutral";
}

export function analyze(candles: Candle[], options: AnalyzeOptions): Analysis {
  const { symbol, timeframe, digits } = options;
  const closes = candles.map((c) => c.close);
  const price = closes[closes.length - 1];
  const prevClose = closes[closes.length - 2] ?? price;
  const changePct = prevClose ? ((price - prevClose) / prevClose) * 100 : 0;

  const ema20 = last(ema(closes, 20));
  const ema50 = last(ema(closes, 50));
  const ema200 = last(ema(closes, 200));
  const rsi14 = last(rsi(closes, 14));
  const macdRes = macd(closes);
  const macdLine = last(macdRes.line);
  const macdSignal = last(macdRes.signal);
  const macdHist = last(macdRes.hist);
  const bb = bollinger(candles, 20, 2);
  const bbUpper = last(bb.upper);
  const bbMiddle = last(bb.middle);
  const bbLower = last(bb.lower);
  const stoch = stochastic(candles, 14, 3);
  const stochK = last(stoch.k);
  const stochD = last(stoch.d);
  const atrSeries = atr(candles, 14);
  const atr14 = last(atrSeries);
  const adxRes = adx(candles, 14);
  const adx14 = last(adxRes.adx);
  const diPlus = last(adxRes.plusDI);
  const diMinus = last(adxRes.minusDI);

  const atrPct = atr14 && price ? (atr14 / price) * 100 : null;
  const atrHistory = atrSeries.filter((v): v is number => v !== null).slice(-120);
  const atrMedian = median(atrHistory);
  const regime: "low" | "normal" | "high" =
    atr14 === null || !atrMedian
      ? "normal"
      : atr14 > atrMedian * 1.35
        ? "high"
        : atr14 < atrMedian * 0.7
          ? "low"
          : "normal";

  const bbWidthPct =
    bbUpper !== null && bbLower !== null && bbMiddle ? ((bbUpper - bbLower) / bbMiddle) * 100 : null;

  const { support, resistance } = pickLevels(candles, price);
  const pivotBar = candles[candles.length - 2] ?? candles[candles.length - 1];
  const pivot = (pivotBar.high + pivotBar.low + pivotBar.close) / 3;
  const r1 = 2 * pivot - pivotBar.low;
  const s1 = 2 * pivot - pivotBar.high;
  const r2 = pivot + (pivotBar.high - pivotBar.low);
  const s2 = pivot - (pivotBar.high - pivotBar.low);

  // --- Weighted signal model -------------------------------------------------
  const unit = atr14 && atr14 > 0 ? atr14 : Math.max(price * 0.001, 1e-9);
  const signals: SignalRow[] = [];

  let trendScore = 0;
  let trendParts = 0;
  if (ema20 !== null) {
    trendScore += price > ema20 ? 1 : -1;
    trendParts++;
  }
  if (ema20 !== null && ema50 !== null) {
    trendScore += ema20 > ema50 ? 1 : -1;
    trendParts++;
  }
  if (ema200 !== null) {
    trendScore += price > ema200 ? 1 : -1;
    trendParts++;
  }
  const trendValue = trendParts ? clamp(trendScore / trendParts, -1, 1) : 0;
  signals.push({
    name: "Trend (EMA 20/50/200)",
    value:
      ema20 === null
        ? "not enough data"
        : `${price > (ema20 ?? price) ? "above" : "below"} EMA20, ${
            ema50 && ema20 && ema20 > ema50 ? "EMA20 > EMA50" : "EMA20 <= EMA50"
          }${ema200 ? `, ${price > ema200 ? "above" : "below"} EMA200` : ""}`,
    weight: 0.3,
    contribution: trendValue * 0.3,
    note:
      trendValue > 0.3
        ? "Moving averages stack in an uptrend."
        : trendValue < -0.3
          ? "Moving averages stack in a downtrend."
          : "Moving averages are mixed.",
  });

  const macdValue = macdHist === null ? 0 : clamp(macdHist / (unit * 0.6), -1, 1);
  signals.push({
    name: "MACD (12,26,9)",
    value:
      macdLine === null
        ? "not enough data"
        : `line ${fmt(macdLine, digits)} / signal ${fmt(macdSignal ?? 0, digits)} / hist ${fmt(
            macdHist ?? 0,
            digits,
          )}`,
    weight: 0.2,
    contribution: macdValue * 0.2,
    note:
      macdHist === null
        ? "No MACD yet."
        : macdHist > 0
          ? "MACD histogram is positive: buyers hold the momentum."
          : "MACD histogram is negative: sellers hold the momentum.",
  });

  let rsiValue = 0;
  if (rsi14 !== null) {
    rsiValue = clamp((rsi14 - 50) / 20, -1, 1);
    if (rsi14 >= 75) rsiValue -= 0.5;
    if (rsi14 <= 25) rsiValue += 0.5;
    rsiValue = clamp(rsiValue, -1, 1);
  }
  signals.push({
    name: "RSI (14)",
    value: rsi14 === null ? "not enough data" : fmt(rsi14, 1),
    weight: 0.15,
    contribution: rsiValue * 0.15,
    note:
      rsi14 === null
        ? "No RSI yet."
        : rsi14 >= 70
          ? "Overbought: upside is stretched."
          : rsi14 <= 30
            ? "Oversold: downside is stretched."
            : rsi14 > 55
              ? "Bullish momentum above the mid line."
              : rsi14 < 45
                ? "Bearish momentum below the mid line."
                : "Neutral momentum near the mid line.",
  });

  let stochValue = 0;
  if (stochK !== null && stochD !== null) {
    stochValue = clamp((stochK - stochD) / 20, -1, 1);
    if (stochK > 80) stochValue -= 0.4;
    if (stochK < 20) stochValue += 0.4;
    stochValue = clamp(stochValue, -1, 1);
  }
  signals.push({
    name: "Stochastic (14,3)",
    value:
      stochK === null ? "not enough data" : `%K ${fmt(stochK, 1)} / %D ${fmt(stochD ?? 0, 1)}`,
    weight: 0.1,
    contribution: stochValue * 0.1,
    note:
      stochK === null
        ? "No stochastic yet."
        : stochK > 80
          ? "Overbought zone."
          : stochK < 20
            ? "Oversold zone."
            : stochK > (stochD ?? stochK)
              ? "Fast line above slow line."
              : "Fast line below slow line.",
  });

  let bbValue = 0;
  if (bbUpper !== null && bbLower !== null && bbUpper > bbLower) {
    const position = (price - bbLower) / (bbUpper - bbLower);
    bbValue = clamp((position - 0.5) * 2, -1, 1);
  }
  signals.push({
    name: "Bollinger (20,2)",
    value:
      bbUpper === null
        ? "not enough data"
        : `upper ${fmt(bbUpper, digits)} / mid ${fmt(bbMiddle ?? 0, digits)} / lower ${fmt(
            bbLower ?? 0,
            digits,
          )}`,
    weight: 0.1,
    contribution: bbValue * 0.1,
    note:
      bbUpper === null
        ? "No bands yet."
        : price > (bbUpper ?? price)
          ? "Price is above the upper band: strong but stretched."
          : price < (bbLower ?? price)
            ? "Price is below the lower band: weak but stretched."
            : price > (bbMiddle ?? price)
              ? "Price holds above the middle band."
              : "Price trades below the middle band.",
  });

  let adxValue = 0;
  if (adx14 !== null && diPlus !== null && diMinus !== null) {
    const strength = clamp((adx14 - 18) / 27, 0, 1);
    adxValue = (diPlus >= diMinus ? 1 : -1) * strength;
  }
  signals.push({
    name: "ADX (14) and DI",
    value:
      adx14 === null
        ? "not enough data"
        : `ADX ${fmt(adx14, 1)}, +DI ${fmt(diPlus ?? 0, 1)}, -DI ${fmt(diMinus ?? 0, 1)}`,
    weight: 0.1,
    contribution: adxValue * 0.1,
    note:
      adx14 === null
        ? "No ADX yet."
        : adx14 < 20
          ? "Weak trend: range conditions."
          : diPlus !== null && diMinus !== null && diPlus > diMinus
            ? "Trend strength favours buyers."
            : "Trend strength favours sellers.",
  });

  const lookback = Math.min(10, closes.length - 1);
  const change10 = lookback > 0 ? closes[closes.length - 1] - closes[closes.length - 1 - lookback] : 0;
  const momValue = clamp(change10 / (unit * 2), -1, 1);
  signals.push({
    name: "Short-term momentum",
    value: `${change10 >= 0 ? "+" : ""}${fmt(change10, digits)} over ${lookback} bars`,
    weight: 0.05,
    contribution: momValue * 0.05,
    note: "Recent close-to-close move, scaled by ATR.",
  });

  const totalWeight = signals.reduce((acc, s) => acc + s.weight, 0);
  const score = clamp(
    signals.reduce((acc, s) => acc + s.contribution, 0) / totalWeight,
    -1,
    1,
  );
  const bias = biasFromScore(score);

  const agreeWeight = signals.reduce((acc, s) => {
    const sign = Math.sign(s.contribution);
    return sign !== 0 && sign === Math.sign(score) ? acc + s.weight : acc;
  }, 0);
  const chopPenalty = adx14 !== null && adx14 < 20 ? 8 : 0;
  const confidence = Math.round(
    clamp(52 + Math.abs(score) * 36 + (agreeWeight / totalWeight) * 10 - chopPenalty, 35, 96),
  );

  const direction: "up" | "down" | "sideways" =
    trendValue > 0.25 ? "up" : trendValue < -0.25 ? "down" : "sideways";
  const strength: "weak" | "moderate" | "strong" =
    adx14 !== null && adx14 >= 32 ? "strong" : adx14 !== null && adx14 >= 20 ? "moderate" : "weak";

  const tradeDirection = score > 0.15 ? "long" : score < -0.15 ? "short" : "flat";
  const riskUnit = unit * 1.5;
  const entry = round(price, digits);
  const stop =
    tradeDirection === "short" ? round(price + riskUnit, digits) : round(price - riskUnit, digits);
  const target1 =
    tradeDirection === "short" ? round(price - riskUnit * 2, digits) : round(price + riskUnit * 2, digits);
  const target2 =
    tradeDirection === "short" ? round(price - riskUnit * 3, digits) : round(price + riskUnit * 3, digits);

  const trendWord =
    direction === "up" ? "uptrend" : direction === "down" ? "downtrend" : "sideways market";
  const biasWord = bias.replace("_", " ");
  const summary =
    `${symbol} ${timeframe} is in a ${strength} ${trendWord}. ` +
    `The weighted score is ${score.toFixed(2)} (${biasWord}) with ${confidence}% confidence. ` +
    (atrPct !== null ? `ATR is ${fmt(atr14 ?? 0, digits)} (${atrPct.toFixed(2)}% of price), volatility is ${regime}. ` : "") +
    (adx14 !== null ? `ADX ${adx14.toFixed(1)} means ${adx14 < 20 ? "trendless" : "trending"} conditions.` : "");

  return {
    symbol,
    timeframe,
    generatedAt: new Date().toISOString(),
    price: round(price, digits),
    changePct,
    bias,
    score: Number(score.toFixed(3)),
    confidence,
    summary,
    trend: {
      direction,
      strength,
      label: `${strength} ${trendWord}`,
      ema20: ema20 === null ? null : round(ema20, digits),
      ema50: ema50 === null ? null : round(ema50, digits),
      ema200: ema200 === null ? null : round(ema200, digits),
      adx: adx14 === null ? null : round(adx14, 1),
    },
    momentum: {
      rsi: rsi14 === null ? null : round(rsi14, 1),
      macd: macdLine === null ? null : round(macdLine, digits),
      macdSignal: macdSignal === null ? null : round(macdSignal, digits),
      macdHist: macdHist === null ? null : round(macdHist, digits),
      stochK: stochK === null ? null : round(stochK, 1),
      stochD: stochD === null ? null : round(stochD, 1),
    },
    volatility: {
      atr: atr14 === null ? null : round(atr14, digits),
      atrPct: atrPct === null ? null : Number(atrPct.toFixed(2)),
      regime,
      bbUpper: bbUpper === null ? null : round(bbUpper, digits),
      bbMiddle: bbMiddle === null ? null : round(bbMiddle, digits),
      bbLower: bbLower === null ? null : round(bbLower, digits),
      bbWidthPct: bbWidthPct === null ? null : Number(bbWidthPct.toFixed(2)),
    },
    levels: {
      support: round(support, digits),
      resistance: round(resistance, digits),
      pivot: round(pivot, digits),
      r1: round(r1, digits),
      r2: round(r2, digits),
      s1: round(s1, digits),
      s2: round(s2, digits),
    },
    risk: {
      entry,
      stop,
      target1,
      target2,
      riskReward: 2,
      direction: tradeDirection,
    },
    signals,
  };
}
