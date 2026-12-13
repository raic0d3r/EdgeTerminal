export type Role = "user" | "admin";
export type UserStatus = "active" | "suspended";
export type Plan = "free" | "pro";
export type Tier = "free" | "pro";

export type Timeframe = "M5" | "M15" | "H1" | "H4" | "D1" | "W1";

export type Candle = {
  /** UTC time in seconds */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type SymbolInfo = {
  id: string;
  name: string;
  display: string;
  category: string;
  digits: number;
  basePrice: number;
};

/** A Pine Script the user saved from the Pine panel; the chart's Indicators dialog lists it. */
export type SavedPineScript = {
  id: string;
  name: string;
  source: string;
  savedAt: number;
};

export type Bias = "strong_buy" | "buy" | "neutral" | "sell" | "strong_sell";

export type SignalRow = {
  name: string;
  value: string;
  weight: number;
  contribution: number;
  note: string;
};

export type Analysis = {
  symbol: string;
  timeframe: Timeframe;
  generatedAt: string;
  price: number;
  changePct: number;
  bias: Bias;
  score: number;
  confidence: number;
  summary: string;
  trend: {
    direction: "up" | "down" | "sideways";
    strength: "weak" | "moderate" | "strong";
    label: string;
    ema20: number | null;
    ema50: number | null;
    ema200: number | null;
    adx: number | null;
  };
  momentum: {
    rsi: number | null;
    macd: number | null;
    macdSignal: number | null;
    macdHist: number | null;
    stochK: number | null;
    stochD: number | null;
  };
  volatility: {
    atr: number | null;
    atrPct: number | null;
    regime: "low" | "normal" | "high";
    bbUpper: number | null;
    bbMiddle: number | null;
    bbLower: number | null;
    bbWidthPct: number | null;
  };
  levels: {
    support: number | null;
    resistance: number | null;
    pivot: number | null;
    r1: number | null;
    r2: number | null;
    s1: number | null;
    s2: number | null;
  };
  risk: {
    entry: number;
    stop: number;
    target1: number;
    target2: number;
    riskReward: number;
    direction: "long" | "short" | "flat";
  };
  signals: SignalRow[];
};

/** One plotted line from a Pine Script run. Times are in milliseconds. */
export type PinePlot = {
  title: string;
  color: string;
  points: { time: number; value: number }[];
};

export type MarketResponse = {
  symbol: SymbolInfo;
  timeframe: Timeframe;
  source: "ctrader" | "demo";
  candles: Candle[];
  analysis: Analysis | null;
  locked: string[];
  notice?: string;
};
