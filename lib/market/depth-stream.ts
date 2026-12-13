import { CTraderSession, ctraderApp, PAYLOAD } from "@/lib/ctrader/client";
import { getAccessToken } from "@/lib/ctrader/token";
import { demoDepth, type DepthLevel, type DepthSnapshot } from "@/lib/market/depth";
import type { SymbolInfo } from "@/lib/types";

const LEVELS = 5;

type Quote = { price: number; size: number; side: "bid" | "ask" };

type Book = { quotes: Map<number, Quote>; digits: number; symbolId: number };

let sessionPromise: Promise<CTraderSession> | null = null;

async function liveSession(): Promise<CTraderSession> {
  if (sessionPromise) return sessionPromise;
  sessionPromise = (async () => {
    const app = ctraderApp();
    if (!app) throw new Error("No cTrader app credentials.");
    const accessToken = await getAccessToken();
    if (!accessToken) throw new Error("No cTrader access token.");
    const session = new CTraderSession({ ...app, accessToken });
    await session.connect();
    return session;
  })().catch((error) => {
    sessionPromise = null;
    throw error;
  });
  return sessionPromise;
}

/** Close a dead session so the next subscriber reconnects. */
export function resetDepthSession(): void {
  const pending = sessionPromise;
  sessionPromise = null;
  void pending?.then((s) => s.close()).catch(() => undefined);
}

function snapshot(symbol: SymbolInfo, book: Book): DepthSnapshot {
  const bids: DepthLevel[] = [];
  const asks: DepthLevel[] = [];
  for (const q of book.quotes.values()) {
    const level = { price: Number(q.price.toFixed(book.digits)), size: q.size };
    if (q.side === "bid") bids.push(level);
    else asks.push(level);
  }
  bids.sort((a, b) => b.price - a.price);
  asks.sort((a, b) => a.price - b.price);
  return {
    symbol: symbol.id,
    bid: bids[0]?.price ?? null,
    ask: asks[0]?.price ?? null,
    bids: bids.slice(0, LEVELS),
    asks: asks.slice(0, LEVELS),
    source: "live",
    time: Date.now(),
  };
}

/**
 * Subscribe to the live depth of one symbol. The caller gets a snapshot on every
 * depth event and a stop function. Throws when cTrader is not configured.
 */
export async function subscribeLiveDepth(
  symbol: SymbolInfo,
  onSnapshot: (snapshot: DepthSnapshot) => void,
): Promise<() => void> {
  const session = await liveSession();
  const match = await session.subscribeDepth(symbol.id);
  const book: Book = { quotes: new Map(), digits: symbol.digits, symbolId: match.symbolId };

  const off = session.on(PAYLOAD.DEPTH_EVENT, (payload) => {
    if (Number(payload.symbolId) !== match.symbolId) return;
    const newQuotes = (payload.newQuotes ?? []) as {
      id?: number;
      size?: number;
      bid?: number;
      ask?: number;
    }[];
    const deleted = (payload.deletedQuotes ?? []) as number[];
    for (const quote of newQuotes) {
      if (typeof quote.id !== "number" || typeof quote.size !== "number") continue;
      const side = typeof quote.bid === "number" ? "bid" : "ask";
      const raw = typeof quote.bid === "number" ? quote.bid : quote.ask;
      if (typeof raw !== "number") continue;
      book.quotes.set(quote.id, {
        price: raw / 100000,
        size: quote.size / 100,
        side,
      });
    }
    for (const id of deleted) book.quotes.delete(Number(id));
    onSnapshot(snapshot(symbol, book));
  });

  onSnapshot(snapshot(symbol, book));

  return () => {
    off();
    void session.unsubscribeDepth(match.symbolId);
  };
}

/** The synthetic book: a fresh snapshot every 700 ms. Returns the stop function. */
export function startDemoDepth(symbol: SymbolInfo, onSnapshot: (snapshot: DepthSnapshot) => void): () => void {
  let tick = 0;
  const send = () => onSnapshot(demoDepth(symbol, tick++));
  send();
  const timer = setInterval(send, 700);
  return () => clearInterval(timer);
}
