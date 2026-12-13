import type { SymbolInfo, Timeframe } from "@/lib/types";

export const TIMEFRAMES: { id: Timeframe; label: string; minutes: number; pro: boolean }[] = [
  { id: "M5", label: "5m", minutes: 5, pro: false },
  { id: "M15", label: "15m", minutes: 15, pro: false },
  { id: "H1", label: "1h", minutes: 60, pro: false },
  { id: "H4", label: "4h", minutes: 240, pro: true },
  { id: "D1", label: "1d", minutes: 1440, pro: true },
  { id: "W1", label: "1w", minutes: 10080, pro: true },
];

/** cTrader ProtoOATrendbarPeriod values. */
export const CTRADER_PERIOD: Record<Timeframe, number> = {
  M5: 5,
  M15: 7,
  H1: 9,
  H4: 10,
  D1: 12,
  W1: 13,
};

export const SYMBOLS: SymbolInfo[] = [
  { id: "EURUSD", name: "EURUSD", display: "EUR/USD", category: "Forex", digits: 5, basePrice: 1.0864 },
  { id: "GBPUSD", name: "GBPUSD", display: "GBP/USD", category: "Forex", digits: 5, basePrice: 1.2712 },
  { id: "USDJPY", name: "USDJPY", display: "USD/JPY", category: "Forex", digits: 3, basePrice: 156.42 },
  { id: "AUDUSD", name: "AUDUSD", display: "AUD/USD", category: "Forex", digits: 5, basePrice: 0.6584 },
  { id: "USDCAD", name: "USDCAD", display: "USD/CAD", category: "Forex", digits: 5, basePrice: 1.3625 },
  { id: "XAUUSD", name: "XAUUSD", display: "Gold / USD", category: "Metals", digits: 2, basePrice: 3729.88 },
  { id: "XAGUSD", name: "XAGUSD", display: "Silver / USD", category: "Metals", digits: 3, basePrice: 30.85 },
  { id: "US30", name: "US30", display: "Dow Jones 30", category: "Indices", digits: 1, basePrice: 43820 },
  { id: "NAS100", name: "NAS100", display: "Nasdaq 100", category: "Indices", digits: 1, basePrice: 20840 },
  { id: "GER40", name: "GER40", display: "DAX 40", category: "Indices", digits: 1, basePrice: 19860 },
  { id: "BTCUSD", name: "BTCUSD", display: "Bitcoin / USD", category: "Crypto", digits: 1, basePrice: 96420 },
  { id: "ETHUSD", name: "ETHUSD", display: "Ethereum / USD", category: "Crypto", digits: 2, basePrice: 3418 },
  { id: "USOIL", name: "USOIL", display: "WTI Crude", category: "Energy", digits: 2, basePrice: 71.65 },
];

export function getSymbol(id: string): SymbolInfo | undefined {
  const key = id.trim().toUpperCase();
  return SYMBOLS.find((s) => s.id === key);
}

export function timeframeMinutes(tf: Timeframe): number {
  return TIMEFRAMES.find((t) => t.id === tf)?.minutes ?? 60;
}

export function isTimeframe(value: string): value is Timeframe {
  return TIMEFRAMES.some((t) => t.id === value);
}
