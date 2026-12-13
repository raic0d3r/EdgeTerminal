"use client";

import {
  registerChartType,
  registerRendererLayer,
  type RendererLayerArgs,
  type RendererLayerInstance,
  type SeriesDataEngine,
  type SeriesDataEngineHost,
} from "@luxalgo/vela/workspace";
import { fromVelaSymbol, toTimeframe } from "@/lib/vela/provider";

/**
 * Footprint as a CHART STYLE (the Candles / Bars / Line picker), not an overlay.
 *
 * cTrader publishes no traded volume: each tick counts as one. The buy/sell split is the
 * tick rule (up-tick buy, down-tick sell), so the numbers are tick volume, not contract size.
 */

export type FootprintLevelView = { price: number; buy: number; sell: number };

export type FootprintBarView = {
  /** Bar open, epoch ms (Vela's unit). */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  delta: number;
  poc: number;
  rowSize: number;
  levels: FootprintLevelView[];
};

export type FootprintLayerPayload = {
  bars: FootprintBarView[];
  digits: number;
  source: "ctrader" | "demo";
  rowTicks: number;
};

type ServerBar = Omit<FootprintBarView, "time"> & { time: number };

type ServerPayload = {
  bars: ServerBar[];
  digits: number;
  source: "ctrader" | "demo";
  rowTicks: number;
  error?: string;
};

const BUY = "38,166,154";
const SELL = "239,83,80";
/** Ticks per price row the style asks for. */
const ROW_TICKS = 5;
/** How often a live chart pulls the forming bar again. */
const REFRESH_MS = 20000;

function alpha(value: number, max: number): number {
  if (!(max > 0)) return 0.1;
  return Math.min(0.9, 0.12 + (value / max) * 0.7);
}

function compact(value: number): string {
  if (value >= 10000) return `${(value / 1000).toFixed(0)}k`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
  return value >= 100 ? value.toFixed(0) : value.toFixed(1);
}

class FootprintLayer implements RendererLayerInstance {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private inked = false;

  mount(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
  }

  render(args: RendererLayerArgs): void {
    const ctx = this.ctx;
    const canvas = this.canvas;
    if (!ctx || !canvas) return;

    if (this.inked) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      this.inked = false;
    }

    const payload = args.data as FootprintLayerPayload | undefined;
    if (!payload || !payload.bars.length) return;

    const { coords, scale, bounds, theme } = args;
    const width = coords.width;
    const plotBottom = bounds.top + bounds.height;
    const barWidth = Math.max(1, Math.min(coords.bodySpacing() - 1, 60));
    const half = barWidth / 2;
    // Below this the ladder cannot hold a number: one delta column per bar instead.
    const cells = barWidth >= 3.5;

    let maxDelta = 1;
    for (const bar of payload.bars) maxDelta = Math.max(maxDelta, Math.abs(bar.delta));

    ctx.setTransform(coords.dpr, 0, 0, coords.dpr, 0, 0);
    ctx.direction = "ltr";
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, bounds.top, width, bounds.height);
    ctx.clip();

    for (const bar of payload.bars) {
      const x = coords.timeToX(bar.time);
      if (Number.isNaN(x)) continue;
      if (x < -barWidth || x > width + barWidth) continue;

      const top = coords.priceToY(bar.high, scale, bounds);
      const bottom = coords.priceToY(bar.low, scale, bounds);
      if (bottom < bounds.top - 2 || top > plotBottom + 2) continue;

      if (!cells) {
        const strength = Math.min(1, Math.abs(bar.delta) / maxDelta);
        ctx.fillStyle =
          bar.delta >= 0 ? `rgba(${BUY},${0.2 + strength * 0.6})` : `rgba(${SELL},${0.2 + strength * 0.6})`;
        ctx.fillRect(x - 0.5, top, 1, Math.max(1, bottom - top));
        continue;
      }

      const barLeft = x - half;
      let maxLevel = 0;
      for (const level of bar.levels) maxLevel = Math.max(maxLevel, level.buy + level.sell);

      const rowPx = Math.abs(coords.priceToY(bar.low + bar.rowSize, scale, bounds) - bottom);
      const drawText = barWidth >= 17 && rowPx >= 6;

      for (const level of bar.levels) {
        const yTop = coords.priceToY(level.price + bar.rowSize, scale, bounds);
        const yBottom = coords.priceToY(level.price, scale, bounds);
        const h = yBottom - yTop;
        if (h < 0.5) continue;
        if (yBottom < bounds.top || yTop > plotBottom) continue;

        const sell = level.sell;
        const buy = level.buy;

        ctx.fillStyle = `rgba(${SELL},${alpha(sell, maxLevel)})`;
        ctx.fillRect(barLeft, yTop, half - 0.5, Math.max(0.5, h));
        ctx.fillStyle = `rgba(${BUY},${alpha(buy, maxLevel)})`;
        ctx.fillRect(x + 0.5, yTop, half - 0.5, Math.max(0.5, h));

        if (drawText && h >= 6) {
          const cy = yTop + h / 2;
          ctx.font = `${barWidth >= 26 ? 9 : 8}px ${theme.fontFamily}`;
          ctx.textBaseline = "middle";
          ctx.fillStyle = theme.textColor;
          ctx.globalAlpha = 0.85;
          if (sell >= 1) {
            ctx.textAlign = "left";
            ctx.fillText(compact(sell), barLeft + 1, cy);
          }
          if (buy >= 1) {
            ctx.textAlign = "right";
            ctx.fillText(compact(buy), x + half - 1, cy);
          }
          ctx.globalAlpha = 1;
        }
      }

      const yPoc = coords.priceToY(bar.poc, scale, bounds);
      ctx.fillStyle = theme.textColor;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(barLeft, Math.round(yPoc), barWidth, 1);
      ctx.globalAlpha = 1;

      if (bar.delta !== 0) {
        const base = coords.priceToY(bar.low, scale, bounds) + 3;
        const h = Math.min(16, (Math.abs(bar.delta) / maxDelta) * 16);
        ctx.fillStyle = bar.delta > 0 ? `rgba(${BUY},0.9)` : `rgba(${SELL},0.9)`;
        ctx.fillRect(x - 1, bar.delta > 0 ? base : base + h, 2, h);
      }
    }

    ctx.restore();
    this.inked = true;
  }

  destroy(): void {
    this.canvas = null;
    this.ctx = null;
  }
}

