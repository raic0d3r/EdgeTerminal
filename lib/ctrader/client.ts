import WebSocket from "ws";
import type { Candle, Timeframe } from "@/lib/types";
import { CTRADER_PERIOD } from "@/lib/symbols";

/**
 * Minimal cTrader Open API client (JSON flavour, WebSocket, port 5036).
 * Payload numbers come from ProtoOAPayloadType in the official documentation.
 * https://help.ctrader.com/open-api/model-messages/#protooapayloadtype
 */
export const PAYLOAD = {
  HEARTBEAT: 51,
  APP_AUTH_REQ: 2100,
  APP_AUTH_RES: 2101,
  ACCOUNT_AUTH_REQ: 2102,
  ACCOUNT_AUTH_RES: 2103,
  SYMBOLS_LIST_REQ: 2114,
  SYMBOLS_LIST_RES: 2115,
  GET_TRENDBARS_REQ: 2137,
  GET_TRENDBARS_RES: 2138,
  ERROR_RES: 2142,
  GET_ACCOUNTS_REQ: 2149,
  GET_ACCOUNTS_RES: 2150,
  GET_TICKDATA_REQ: 2145,
  GET_TICKDATA_RES: 2146,
  DEPTH_EVENT: 2155,
  SUBSCRIBE_DEPTH_QUOTES_REQ: 2156,
  SUBSCRIBE_DEPTH_QUOTES_RES: 2157,
  UNSUBSCRIBE_DEPTH_QUOTES_REQ: 2158,
  UNSUBSCRIBE_DEPTH_QUOTES_RES: 2159,
} as const;

/** Application settings. The access token is resolved per session. */
export type CTraderApp = {
  clientId: string;
  clientSecret: string;
  accountId?: string;
  env: "live" | "demo";
};

export type CTraderConfig = CTraderApp & { accessToken: string };

export function ctraderApp(): CTraderApp | null {
  const clientId = process.env.CTRADER_CLIENT_ID?.trim();
  const clientSecret = process.env.CTRADER_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  return {
    clientId,
    clientSecret,
    accountId: process.env.CTRADER_ACCOUNT_ID?.trim() || undefined,
    env: process.env.CTRADER_ENV === "demo" ? "demo" : "live",
  };
}

type Pending = {
  id: string;
  type: number;
  resolve: (payload: Record<string, unknown>) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
  settle: () => void;
};

export type CTraderSymbol = { symbolId: number; symbolName: string };

/** ProtoOAQuoteType. */
const QUOTE = { BID: 1, ASK: 2 } as const;

/** One historical tick. Times are epoch milliseconds. A missing side stays undefined. */
export type CTraderTick = { time: number; bid?: number; ask?: number };

/** Ticks per price unit in cTrader payloads. */
const PRICE_SCALE = 100000;

export class CTraderSession {
  private ws: WebSocket | null = null;
  private pending = new Map<string, Pending>();
  private waiters = new Map<number, Pending[]>();
  private seq = 0;
  private heartbeat: NodeJS.Timeout | null = null;
  private symbolCache: CTraderSymbol[] | null = null;
  private listeners = new Map<number, Set<(payload: Record<string, unknown>) => void>>();
  accountId = 0;

  constructor(private cfg: CTraderConfig) {}

  private get url(): string {
    const host = this.cfg.env === "demo" ? "demo.ctraderapi.com" : "live.ctraderapi.com";
    return `wss://${host}:5036`;
  }

