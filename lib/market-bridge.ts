"use client";

import { useSyncExternalStore } from "react";
import type { Timeframe } from "@/lib/types";

/**
 * A tiny shared store for the chart's current market. The terminal writes it;
 * the strip above the page header reads it and sends timeframe picks back,
 * so the two stay in step without a prop chain.
 */
export type ChartMarket = {
  symbol: string;
  timeframe: Timeframe;
  price: number | null;
  changePct: number;
  digits: number;
};

const FALLBACK: ChartMarket = {
  symbol: "XAUUSD",
  timeframe: "H1",
  price: null,
  changePct: 0,
  digits: 2,
};

let current: ChartMarket = FALLBACK;
const listeners = new Set<() => void>();
let timeframeSelector: ((timeframe: Timeframe) => void) | null = null;

export function publishMarket(next: ChartMarket): void {
  if (
    next.symbol === current.symbol &&
    next.timeframe === current.timeframe &&
    next.price === current.price &&
    next.changePct === current.changePct &&
    next.digits === current.digits
  ) {
    return;
  }
  current = next;
  for (const listener of listeners) listener();
}

/** The terminal registers the function that puts a timeframe on the chart. */
export function registerTimeframeSelector(fn: ((timeframe: Timeframe) => void) | null): void {
  timeframeSelector = fn;
}

/** Ask the chart to switch to this timeframe. */
export function selectTimeframe(timeframe: Timeframe): void {
  timeframeSelector?.(timeframe);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ChartMarket {
  return current;
}

/** The chart symbol, timeframe and price, as the terminal last published them. */
export function useChartMarket(): ChartMarket {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
