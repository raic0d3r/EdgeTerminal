"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, RefreshCw } from "lucide-react";
import type { Candle, Timeframe } from "@/lib/types";

/** Price bins (rows) the user can pick. */
const BIN_CHOICES = [24, 36, 60, 90];
/** Bars in view. */
const BAR_CHOICES = [30, 60, 90, 180, 300];
/** Time columns in the map. */
const COLUMNS = 96;
/** Remembers the closed/open state of the section. */
const OPEN_KEY = "et.liq.open";

type Session = "ALL" | "ASIA" | "LDN" | "NY" | "HISTORY";
type Intensity = "Low" | "Medium" | "High";

/** Session hours in UTC. A candle is in the session when its hour is inside. */
const SESSIONS: Record<"ASIA" | "LDN" | "NY", { from: number; to: number }> = {
  ASIA: { from: 0, to: 9 },
  LDN: { from: 7, to: 16 },
  NY: { from: 12, to: 21 },
};

const GAMMA: Record<Intensity, number> = { Low: 0.75, Medium: 0.55, High: 0.35 };

type Model = {
  rows: number;
  cols: number;
  lo: number;
  hi: number;
  step: number;
  values: Float32Array;
  rowTotals: number[];
  maxRowTotal: number;
  scale: number;
  priceRow: number;
  priceFor: (row: number) => number;
};

function colorAt(t: number): string {
  const stops: [number, [number, number, number]][] = [
    [0, [10, 32, 48]],
    [0.18, [14, 62, 88]],
    [0.4, [16, 132, 126]],
    [0.6, [74, 196, 92]],
    [0.78, [240, 206, 60]],
    [0.9, [242, 138, 42]],
    [1, [239, 68, 68]],
  ];
  let from = stops[0];
  let to = stops[stops.length - 1];
  for (let index = 1; index < stops.length; index += 1) {
    if (t <= stops[index][0]) {
      from = stops[index - 1];
      to = stops[index];
      break;
    }
  }
  const span = to[0] - from[0] || 1;
  const mix = Math.min(1, Math.max(0, (t - from[0]) / span));
  const rgb = from[1].map((value, index) => Math.round(value + (to[1][index] - value) * mix));
  return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
}

function hourInSession(candle: Candle, session: Session): boolean {
  if (session === "ALL" || session === "HISTORY") return true;
  const hour = new Date(candle.time * 1000).getUTCHours();
  const window = SESSIONS[session];
  return hour >= window.from && hour < window.to;
}

/**
 * Build the price × time grid from the candles. Each candle adds its tick
 * volume to every price bin it touches, so we get an activity map without a
 * real order book.
 */
