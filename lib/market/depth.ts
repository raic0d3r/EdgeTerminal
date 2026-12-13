import type { SymbolInfo } from "@/lib/types";

export type DepthLevel = { price: number; size: number };

export type DepthSnapshot = {
  symbol: string;
  bid: number | null;
  ask: number | null;
  bids: DepthLevel[];
  asks: DepthLevel[];
  source: "live" | "demo";
  note?: string;
  time: number;
};

/** One price step that looks like a tick for the symbol (a pip on FX). */
export function depthStep(symbol: SymbolInfo): number {
  const base = 10 ** -symbol.digits;
  if (symbol.category === "Forex" || symbol.category === "Metals") return base * 10;
  return base;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable starting price for the synthetic book, near the symbol reference. */
function anchorPrice(symbol: SymbolInfo): number {
  return symbol.basePrice;
}

/**
 * A synthetic order book for demo mode: spread plus 12 levels a side, sizes that
 * change every tick. The shape looks like a real FX book (denser near the touch).
 */
export function demoDepth(symbol: SymbolInfo, tick: number): DepthSnapshot {
  const step = depthStep(symbol);
  const rand = mulberry32(Math.floor(Date.now() / 700) + tick);
  const drift = (rand() - 0.5) * step * 6;
  const mid = anchorPrice(symbol) + drift;
  const spread = step * (symbol.category === "Forex" ? 1 : 2);
  const bid = Number((mid - spread / 2).toFixed(symbol.digits));
  const ask = Number((mid + spread / 2).toFixed(symbol.digits));

  const levels = (side: "bid" | "ask"): DepthLevel[] => {
    const out: DepthLevel[] = [];
    for (let i = 0; i < 5; i++) {
      const price = side === "bid" ? bid - i * step : ask + i * step;
      const falloff = 1 - i * 0.055;
      const size = 0.4 + rand() * 26 * falloff;
      out.push({ price: Number(price.toFixed(symbol.digits)), size: Number(size.toFixed(2)) });
    }
    return out;
  };

  return {
    symbol: symbol.id,
    bid,
    ask,
    bids: levels("bid"),
    asks: levels("ask"),
    source: "demo",
    note: "Demo book. Add cTrader API keys for live depth.",
    time: Date.now(),
  };
}
