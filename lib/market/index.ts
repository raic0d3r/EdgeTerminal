import type { Candle, MarketResponse, SymbolInfo, Timeframe } from "@/lib/types";
import { analyze } from "@/lib/analysis/analyze";
import { demoCandles } from "@/lib/market/demo";
import { CTraderSession, ctraderApp } from "@/lib/ctrader/client";
import { getAccessToken, refreshAccessToken } from "@/lib/ctrader/token";

type CacheEntry<T> = { value: T; expires: number };

const globalCache = globalThis as unknown as {
  __etSession?: CTraderSession;
  __etCandles?: Map<string, CacheEntry<Candle[]>>;
};

function candleCache(): Map<string, CacheEntry<Candle[]>> {
  if (!globalCache.__etCandles) globalCache.__etCandles = new Map();
  return globalCache.__etCandles;
}

async function session(): Promise<CTraderSession> {
  const app = ctraderApp();
  if (!app) throw new Error("cTrader is not configured.");
  if (!globalCache.__etSession) {
    const accessToken = await getAccessToken();
    if (!accessToken) {
      throw new Error("No cTrader access token. Add CTRADER_ACCESS_TOKEN or CTRADER_REFRESH_TOKEN.");
    }
    const s = new CTraderSession({ ...app, accessToken });
    await s.connect();
    globalCache.__etSession = s;
  }
  return globalCache.__etSession;
}

/** Shared cTrader session for callers outside this module (tick history). */
export async function marketSession(): Promise<CTraderSession> {
  return session();
}

function resetSession(): void {
  globalCache.__etSession?.close();
  globalCache.__etSession = undefined;
}

/** Called after a new token arrives, so the next request opens a fresh session. */
export function resetMarketSession(): void {
  resetSession();
  candleCache().clear();
}

function isAuthError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /token/i.test(message) || /\berror (1|104)\b/i.test(message);
}

async function fetchCandles(
  symbol: SymbolInfo,
  timeframe: Timeframe,
  count: number,
): Promise<Candle[]> {
  const s = await session();
  const candles = await s.candles(symbol.name, timeframe, count, symbol.digits);
  if (!candles.length) throw new Error("cTrader returned no bars.");
  return candles;
}

export async function loadMarket(input: {
  symbol: SymbolInfo;
  timeframe: Timeframe;
  count: number;
  includeSignals: boolean;
  includeIndicators: boolean;
  includeLevels: boolean;
}): Promise<MarketResponse> {
  const { symbol, timeframe, count } = input;
  const key = `${symbol.id}:${timeframe}:${count}`;
  const cache = candleCache();
  const hit = cache.get(key);
  const configured = Boolean(ctraderApp());

  let candles: Candle[] = [];
  let source: MarketResponse["source"] = "demo";
  let notice: string | undefined;

  if (hit && hit.expires > Date.now()) {
    candles = hit.value;
    source = configured ? "ctrader" : "demo";
  } else if (configured) {
    try {
      candles = await fetchCandles(symbol, timeframe, count);
      source = "ctrader";
      cache.set(key, { value: candles, expires: Date.now() + 20000 });
    } catch (error) {
      resetSession();
      let lastError = error as Error;

      if (isAuthError(error)) {
        try {
          await refreshAccessToken();
          candles = await fetchCandles(symbol, timeframe, count);
          source = "ctrader";
          cache.set(key, { value: candles, expires: Date.now() + 20000 });
        } catch (retryError) {
          resetSession();
          lastError = retryError as Error;
        }
      }

      if (source !== "ctrader") {
        candles = demoCandles(symbol, timeframe, count);
        notice = `cTrader is not reachable (${lastError.message}). Showing demo candles.`;
      }
    }
  } else {
    candles = demoCandles(symbol, timeframe, count);
    notice = "Demo candles. Add your cTrader Open API keys to show live market data.";
  }

  const analysis =
    input.includeSignals || input.includeIndicators
      ? analyze(candles, {
          symbol: symbol.name,
          timeframe,
          digits: symbol.digits,
          includeSignals: input.includeSignals,
          includeLevels: input.includeLevels,
        })
      : null;

  return {
    symbol,
    timeframe,
    source,
    candles,
    analysis,
    locked: [
      ...(input.includeIndicators ? [] : ["analysis.indicators"]),
      ...(input.includeSignals ? [] : ["analysis.signals"]),
      ...(input.includeLevels ? [] : ["analysis.levels"]),
    ],
    notice,
  };
}