/** The style's data side: fetch the footprint for the chart's bars and push it to the layer. */
class FootprintEngine implements SeriesDataEngine {
  private host: SeriesDataEngineHost | null = null;
  private fetching = false;
  private lastFetch = 0;
  private hidden = false;
  /** The request the newest fetch belongs to; a market switch replaces it. */
  private reqKey = "";

  start(host: SeriesDataEngineHost): void {
    this.host = host;
    this.hidden = false;
    this.fetching = false;
    this.lastFetch = 0;
    this.reqKey = "";
    void this.load();
  }

  suspend(): void {
    this.hidden = true;
    this.host?.pushData(undefined);
  }

  resume(): void {
    this.hidden = false;
    void this.load();
  }

  stop(): void {
    this.hidden = true;
    this.host?.pushData(undefined);
    this.host = null;
  }

  onBars(): void {
    if (this.hidden || this.fetching) return;
    if (Date.now() - this.lastFetch < REFRESH_MS) return;
    void this.load();
  }

  onViewport(): void {
    // The renderer repaints the visible range on its own; nothing to refetch here.
  }

  onSettings(): void {
    // No style settings yet.
  }

  private async load(): Promise<void> {
    const host = this.host;
    if (!host || this.hidden) return;
    if (this.fetching) return;

    const timeframe = toTimeframe(host.timeframe);
    if (!timeframe) return;
    const symbol = fromVelaSymbol(host.symbol);
    const key = `${symbol}|${timeframe}`;

    this.reqKey = key;
    this.fetching = true;
    this.lastFetch = Date.now();
    host.pushPending([[(host.bars()[0]?.time ?? Date.now()) as number, Date.now()]]);

    try {
      const res = await fetch(
        `/api/market/footprint?symbol=${encodeURIComponent(symbol)}&timeframe=${timeframe}&count=320&row=${ROW_TICKS}`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error(`footprint ${res.status}`);
      const data = (await res.json()) as ServerPayload;
      if (this.reqKey !== key || !this.host || this.hidden) return;
      const payload: FootprintLayerPayload = {
        bars: (data.bars ?? []).map((bar) => ({ ...bar, time: bar.time * 1000 })),
        digits: data.digits,
        source: data.source,
        rowTicks: data.rowTicks,
      };
      this.host.pushData(payload);
    } catch {
      if (this.reqKey === key) this.host?.pushData(undefined);
    } finally {
      if (this.reqKey === key) {
        this.fetching = false;
        this.host?.pushPending([]);
      }
    }
  }
}

let registered = false;

/** Register the footprint price style and its layer. Call before the workspace is built. */
export function registerFootprint(): void {
  if (registered) return;
  registered = true;

  registerRendererLayer({
    id: "footprint",
    placement: "above-data",
    create: () => new FootprintLayer(),
  });

  registerChartType({
    id: "footprint",
    label: "Footprint",
    // The ladder replaces the candles instead of sitting on top of them.
    basePainting: "none",
    dataEngine: () => new FootprintEngine(),
    supports: () => true,
  });
}