function buildModel(candles: Candle[], rows: number, price: number | null): Model | null {
  if (candles.length < 10) return null;

  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  for (const candle of candles) {
    if (candle.low < lo) lo = candle.low;
    if (candle.high > hi) hi = candle.high;
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return null;

  const pad = (hi - lo) * 0.01;
  lo -= pad;
  hi += pad;
  const step = (hi - lo) / rows;
  const cols = Math.min(COLUMNS, candles.length);
  const values = new Float32Array(rows * cols);
  const rowTotals = new Array<number>(rows).fill(0);
  const perColumn = candles.length / cols;

  candles.forEach((candle, index) => {
    const col = Math.min(cols - 1, Math.floor(index / perColumn));
    const lowBin = Math.max(0, Math.min(rows - 1, Math.floor((candle.low - lo) / step)));
    const highBin = Math.max(0, Math.min(rows - 1, Math.floor((candle.high - lo) / step)));
    const spans = highBin - lowBin + 1;
    const share = Math.max(candle.volume, 1) / spans;
    for (let row = lowBin; row <= highBin; row += 1) {
      // Row 0 is the top of the price range.
      const flipped = rows - 1 - row;
      values[flipped * cols + col] += share;
      rowTotals[flipped] += share;
    }
  });

  // A 95th percentile scale keeps one spike from washing out the whole map.
  const sorted = Array.from(values)
    .filter((value) => value > 0)
    .sort((a, b) => a - b);
  const scale = sorted.length ? sorted[Math.floor(sorted.length * 0.95)] : 1;
  const maxRowTotal = Math.max(...rowTotals, 1);

  const priceRow = Math.min(
    rows - 1,
    Math.max(0, Math.floor(rows - 1 - ((price ?? candles[candles.length - 1].close) - lo) / step)),
  );

  return {
    rows,
    cols,
    lo,
    hi,
    step,
    values,
    rowTotals,
    maxRowTotal,
    scale: scale || 1,
    priceRow,
    priceFor: (row) => lo + (rows - 1 - row + 0.5) * step,
  };
}

function paintModel(
  canvas: HTMLCanvasElement,
  model: Model,
  digits: number,
  candles: Candle[],
  options: { lines: boolean; depth: boolean; candles: boolean; bubbles: boolean; gamma: number },
) {
  const wrap = canvas.parentElement;
  const width = wrap?.clientWidth ?? canvas.clientWidth;
  const height = wrap?.clientHeight ?? canvas.clientHeight;
  if (!width || !height) return;

  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#0a1826";
  ctx.fillRect(0, 0, width, height);

  const padY = 8;
  const mapX = 6;
  const mapY = padY;
  const mapH = height - padY * 2;
  const mapW = Math.round(width * 0.6);
  const labelX = mapX + mapW + 6;
  const depthX = labelX + 58;
  const depthW = Math.max(30, width - depthX - 8);
  const cellW = mapW / model.cols;
  const cellH = mapH / model.rows;
  const yForPrice = (price: number) => mapY + ((model.hi - price) / (model.hi - model.lo)) * mapH;

  for (let row = 0; row < model.rows; row += 1) {
    const y = mapY + row * cellH;
    for (let col = 0; col < model.cols; col += 1) {
      const value = model.values[row * model.cols + col];
      if (value <= 0) continue;
      const intensity = Math.pow(Math.min(1, value / model.scale), options.gamma);
      ctx.fillStyle = colorAt(intensity);
      ctx.fillRect(mapX + col * cellW, y, cellW + 0.6, cellH + 0.6);
    }
  }

  if (options.bubbles) {
    let drawn = 0;
    for (let row = 0; row < model.rows && drawn < 110; row += 1) {
      for (let col = 0; col < model.cols && drawn < 110; col += 1) {
        const ratioValue = model.values[row * model.cols + col] / model.scale;
        if (ratioValue < 0.82) continue;
        const radius = 2 + Math.min(6, ratioValue * 5);
        ctx.beginPath();
        ctx.arc(mapX + col * cellW + cellW / 2, mapY + row * cellH + cellH / 2, radius, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(226, 232, 240, 0.5)";
        ctx.lineWidth = 1;
        ctx.stroke();
        drawn += 1;
      }
    }
  }

  if (options.candles && candles.length > 1) {
    const perColumn = candles.length / model.cols;
    const stride = Math.max(1, Math.ceil(perColumn));
    const bodyW = Math.max(1.2, cellW * 0.42);
    for (let index = 0; index < candles.length; index += stride) {
      const candle = candles[index];
      const col = Math.min(model.cols - 1, Math.floor(index / perColumn));
      const x = mapX + col * cellW + cellW / 2;
      const up = candle.close >= candle.open;
      ctx.strokeStyle = "rgba(226, 232, 240, 0.22)";
      ctx.beginPath();
      ctx.moveTo(x, yForPrice(candle.high));
      ctx.lineTo(x, yForPrice(candle.low));
      ctx.stroke();
      ctx.fillStyle = up ? "rgba(148, 233, 178, 0.5)" : "rgba(248, 160, 176, 0.5)";
      const bodyTop = yForPrice(Math.max(candle.open, candle.close));
      const bodyBottom = yForPrice(Math.min(candle.open, candle.close));
      ctx.fillRect(x - bodyW / 2, bodyTop, bodyW, Math.max(1, bodyBottom - bodyTop));
    }
  }

  const strong = Math.max(model.maxRowTotal * 0.8, 1);
  ctx.save();
  ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textBaseline = "middle";
  const labelEvery = Math.max(1, Math.round(model.rows / 9));
  for (let row = 0; row < model.rows; row += 1) {
    const y = mapY + row * cellH;
    if (options.lines && model.rowTotals[row] >= strong) {
      ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(mapX, y + cellH / 2);
      ctx.lineTo(width - 8, y + cellH / 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (row % labelEvery === 0) {
      ctx.fillStyle = "rgba(148, 163, 184, 0.9)";
      ctx.textAlign = "left";
      ctx.fillText(model.priceFor(row).toFixed(digits), labelX, y + cellH / 2);
    }
  }

  if (options.depth) {
    for (let row = 0; row < model.rows; row += 1) {
      const total = model.rowTotals[row];
      if (total <= 0) continue;
      const barW = Math.max(1, (total / model.maxRowTotal) * depthW);
      const y = mapY + row * cellH + cellH * 0.15;
      ctx.fillStyle = row < model.priceRow ? "rgba(244, 63, 94, 0.7)" : "rgba(34, 197, 94, 0.65)";
      ctx.fillRect(depthX, y, barW, Math.max(1, cellH * 0.7));
    }
  }

  // The current price is the last line, so it always shows.
  const priceY = mapY + model.priceRow * cellH + cellH / 2;
  ctx.strokeStyle = "rgba(226, 232, 240, 0.9)";
  ctx.lineWidth = 1.2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(mapX, priceY);
  ctx.lineTo(width - 8, priceY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 1;

  const price = model.priceFor(model.priceRow);
  const tag = price.toFixed(digits);
  ctx.font = "600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace";
  const tagW = ctx.measureText(tag).width + 10;
  ctx.fillStyle = "rgba(226, 232, 240, 0.95)";
  ctx.fillRect(labelX - 2, priceY - 8, Math.max(tagW, 54), 16);
  ctx.fillStyle = "#0a1826";
  ctx.textAlign = "left";
  ctx.fillText(tag, labelX + 3, priceY);
  ctx.restore();
}

/**
 * The institutional liquidity heatmap. It sits under the chart and shows where
 * recent candles traded most, from tick volume, plus the depth profile.
 */
export function LiquidityHeatmap({
  candles,
  digits,
  symbol,
  timeframe,
  source,
  updatedAt,
  refreshing,
  onRefresh,
}: {
  candles: Candle[];
  digits: number;
  symbol: string;
  timeframe: Timeframe;
  source: "ctrader" | "demo";
  updatedAt: string;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const [open, setOpen] = useState(true);
  const [session, setSession] = useState<Session>("ALL");
  const [bars, setBars] = useState(90);
  const [bins, setBins] = useState(36);
  const [intensity, setIntensity] = useState<Intensity>("Medium");
  const [showCandles, setShowCandles] = useState(false);
  const [showBubbles, setShowBubbles] = useState(false);
  const [showLines, setShowLines] = useState(true);
  const [showDepth, setShowDepth] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  // Open state is saved, so a closed section stays closed after a reload.
  useEffect(() => {
    try {
      if (window.localStorage.getItem(OPEN_KEY) === "closed") setOpen(false);
    } catch {
      /* storage can be off; the section then opens by default */
    }
  }, []);

  const toggle = useCallback(() => {
    setOpen((value) => {
      const next = !value;
      try {
        window.localStorage.setItem(OPEN_KEY, next ? "open" : "closed");
      } catch {
        /* ignore a blocked storage */
      }
      return next;
    });
  }, []);

  const view = useMemo(() => {
    let list = candles.filter((candle) => hourInSession(candle, session));
    if (session !== "HISTORY") list = list.slice(-bars);
    return list;
  }, [candles, session, bars]);

  const last = view[view.length - 1] ?? candles[candles.length - 1];
  const price = last?.close ?? null;
  const model = useMemo(() => buildModel(view, bins, price), [view, bins, price]);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !model) return;
    paintModel(canvas, model, digits, view, {
      lines: showLines,
      depth: showDepth,
      candles: showCandles,
      bubbles: showBubbles,
      gamma: GAMMA[intensity],
    });
  }, [model, digits, view, showLines, showDepth, showCandles, showBubbles, intensity]);

  useEffect(() => {
    paint();
    // The first paint can land before the layout settles, so draw once more.
    const frame = requestAnimationFrame(() => paint());
    return () => cancelAnimationFrame(frame);
  }, [paint]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const observer = new ResizeObserver(() => paint());
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [paint]);

  const zones = useMemo(() => {
    if (!model) return [];
    const rows = model.rowTotals
      .map((total, row) => ({ row, total }))
      .filter((item) => item.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 20);
    const near = [...rows]
      .sort((a, b) => Math.abs(a.row - model.priceRow) - Math.abs(b.row - model.priceRow))
      .slice(0, 5)
      .sort((a, b) => a.row - b.row);
    const peak = rows[0]?.total ?? 1;
    return near.map((item) => ({
      row: item.row,
      price: model.priceFor(item.row),
      share: Math.round((item.total / peak) * 100),
    }));
  }, [model]);

  const share = useMemo(() => {
    if (!model) return 0;
    const top = [...model.rowTotals].sort((a, b) => b - a).slice(0, Math.max(1, Math.round(model.rows * 0.2)));
    const sum = top.reduce((total, value) => total + value, 0);
    const all = model.rowTotals.reduce((total, value) => total + value, 0);
    return all > 0 ? Math.round((sum / all) * 100) : 0;
  }, [model]);

  const heaviest = useMemo(() => {
    if (!model) return null;
    const row = model.rowTotals.indexOf(Math.max(...model.rowTotals));
    return { row, price: model.priceFor(row) };
  }, [model]);

  const symbolLabel = symbol.length === 6 ? `${symbol.slice(0, 3)}/${symbol.slice(3)}` : symbol;
  const sessionLabel = session === "HISTORY" ? "whole history" : session === "ALL" ? "all sessions" : session;

  return (
    <section className="liq-section">
      <button
        type="button"
        className="liq-toggle"
        onClick={toggle}
        aria-expanded={open}
        title={open ? "Hide this section" : "Show this section"}
      >
        <span className="liq-toggle-title">Institutional Liquidity Heatmap</span>
        <span className="liq-toggle-icon">
          <ChevronDown size={16} />
        </span>
      </button>

      {open && (
        <div className="card liq-card">
          <div className="card-head" style={{ marginBottom: 4 }}>
            <div>
              <div className="liq-eyebrow">Edge Terminal · Market microstructure</div>
              <div className="liq-title">Institutional Liquidity Heatmap</div>
              <p className="liq-sub">
                Liquidity-style time × price map with activity bubbles, depth profile and candle-derived prints.
              </p>
            </div>
            <button className="btn sm ghost" onClick={onRefresh} disabled={refreshing} title="Load fresh candles">
              <RefreshCw size={13} /> {refreshing ? "Loading…" : "Refresh"}
            </button>
          </div>

          <div className="liq-meta">
            <div className="liq-stat">
              <span>Current price</span>
              <b>{price !== null ? price.toFixed(digits) : "—"}</b>
            </div>
            <div className="liq-stat">
              <span>Bars in view</span>
              <b>{view.length}</b>
            </div>
            <div className="liq-stat">
              <span>Data source</span>
              <b>{source === "ctrader" ? "cTrader" : "Demo data"}</b>
            </div>
            <div className="liq-stat">
              <span>Updated</span>
              <b>{updatedAt || "—"}</b>
            </div>
          </div>

          <div className="liq-controls">
            <div className="liq-sessions" role="group" aria-label="Session filter">
              {(["ALL", "ASIA", "LDN", "NY", "HISTORY"] as Session[]).map((item) => (
                <button
                  type="button"
                  key={item}
                  className={`liq-chip${session === item ? " active" : ""}`}
                  onClick={() => setSession(item)}
                  title={
                    item === "HISTORY"
                      ? "Use every loaded bar"
                      : item === "ALL"
                        ? "Use every session"
                        : `Use ${item} session bars only`
                  }
                >
                  {item === "HISTORY" ? "History" : item}
                </button>
              ))}
            </div>

            <label className="liq-check">
              Bars
              <select
                className="select sm"
                value={bars}
                onChange={(event) => setBars(Number(event.target.value))}
                aria-label="Bars in view"
              >
                {BAR_CHOICES.map((choice) => (
                  <option key={choice} value={choice}>
                    {choice}
                  </option>
                ))}
              </select>
            </label>

            <label className="liq-check">
              Price bins
              <select
                className="select sm"
                value={bins}
                onChange={(event) => setBins(Number(event.target.value))}
                aria-label="Price bins"
              >
                {BIN_CHOICES.map((choice) => (
                  <option key={choice} value={choice}>
                    {choice}
                  </option>
                ))}
              </select>
            </label>

            <label className="liq-check">
              Intensity
              <select
                className="select sm"
                value={intensity}
                onChange={(event) => setIntensity(event.target.value as Intensity)}
                aria-label="Colour intensity"
              >
                {(["Low", "Medium", "High"] as Intensity[]).map((choice) => (
                  <option key={choice} value={choice}>
                    {choice}
                  </option>
                ))}
              </select>
            </label>

            <label className="liq-check">
              <input
                type="checkbox"
                checked={showCandles}
                onChange={(event) => setShowCandles(event.target.checked)}
              />
              Candles
            </label>
            <label className="liq-check">
              <input
                type="checkbox"
                checked={showBubbles}
                onChange={(event) => setShowBubbles(event.target.checked)}
              />
              Activity bubbles
            </label>
            <label className="liq-check">
              <input type="checkbox" checked={showLines} onChange={(event) => setShowLines(event.target.checked)} />
              Liquidity levels
            </label>
            <label className="liq-check">
              <input type="checkbox" checked={showDepth} onChange={(event) => setShowDepth(event.target.checked)} />
              Depth profile
            </label>
          </div>

          <div className="liq-map-head">
            <span>Price / liquidity map</span>
            <span>
              {symbolLabel} · {timeframe} · {sessionLabel} · {view.length} bars · UTC
            </span>
          </div>
          <div className="liq-canvas-wrap" ref={wrapRef}>
            <canvas className="liq-canvas" ref={canvasRef} aria-label={`Liquidity heatmap for ${symbolLabel}`} />
          </div>

          <div className="liq-legend">
            <span>
              <span className="liq-swatch" style={{ background: "#0e3e58" }} />
              Current activity
            </span>
            <span>
              <span className="liq-swatch" style={{ background: "#12847e" }} />
              Moderate
            </span>
            <span>
              <span className="liq-swatch" style={{ background: "#f0ce3c" }} />
              High
            </span>
            <span>
              <span className="liq-swatch" style={{ background: "#ef4444" }} />
              Highest
            </span>
            <span>
              <span className="liq-swatch" style={{ background: "#e2e8f0" }} />
              Current price
            </span>
            {showDepth && (
              <span>
                <span className="liq-swatch" style={{ background: "rgba(244,63,94,0.7)" }} />
                Supply bars
                <span className="liq-swatch" style={{ background: "rgba(34,197,94,0.65)", marginLeft: 10 }} />
                Demand bars
              </span>
            )}
          </div>

          <div className="liq-foot">
            <div className="liq-panel">
              <h4>Liquidity interpretation</h4>
              <p className="liq-text">
                {model
                  ? `${share}% of the tick volume sits in the ${Math.max(1, Math.round(model.rows * 0.2))} strongest price levels. The heaviest level is ${heaviest ? heaviest.price.toFixed(digits) : "—"}, and price trades ${heaviest && price !== null && price >= heaviest.price ? "at or above" : "below"} it. Horizontal bands show where price stayed the longest, so stops can cluster there. These bands are not real orders: the provider sends candles, not trade size.`
                  : "No map for this filter. Pick ALL, or a larger bar count."}
              </p>
            </div>
            <div className="liq-panel">
              <h4>Nearest potential liquidity zones</h4>
              {zones.length === 0 && <p className="liq-text">No zones yet.</p>}
              {zones.map((zone) => {
                const above = zone.row < (model?.priceRow ?? 0);
                return (
                  <div className="liq-zone-row" key={zone.row}>
                    <span className={above ? "side-sell" : "side-buy"}>
                      {above ? "SELL SIDE" : "BUY SIDE"} LIQ
                    </span>
                    <span className="liq-side">{above ? "above price" : "below price"}</span>
                    <b>{zone.price.toFixed(digits)}</b>
                    <span className="liq-side">{zone.share}% of peak</span>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="liq-note">
            This is an estimated heatmap, not a real order book. The provider sends candles with tick volume and no
            trade size. Levels, depth bars and zones come from candle ranges only. Sessions use UTC hours. Source:{" "}
            {source === "ctrader" ? "cTrader" : "demo data"}.
          </p>
        </div>
      )}
    </section>
  );
}
