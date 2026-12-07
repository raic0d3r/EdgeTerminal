import { NextRequest, NextResponse } from "next/server";
import { getCTraderConfig, getFreshCTraderSession } from "@/lib/ctrader/session";
import { probeFpMarketsLiveData } from "@/lib/ctrader/market-probe";
import { getFpMarketsCandles } from "@/lib/ctrader/candles";
import { isAllowlistedAdmin, verifyToken } from "@/lib/server/auth";
import { getBrokerCredentials } from "@/lib/server/store";
import { decryptExnessCredentials } from "@/lib/exness/vault";
import { getExnessCandles, getExnessLiveTick } from "@/lib/exness/market-data";
import type { ExnessCredentials } from "@/lib/exness/client";
import { getExnessTestCredentials, isExnessTestModeEnabled } from "@/lib/exness/test-mode";

import { enforceIpRateLimit } from "@/lib/server/rate-limit";
import { loadMarketCandles, saveMarketCandles } from "@/lib/server/market-history";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_INTERVALS = new Set(["1min", "5min", "10min", "15min", "30min", "1h", "4h", "1day", "1week", "1month"]);
const ALLOWED_SYMBOLS = new Set(["XAU/USD", "XAG/USD", "BTC/USD"]);

type BrokerCandle = { time: string; open: number; high: number; low: number; close: number; volume?: number | null; volumeType?: "tick" };
function aggregateBrokerCandles(candles: BrokerCandle[], interval: "10min" | "1week" | "1month"): BrokerCandle[] {
  const buckets = new Map<number, BrokerCandle[]>();
  for (const candle of candles) {
    const timestamp = Date.parse(candle.time);
    if (!Number.isFinite(timestamp)) continue;
    const date = new Date(timestamp);
    let key: number;
    if (interval === "10min") key = Math.floor(timestamp / 600_000);
    else if (interval === "1week") {
      const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
      monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
      key = monday.getTime();
    } else key = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
    buckets.set(key, [...(buckets.get(key) || []), candle]);
  }
  return [...buckets.entries()].sort(([a], [b]) => a - b).map(([key, rows]) => ({
    time: new Date(key * (interval === "10min" ? 600_000 : 1)).toISOString(),
    open: rows[0].open, high: Math.max(...rows.map(row => row.high)),
    low: Math.min(...rows.map(row => row.low)), close: rows[rows.length - 1].close,
    volume: rows.reduce((sum, row) => sum + (row.volume || 0), 0), volumeType: "tick" as const,
  }));
}