  private open(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) return Promise.resolve();

    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.url);
      const fail = (err: Error) => {
        clearTimeout(timer);
        try {
          ws.terminate();
        } catch {
          /* ignore */
        }
        reject(err);
      };
      const timer = setTimeout(() => fail(new Error("Connection to cTrader timed out.")), 15000);

      ws.once("open", () => {
        clearTimeout(timer);
        this.ws = ws;
        this.heartbeat = setInterval(() => {
          this.sendRaw({ clientMsgId: `hb-${++this.seq}`, payloadType: PAYLOAD.HEARTBEAT, payload: {} });
        }, 10000);
        resolve();
      });

      ws.on("message", (data) => this.onMessage(data.toString()));
      ws.on("error", (err) => fail(err instanceof Error ? err : new Error("cTrader socket error.")));
      ws.on("close", () => {
        this.failAll(new Error("cTrader connection closed."));
        this.ws = null;
      });
    });
  }

  private sendRaw(message: unknown): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(message));
  }

  private onMessage(raw: string): void {
    let msg: { clientMsgId?: string; payloadType?: number; payload?: Record<string, unknown> };
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg.payloadType || msg.payloadType === PAYLOAD.HEARTBEAT) return;

    // Events (depth quotes) have no request waiting: hand them to the listeners first.
    const listeners = this.listeners.get(msg.payloadType);
    if (listeners) for (const cb of listeners) cb(msg.payload ?? {});

    let pending: Pending | undefined;
    if (msg.clientMsgId) pending = this.pending.get(msg.clientMsgId);
    if (!pending) {
      const list = this.waiters.get(msg.payloadType);
      pending = list?.shift();
      if (list && list.length === 0) this.waiters.delete(msg.payloadType);
    }
    if (!pending) return;
    pending.settle();

    if (msg.payloadType === PAYLOAD.ERROR_RES) {
      const code = msg.payload?.errorCode ?? "unknown";
      const description = msg.payload?.description ?? "no description";
      pending.reject(new Error(`cTrader error ${code}: ${description}`));
    } else {
      pending.resolve(msg.payload ?? {});
    }
  }

  private failAll(error: Error): void {
    for (const p of this.pending.values()) {
      p.settle();
      p.reject(error);
    }
    for (const list of this.waiters.values()) {
      for (const p of list) {
        p.settle();
        p.reject(error);
      }
    }
    this.pending.clear();
    this.waiters.clear();
  }

  private request(
    payloadType: number,
    payload: Record<string, unknown>,
    expectType: number,
    timeoutMs = 20000,
  ): Promise<Record<string, unknown>> {
    return new Promise((resolve, reject) => {
      const id = `et-${Date.now()}-${++this.seq}`;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        const list = this.waiters.get(expectType);
        if (list) {
          const i = list.findIndex((p) => p.id === id);
          if (i >= 0) list.splice(i, 1);
        }
        reject(new Error(`cTrader request ${payloadType} timed out.`));
      }, timeoutMs);

      const pending: Pending = {
        id,
        type: expectType,
        resolve,
        reject,
        timer,
        settle: () => {
          clearTimeout(timer);
          this.pending.delete(id);
        },
      };

      this.pending.set(id, pending);
      const list = this.waiters.get(expectType) ?? [];
      list.push(pending);
      this.waiters.set(expectType, list);

      this.sendRaw({ clientMsgId: id, payloadType, payload });
    });
  }

  async connect(): Promise<void> {
    await this.open();
    await this.request(
      PAYLOAD.APP_AUTH_REQ,
      { clientId: this.cfg.clientId, clientSecret: this.cfg.clientSecret },
      PAYLOAD.APP_AUTH_RES,
    );

    const accounts = await this.request(
      PAYLOAD.GET_ACCOUNTS_REQ,
      { accessToken: this.cfg.accessToken },
      PAYLOAD.GET_ACCOUNTS_RES,
    );
    const list = (accounts.ctidTraderAccount ?? []) as { ctidTraderAccountId: number }[];
    const accountId = this.cfg.accountId ? Number(this.cfg.accountId) : list[0]?.ctidTraderAccountId;
    if (!accountId) throw new Error("The cTrader token has no trading account.");

    await this.request(
      PAYLOAD.ACCOUNT_AUTH_REQ,
      { ctidTraderAccountId: accountId, accessToken: this.cfg.accessToken },
      PAYLOAD.ACCOUNT_AUTH_RES,
    );
    this.accountId = accountId;
  }

  async symbols(): Promise<CTraderSymbol[]> {
    if (this.symbolCache) return this.symbolCache;
    const res = await this.request(
      PAYLOAD.SYMBOLS_LIST_REQ,
      { ctidTraderAccountId: this.accountId },
      PAYLOAD.SYMBOLS_LIST_RES,
      30000,
    );
    const rows = (res.symbol ?? []) as CTraderSymbol[];
    this.symbolCache = rows.map((s) => ({ symbolId: s.symbolId, symbolName: s.symbolName }));
    return this.symbolCache;
  }

  /** Find one symbol of this account by name, ignoring case and separators. */
  private async findSymbol(symbolName: string): Promise<CTraderSymbol> {
    const list = await this.symbols();
    const target = symbolName.replace(/[^a-z0-9]/gi, "").toUpperCase();
    const match = list.find((s) => s.symbolName.replace(/[^a-z0-9]/gi, "").toUpperCase() === target);
    if (!match) throw new Error(`Symbol ${symbolName} is not offered by this cTrader account.`);
    return match;
  }

  async candles(
    symbolName: string,
    timeframe: Timeframe,
    count: number,
    digits: number,
  ): Promise<Candle[]> {
    const match = await this.findSymbol(symbolName);

    const res = await this.request(
      PAYLOAD.GET_TRENDBARS_REQ,
      {
        ctidTraderAccountId: this.accountId,
        symbolId: match.symbolId,
        period: CTRADER_PERIOD[timeframe],
        count: Math.min(count, 5000),
        toTimestamp: Date.now(),
      },
      PAYLOAD.GET_TRENDBARS_RES,
      30000,
    );

    const bars = (res.trendbar ?? []) as {
      low?: number;
      deltaOpen?: number;
      deltaHigh?: number;
      deltaClose?: number;
      volume?: number;
      utcTimestampInMinutes?: number;
    }[];

    return bars
      .filter((b) => typeof b.low === "number" && typeof b.utcTimestampInMinutes === "number")
      .map((b) => {
        const low = (b.low as number) / 100000;
        const open = ((b.low as number) + Number(b.deltaOpen ?? 0)) / 100000;
        const high = ((b.low as number) + Number(b.deltaHigh ?? 0)) / 100000;
        const close = ((b.low as number) + Number(b.deltaClose ?? 0)) / 100000;
        return {
          time: (b.utcTimestampInMinutes as number) * 60,
          open: Number(open.toFixed(digits)),
          high: Number(high.toFixed(digits)),
          low: Number(low.toFixed(digits)),
          close: Number(close.toFixed(digits)),
          volume: Number(b.volume ?? 0),
        };
      })
      .sort((a, b) => a.time - b.time);
  }

  /**
   * Historical ticks for one symbol, bid and ask merged on the timestamp.
   * cTrader limits one request to one week, so this pages with `hasMore`.
   * The returned ticks carry no size: OTC markets publish no traded volume.
   */
  async ticks(symbolName: string, fromMs: number, toMs: number): Promise<CTraderTick[]> {
    const match = await this.findSymbol(symbolName);
    const [bids, asks] = await Promise.all([
      this.tickSide(match.symbolId, QUOTE.BID, fromMs, toMs),
      this.tickSide(match.symbolId, QUOTE.ASK, fromMs, toMs),
    ]);

    const merged = new Map<number, CTraderTick>();
    for (const t of bids) {
      merged.set(t.time, { ...(merged.get(t.time) ?? { time: t.time }), bid: t.price });
    }
    for (const t of asks) {
      merged.set(t.time, { ...(merged.get(t.time) ?? { time: t.time }), ask: t.price });
    }
    return [...merged.values()].sort((a, b) => a.time - b.time);
  }

  /** One side of the book, one week at a time, newest page first. */
  private async tickSide(
    symbolId: number,
    type: (typeof QUOTE)[keyof typeof QUOTE],
    fromMs: number,
    toMs: number,
  ): Promise<{ time: number; price: number }[]> {
    const out: { time: number; price: number }[] = [];
    let to = Math.floor(toMs);
    const from = Math.floor(fromMs);

    for (let page = 0; page < 24 && to > from; page++) {
      const res = await this.request(
        PAYLOAD.GET_TICKDATA_REQ,
        {
          ctidTraderAccountId: this.accountId,
          symbolId,
          type,
          fromTimestamp: from,
          toTimestamp: to,
        },
        PAYLOAD.GET_TICKDATA_RES,
        60000,
      );

      const rows = (res.tickData ?? []) as { timestamp?: number; tick?: number }[];
      if (!rows.length) break;

      // The first row holds an absolute time; the rest hold deltas to the row before.
      let cursor = 0;
      let oldest = to;
      for (const row of rows) {
        cursor += Number(row.timestamp ?? 0);
        if (!cursor) continue;
        out.push({ time: cursor, price: Number(row.tick ?? 0) / PRICE_SCALE });
        if (cursor < oldest) oldest = cursor;
      }

      if (!res.hasMore || oldest <= from || oldest >= to) break;
      to = oldest - 1;
    }

    return out;
  }

  /** Listen for one payload type. Returns the unsubscribe. */
  on(type: number, cb: (payload: Record<string, unknown>) => void): () => void {
    const set = this.listeners.get(type) ?? new Set();
    set.add(cb);
    this.listeners.set(type, set);
    return () => set.delete(cb);
  }

  /** Subscribe to live depth quotes for one symbol. */
  async subscribeDepth(symbolName: string): Promise<CTraderSymbol> {
    const list = await this.symbols();
    const target = symbolName.replace(/[^a-z0-9]/gi, "").toUpperCase();
    const match = list.find((s) => s.symbolName.replace(/[^a-z0-9]/gi, "").toUpperCase() === target);
    if (!match) throw new Error(`Symbol ${symbolName} is not offered by this cTrader account.`);

    await this.request(
      PAYLOAD.SUBSCRIBE_DEPTH_QUOTES_REQ,
      { ctidTraderAccountId: this.accountId, symbolId: match.symbolId },
      PAYLOAD.SUBSCRIBE_DEPTH_QUOTES_RES,
    );
    return match;
  }

  async unsubscribeDepth(symbolId: number): Promise<void> {
    await this.request(
      PAYLOAD.UNSUBSCRIBE_DEPTH_QUOTES_REQ,
      { ctidTraderAccountId: this.accountId, symbolId },
      PAYLOAD.UNSUBSCRIBE_DEPTH_QUOTES_RES,
    ).catch(() => undefined);
  }

  close(): void {
    if (this.heartbeat) clearInterval(this.heartbeat);
    this.heartbeat = null;
    try {
      this.ws?.close();
    } catch {
      /* ignore */
    }
    this.ws = null;
  }
}
