import { SYMBOLS } from "@/lib/symbols";
import type { Timeframe } from "@/lib/types";

/**
 * Vela data provider for cTrader candles.
 * Vela calls it for history and live polls; the data comes from our own API,
 * so access rules and the demo fallback stay in one place.
 * Docs: https://docs.luxalgo.com/vela/contributing/adding-a-data-provider
 */

const TIMEFRAME_MAP: Record<string, Timeframe> = {
  "5": "M5",
  "5M": "M5",
  M5: "M5",
  "15": "M15",
  "15M": "M15",
  M15: "M15",
  "60": "H1",
  "1H": "H1",
  H1: "H1",
  "240": "H4",
  "4H": "H4",
  H4: "H4",
  "1D": "D1",
  D: "D1",
  D1: "D1",
  "1W": "W1",
  W: "W1",
  W1: "W1",
};

/** Vela can return a canonical symbol such as CTRADER:EURUSD. */
export function fromVelaSymbol(value: string): string {
  const bare = value.includes(":") ? value.split(":").pop() ?? value : value;
  return bare.trim().toUpperCase();
}

export function toTimeframe(value: string): Timeframe | null {
  return TIMEFRAME_MAP[value.trim().toUpperCase()] ?? null;
}

export const VELA_TIMEFRAMES: Record<Timeframe, string> = {
  M5: "5",
  M15: "15",
  H1: "60",
  H4: "240",
  D1: "1D",
  W1: "1W",
};

type Bar = { time: number; open: number; high: number; low: number; close: number; volume?: number };

type Range = { from?: number; to?: number; limit?: number };

export function createCtraderProvider() {
  return {
    async getBars(ticker: string, timeframe: string, range: Range = {}): Promise<Bar[]> {
      const tf = toTimeframe(timeframe);
      if (!tf) throw new Error(`Timeframe ${timeframe} is not available.`);

      const count = Math.min(5000, Math.max(80, range.limit ?? 1500));
      const res = await fetch(
        `/api/market/candles?symbol=${encodeURIComponent(ticker)}&timeframe=${tf}&count=${count}`,
        { cache: "no-store" },
      );

      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error ?? "Could not load candles.");
      }

      const payload = (await res.json()) as {
        candles?: { time: number; open: number; high: number; low: number; close: number; volume: number }[];
      };

      const bars = (payload.candles ?? []).map((candle) => ({
        time: candle.time * 1000,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
        volume: candle.volume,
      }));

      return bars.filter((bar) => {
        if (range.from !== undefined && bar.time < range.from) return false;
        if (range.to !== undefined && bar.time > range.to) return false;
        return true;
      });
    },

    async listSymbols() {
      return SYMBOLS.map((symbol) => ({
        ticker: symbol.id,
        description: symbol.display,
        type: "forex",
      }));
    },
  };
}