export async function GET(request: NextRequest) {
  const limited = await enforceIpRateLimit(request, "market-data", 60, 60);
  if (limited) return limited;
  const symbol = (request.nextUrl.searchParams.get("symbol") || "XAU/USD").toUpperCase();
  const interval = request.nextUrl.searchParams.get("interval") || "5min";
  const sourceInterval = interval === "10min" ? "5min" : interval === "1week" || interval === "1month" ? "1day" : interval;
  const requestedProvider = request.nextUrl.searchParams.get("provider");
  const purpose = request.nextUrl.searchParams.get("purpose");
  const requestedHistoryBars = Number(request.nextUrl.searchParams.get("historyBars") || 500);
  const historyBars = Number.isInteger(requestedHistoryBars) ? Math.max(100, Math.min(requestedHistoryBars, 2500)) : 500;
  const isToolbarQuote = purpose === "toolbar";

  const provider = (requestedProvider || "ctrader").toLowerCase();
  if (provider !== "exness" && provider !== "ctrader") {
    return NextResponse.json({ status: "unavailable", provider, error: "Unsupported market-data provider. Choose Exness or cTrader." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  if (provider === "exness") {
    if (!ALLOWED_SYMBOLS.has(symbol)) return NextResponse.json({ status: "error", provider, error: "Supported instruments are XAU/USD, XAG/USD and BTC/USD (subject to broker availability)." }, { status: 400 });
    if (!ALLOWED_INTERVALS.has(interval)) return NextResponse.json({ status: "error", provider, error: "Unsupported candle interval." }, { status: 400 });
    try {
      const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      if (!token) return NextResponse.json({ status: "unavailable", provider, error: "Sign in to use your connected Exness account." }, { status: 401, headers: { "Cache-Control": "no-store" } });
      const user = await verifyToken(token);
      let credentials: ExnessCredentials;
      // Admin-only test credentials override the per-user vault only for allowlisted admins.
      if (isExnessTestModeEnabled() && isAllowlistedAdmin(user.email)) {
        credentials = getExnessTestCredentials();
      } else {
        const encrypted = await getBrokerCredentials(user.uid, "exness");
        if (!encrypted) return NextResponse.json({ status: "unavailable", provider, error: "No Exness account is connected to this user." }, { status: 401, headers: { "Cache-Control": "no-store" } });
        credentials = decryptExnessCredentials(encrypted);
      }
      // Historical candles must not depend on the live WebSocket being open.
      // For the compact toolbar quote, the requested M1 window can be empty
      // after a long market closure (e.g. weekend). Retry progressively wider
      // broker timeframes and use the most recent Exness candle close. This is
      // still Exness-only data; it never falls back to cTrader or synthetic data.
      let candles: Awaited<ReturnType<typeof getExnessCandles>>;
      let candleIntervalUsed = interval;
      try {
        // Use the largest supported history window for the chart as well as
        // the compact toolbar. A 300-bar window can be too short after a
        // weekend/holiday, especially on M15 and higher timeframes.
        candles = await getExnessCandles(credentials, symbol, sourceInterval, historyBars);
      } catch (primaryError) {
        // If the selected timeframe genuinely has no returned history, keep
        // the Exness chart usable by trying another Exness timeframe. This is
        // never a cTrader fallback. Return the actual interval used so the UI
        // can disclose the resolution rather than silently inventing bars.
        const fallbackIntervals = interval === "10min" ? [] : ["1day", "4h", "1h", "30min", "15min", "5min"].filter((value) => value !== sourceInterval);
        let recovered: Awaited<ReturnType<typeof getExnessCandles>> | null = null;
        let lastError: unknown = primaryError;
        for (const fallbackInterval of fallbackIntervals) {
          try {
            recovered = await getExnessCandles(credentials, symbol, fallbackInterval, Math.min(historyBars, 500));
            candleIntervalUsed = fallbackInterval;
            break;
          } catch (error) { lastError = error; }
        }
        if (!recovered) throw lastError;
        candles = recovered;
      }
      let tick: Awaited<ReturnType<typeof getExnessLiveTick>> | null = null;
      let tickError: string | null = null;
      try {
        tick = await getExnessLiveTick(credentials, symbol);
      } catch (error) {
        tickError = error instanceof Error ? error.message : "Exness live quote unavailable";
      }
      const displayCandles = (interval === "10min" || interval === "1week" || interval === "1month")
        ? aggregateBrokerCandles(candles.map(c => ({ time: String(c.time), open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume, volumeType: "tick" as const })), interval)
        : candles;
      const lastCandle = displayCandles[displayCandles.length - 1];
      try {
        await saveMarketCandles({ userId: user.uid, provider: "exness", symbol, interval, candles: displayCandles });
      } catch (historyError) {
        console.error("Unable to persist Exness candle history:", historyError);
      }
      // If Exness has no live tick (for example, while the market is closed),
      // show the most recent broker candle close in the toolbar and label it
      // LAST CLOSE. Never substitute a cTrader or synthetic price.
      const hasLiveTick = Boolean(tick);
      const price = tick ? (tick.bid + tick.ask) / 2 : (lastCandle?.close ?? null);
      const previous = displayCandles.length > 1 ? displayCandles[displayCandles.length - 2] : undefined;
      const data = {
        symbol, price, lastCandleClose: lastCandle?.close ?? null, bid: tick?.bid ?? null, ask: tick?.ask ?? null,
        candleIntervalUsed: interval,
        sourceCandleInterval: candleIntervalUsed,
        change: previous && price != null ? price - previous.close : null,
        changePercent: previous?.close && price != null ? ((price - previous.close) / previous.close) * 100 : null,
        currency: "USD" as const, source: "Exness", mode: hasLiveTick ? "live" as const : "closed" as const,
        updatedAt: tick ? new Date(tick.timestamp).toISOString() : (lastCandle?.time ?? null),
        candles: displayCandles, history: { requestedBars: historyBars, returnedBars: displayCandles.length, oldestCandle: displayCandles[0]?.time ?? null, newestCandle: lastCandle?.time ?? null }, volumeType: "tick" as const,
        dataNote: tick
          ? `Exness account-specific live bid/ask and historical candles${["10min", "1week", "1month"].includes(interval) ? `; ${interval} OHLC candles aggregated from ${sourceInterval} broker candles` : candleIntervalUsed !== sourceInterval ? `; source candles are ${candleIntervalUsed}` : ""}. Quote ticks are not executed trades.`
          : `No live Exness quote is available. Displaying the most recent Exness candle close as LAST CLOSE${["10min", "1week", "1month"].includes(interval) ? `; ${interval} OHLC candles aggregated from ${sourceInterval} broker candles` : candleIntervalUsed !== sourceInterval ? `; source candles are ${candleIntervalUsed}` : ""}.`,
      };
      return NextResponse.json({
        status: hasLiveTick ? "live" : "closed", provider: "exness",
        disclaimer: "Exness account-specific data only. No cTrader or synthetic fallback.",
        ...(tickError ? { quoteStatus: "unavailable", quoteError: tickError } : {}),
        data,
      }, { headers: { "Cache-Control": "private, no-store" } });
    } catch (error) {
      const code = typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code)
        : "";
      const authFailure = code.startsWith("auth/");
      if (!authFailure) {
        try {
          const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
          const user = token ? await verifyToken(token) : null;
          if (user) {
            const cached = await loadMarketCandles({ userId: user.uid, provider: "exness", symbol, interval, limit: historyBars });
            if (cached.length) {
              const last = cached[cached.length - 1];
              return NextResponse.json({
                status: "cached", provider: "exness",
                disclaimer: "Showing previously stored Exness broker candles. This is historical cached data, not a live quote.",
                data: {
                  symbol, price: last.close, lastCandleClose: last.close, bid: null, ask: null,
                  change: cached.length > 1 ? last.close - cached[cached.length - 2].close : null,
                  changePercent: cached.length > 1 && cached[cached.length - 2].close ? ((last.close - cached[cached.length - 2].close) / cached[cached.length - 2].close) * 100 : null,
                  currency: "USD", source: "Exness (stored history)", mode: "cached", updatedAt: last.time,
                  candles: cached, history: { requestedBars: historyBars, returnedBars: cached.length, oldestCandle: cached[0].time, newestCandle: last.time },
                  volumeType: "tick", dataNote: "Cached broker OHLC history. Not a live quote; reconnect to Exness for current prices.",
                },
              }, { headers: { "Cache-Control": "private, no-store" } });
            }
          }
        } catch (cacheError) {
          console.error("Unable to load cached Exness candle history:", cacheError);
        }
      }
      return NextResponse.json(
        { status: "unavailable", provider: "exness", disclaimer: "Exness data could not be verified. No other provider or demo price is substituted.", error: authFailure ? "Your session is invalid or revoked. Sign in again." : "Exness market data is temporarily unavailable and no stored candles are available." },
        { status: authFailure ? 401 : 502, headers: { "Cache-Control": "no-store" } }
      );
    }
  }
  if (!ALLOWED_SYMBOLS.has(symbol)) {
    return NextResponse.json({ status: "error", provider: "ctrader", error: "Supported instruments are XAU/USD, XAG/USD and BTC/USD, subject to connected cTrader account availability." }, { status: 400 });
  }
  if (!ALLOWED_INTERVALS.has(interval)) {
    return NextResponse.json({ status: "error", provider: "ctrader", error: "Unsupported candle interval." }, { status: 400 });
  }

  let sessionResult: Awaited<ReturnType<typeof getFreshCTraderSession>> = { session: null, refreshed: false, uid: null };
  try {
    sessionResult = await getFreshCTraderSession(request);
    const session = sessionResult.session;
    if (!session) {
      if (sessionResult.uid) {
        try {
          const cached = await loadMarketCandles({
            userId: sessionResult.uid,
            provider: "ctrader",
            symbol,
            interval,
            limit: historyBars,
          });

          if (cached.length) {
            const last = cached[cached.length - 1];
            const previous = cached.length > 1 ? cached[cached.length - 2] : undefined;

            return NextResponse.json({
              status: "cached",
              provider: "ctrader",
              disclaimer: "Showing previously stored cTrader broker candles. This is historical cached data, not a live quote.",
              data: {
                symbol,
                price: last.close,
                lastCandleClose: last.close,
                bid: null,
                ask: null,
                change: previous ? last.close - previous.close : null,
                changePercent: previous?.close
                  ? ((last.close - previous.close) / previous.close) * 100
                  : null,
                currency: "USD",
                source: "cTrader (stored history)",
                mode: "cached",
                updatedAt: last.time,
                candles: cached,
                history: {
                  requestedBars: historyBars,
                  returnedBars: cached.length,
                  oldestCandle: cached[0].time,
                  newestCandle: last.time,
                },
                volumeType: "tick",
                dataNote: "Cached broker OHLC history. Not a live quote; reconnect to cTrader for current prices.",
              },
            }, { headers: { "Cache-Control": "private, no-store" } });
          }
        } catch (cacheError) {
          console.error("Unable to load cached cTrader history without a session:", cacheError);
        }
      }

      return NextResponse.json({
        status: "unavailable",
        provider: "ctrader",
        error: sessionResult.uid
          ? "cTrader is unavailable and no stored candles were found for this instrument and timeframe. Reconnect cTrader."
          : "Sign in again to access your stored market history.",
      }, {
        status: sessionResult.uid ? 502 : 401,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const { clientId, clientSecret } = getCTraderConfig();
    // Historical bars and the live quote are independent. A missing spot event
    // must not discard valid cTrader history when the market is closed.
    const [probeResult, historyResult] = await Promise.allSettled([
      probeFpMarketsLiveData({
        clientId,
        clientSecret,
        accessToken: session.accessToken,
        sampleMs: 1800,
        includeDepth: false,
      }),
      getFpMarketsCandles({
        clientId,
        clientSecret,
        accessToken: session.accessToken,
        symbol: symbol as "XAU/USD" | "XAG/USD" | "BTC/USD",
        interval: sourceInterval,
        limit: historyBars,
      }),
    ]);
    if (historyResult.status === "rejected") throw historyResult.reason;
    const history = historyResult.value;
    const probe = probeResult.status === "fulfilled" ? probeResult.value : null;
    const wanted = symbol === "XAG/USD" ? "XAGUSD" : symbol === "BTC/USD" ? "BTCUSD" : "XAUUSD";
    const liveQuote = probe?.quotes.find((item) => item.requested === wanted && item.spotEventReceived);

    const sourceCandles = history.candles.map((bar) => ({
      time: new Date(bar.time).toISOString(),
      open: bar.open,
      high: bar.high,
      low: bar.low,
      close: bar.close,
      volume: bar.volume,
      volumeType: "tick" as const,
    }));
    const candles = (interval === "10min" || interval === "1week" || interval === "1month")
      ? aggregateBrokerCandles(sourceCandles, interval)
      : sourceCandles;
    const hasLiveQuote = Boolean(liveQuote && liveQuote.bid != null && liveQuote.ask != null);
    const lastCandle = candles[candles.length - 1];
    const price = hasLiveQuote ? (liveQuote!.bid! + liveQuote!.ask!) / 2 : lastCandle.close;
    const previous = candles.length > 1 ? candles[candles.length - 2] : undefined;
    if (sessionResult.uid) {
      try {
        await saveMarketCandles({ userId: sessionResult.uid, provider: "ctrader", symbol, interval, candles });
      } catch (historyError) {
        console.error("Unable to persist cTrader candle history:", historyError);
      }
    }

    const data = {
      symbol,
      price,
      bid: hasLiveQuote ? liveQuote!.bid : null,
      ask: hasLiveQuote ? liveQuote!.ask : null,
      change: hasLiveQuote && previous ? price - previous.close : null,
      changePercent: hasLiveQuote && previous?.close ? ((price - previous.close) / previous.close) * 100 : null,
      currency: "USD" as const,
      source: "cTrader",
      mode: hasLiveQuote ? "live" as const : "closed" as const,
      updatedAt: hasLiveQuote && liveQuote?.timestamp ? new Date(Number(liveQuote.timestamp)).toISOString() : lastCandle.time,
      candles,
      history: { requestedBars: historyBars, returnedBars: candles.length, pages: history.pages, oldestCandle: candles[0]?.time ?? null, newestCandle: lastCandle?.time ?? null },
      volumeType: "tick" as const,
      dataNote: `All prices and historical OHLC candles are sourced exclusively from the connected cTrader account. ${["10min", "1week", "1month"].includes(interval) ? `${interval} OHLC candles are aggregated from ${sourceInterval} broker candles. ` : ""}Candle volume is broker-reported tick volume, not verified executed volume. Spot quotes are not aggressor-side trades; footprint buy/sell values remain estimates.` ,
    };

    const response = NextResponse.json({
      status: hasLiveQuote ? "live" : "closed",
      provider: "ctrader",
      disclaimer: "Broker-specific CFD prices. cTrader is the only market-data source; no BiQuote or iTick fallback. Candle volume is tick volume, not verified executed trade volume.",
      data,
      tokenRefreshed: sessionResult.refreshed,
    }, { headers: { "Cache-Control": "private, no-store" } });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown cTrader error";
    if (sessionResult.uid) {
      try {
        const cached = await loadMarketCandles({ userId: sessionResult.uid, provider: "ctrader", symbol, interval, limit: historyBars });
        if (cached.length) {
          const last = cached[cached.length - 1];
          return NextResponse.json({
            status: "cached", provider: "ctrader",
            disclaimer: "Showing previously stored cTrader broker candles. This is historical cached data, not a live quote.",
            data: {
              symbol, price: last.close, bid: null, ask: null,
              change: cached.length > 1 ? last.close - cached[cached.length - 2].close : null,
              changePercent: cached.length > 1 && cached[cached.length - 2].close ? ((last.close - cached[cached.length - 2].close) / cached[cached.length - 2].close) * 100 : null,
              currency: "USD", source: "cTrader (stored history)", mode: "cached", updatedAt: last.time,
              candles: cached, history: { requestedBars: historyBars, returnedBars: cached.length, oldestCandle: cached[0].time, newestCandle: last.time },
              volumeType: "tick", dataNote: "Cached broker OHLC history. Not a live quote; reconnect to cTrader for current prices.",
            },
          }, { headers: { "Cache-Control": "private, no-store" } });
        }
      } catch (cacheError) {
        console.error("Unable to load cached cTrader candle history:", cacheError);
      }
    }
    return NextResponse.json({
      status: "unavailable", provider: "ctrader",
      disclaimer: "cTrader data could not be verified. No other provider or synthetic data is substituted.",
      error: `${message}. No stored candles are available.`,
    }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
