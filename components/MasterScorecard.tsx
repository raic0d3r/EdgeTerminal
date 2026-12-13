"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { ChevronDown, CircleHelp, RefreshCw } from "lucide-react";
import { FedPolicy } from "@/components/FedPolicy";
import type { Analysis, Candle, MarketResponse, Timeframe } from "@/lib/types";

const OPEN_KEY = "et.ms.open";

type MatrixRow = { label: string; trend: "up" | "down" | "flat" | null; rsi: number | null; change: number | null };

const FRAMES: { id: Timeframe; label: string }[] = [
  { id: "M5", label: "5M" },
  { id: "M15", label: "15M" },
  { id: "H1", label: "1H" },
  { id: "H4", label: "4H" },
  { id: "D1", label: "DAILY" },
];

function ema(values: number[], length: number): number | null {
  if (values.length < length) return null;
  const factor = 2 / (length + 1);
  let value = values.slice(0, length).reduce((sum, item) => sum + item, 0) / length;
  for (let index = length; index < values.length; index += 1) {
    value = (values[index] - value) * factor + value;
  }
  return value;
}

function rsi(values: number[], length = 14): number | null {
  if (values.length <= length) return null;
  let gains = 0;
  let losses = 0;
  for (let index = 1; index <= length; index += 1) {
    const change = values[index] - values[index - 1];
    if (change >= 0) gains += change;
    else losses -= change;
  }
  let averageGain = gains / length;
  let averageLoss = losses / length;
  for (let index = length + 1; index < values.length; index += 1) {
    const change = values[index] - values[index - 1];
    averageGain = (averageGain * (length - 1) + Math.max(change, 0)) / length;
    averageLoss = (averageLoss * (length - 1) + Math.max(-change, 0)) / length;
  }
  if (averageLoss === 0) return 100;
  const strength = averageGain / averageLoss;
  return 100 - 100 / (1 + strength);
}

function biasWord(bias: Analysis["bias"] | undefined): string {
  if (bias === "strong_buy" || bias === "buy") return "BULLISH";
  if (bias === "strong_sell" || bias === "sell") return "BEARISH";
  return "NEUTRAL";
}

function tone(bias: Analysis["bias"] | undefined): "bull" | "bear" | "flat" {
  if (bias === "strong_buy" || bias === "buy") return "bull";
  if (bias === "strong_sell" || bias === "sell") return "bear";
  return "flat";
}

/** A level row for the key level table. */
type LevelRow = { label: string; note: string; price: number };

/**
 * The master scorecard: one bias score from the signal engine, a technical
 * summary, multi-timeframe alignment and the calculated price levels.
 */
export function MasterScorecard({
  analysis,
  candles,
  digits,
  symbol,
  timeframe,
  refreshing,
  onRefresh,
}: {
  analysis: Analysis | null;
  candles: Candle[];
  digits: number;
  symbol: string;
  timeframe: Timeframe;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const [open, setOpen] = useState(true);
  const [guide, setGuide] = useState(false);
  const [matrix, setMatrix] = useState<MatrixRow[] | null>(null);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(OPEN_KEY) === "closed") setOpen(false);
    } catch {
      /* storage can be off; the section then opens by default */
    }
  }, []);

  function toggle() {
    setOpen((value) => {
      const next = !value;
      try {
        window.localStorage.setItem(OPEN_KEY, next ? "open" : "closed");
      } catch {
        /* ignore a blocked storage */
      }
      return next;
    });
  }

  // Alignment needs each timeframe, so load a small set of candles for each.
  useEffect(() => {
    let cancelled = false;
    async function run() {
      const rows = await Promise.all(
        FRAMES.map(async (frame) => {
          try {
            const res = await fetch(
              `/api/market/candles?symbol=${encodeURIComponent(symbol)}&timeframe=${frame.id}&count=200`,
              { cache: "no-store" },
            );
            if (!res.ok) return { label: frame.label, trend: null, rsi: null, change: null } as MatrixRow;
            const payload = (await res.json()) as MarketResponse;
            const closes = payload.candles.map((candle) => candle.close);
            const fast = ema(closes, 20);
            const slow = ema(closes, 50);
            const last = closes[closes.length - 1];
            const past = closes[Math.max(0, closes.length - 21)];
            return {
              label: frame.label,
              trend: fast === null || slow === null ? null : fast > slow ? "up" : fast < slow ? "down" : "flat",
              rsi: rsi(closes),
              change: last && past ? ((last - past) / past) * 100 : null,
            } as MatrixRow;
          } catch {
            return { label: frame.label, trend: null, rsi: null, change: null } as MatrixRow;
          }
        }),
      );
      if (!cancelled) setMatrix(rows);
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  const bias = analysis?.bias;
  const word = biasWord(bias);
  const direction = tone(bias);
  // The signal engine reports -1 to 1, so 0 sits at 50 on the 100 scale.
  const score = analysis ? Math.round((analysis.score + 1) * 50) : 50;
  const price = analysis?.price ?? (candles.length ? candles[candles.length - 1].close : null);

  const sources = useMemo(() => {
    if (!analysis) return [];
    return [...analysis.signals]
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 4)
      .map((signal) => ({
        name: signal.name,
        weight: Math.round(signal.weight * 100),
        value: signal.value,
        points: signal.contribution,
      }));
  }, [analysis]);

  const levels = useMemo<LevelRow[]>(() => {
    const data = analysis?.levels;
    const current = analysis?.price ?? (candles.length ? candles[candles.length - 1].close : null);
    const rows: LevelRow[] = [];
    const candidates = data
      ? [data.resistance, data.r1, data.r2, data.support, data.s1, data.s2, data.pivot].filter(
          (value): value is number => typeof value === "number",
        )
      : [];

    if (candidates.length > 0 && current !== null) {
      const seen = new Set<string>();
      const unique = candidates.filter((value) => {
        const key = value.toFixed(digits);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      // R1 and S1 are the levels closest to the live price.
      unique
        .filter((value) => value > current)
        .sort((a, b) => a - b)
        .forEach((price, index) =>
          rows.push({
            label: `RESISTANCE ${index + 1}`,
            note: index === 0 ? "Near-term target" : "Calc. resistance",
            price,
          }),
        );
      unique
        .filter((value) => value <= current)
        .sort((a, b) => b - a)
        .forEach((price, index) =>
          rows.push({
            label: `SUPPORT ${index + 1}`,
            note: index === 0 ? "Near-term target" : "Calc. support",
            price,
          }),
        );
    }

    if (rows.length === 0 && candles.length > 10) {
      const recent = candles.slice(-60);
      const high = Math.max(...recent.map((candle) => candle.high));
      const low = Math.min(...recent.map((candle) => candle.low));
      rows.push({ label: "RESISTANCE 1", note: "60-candle high", price: high });
      rows.push({ label: "SUPPORT 1", note: "60-candle low", price: low });
    }
    return rows.sort((a, b) => b.price - a.price);
  }, [analysis, candles, digits]);

  const loaded = matrix?.filter((row) => row.trend !== null).length ?? 0;
  const symbolLabel = symbol.length === 6 ? `${symbol.slice(0, 3)}/${symbol.slice(3)}` : symbol;
  // The live price sits between the resistance rows and the support rows.
  const liveIndex = price !== null ? levels.findIndex((level) => level.price <= price) : -1;
  const liveRow = price !== null && (
    <div className="ms-level live">
      <span className="ms-level-name">Live price</span>
      <span className="liq-side">Current market price</span>
      <span className="ms-level-price">
        <b>{price.toFixed(digits)}</b>
        <em>Reference</em>
      </span>
    </div>
  );

  return (
    <section className="ms-section">
      <button
        type="button"
        className="liq-toggle"
        onClick={toggle}
        aria-expanded={open}
        title={open ? "Hide this section" : "Show this section"}
      >
        <span className="liq-toggle-title">Master Scorecard &amp; Key Levels</span>
        <span className="liq-toggle-icon">
          <ChevronDown size={16} />
        </span>
      </button>

      {open && (
        <div className="card ms-card">
          <div className="ms-head">
            <div>
              <div className="liq-eyebrow">Edge Terminal · Market context</div>
              <div className="liq-title">Master Scorecard &amp; Key Levels</div>
              <p className="vp-meta">Multi-timeframe technical alignment and calculated price zones</p>
            </div>
            <div className="bd-actions">
              <span className="ms-chip">
                <span className="ms-dot" /> Market data
              </span>
              <button className="btn sm ghost" onClick={() => setGuide((value) => !value)}>
                <CircleHelp size={13} /> Scorecard guide
              </button>
              <button className="btn sm ghost" onClick={onRefresh} disabled={refreshing}>
                <RefreshCw size={13} /> {refreshing ? "Loading…" : "Refresh"}
              </button>
            </div>
          </div>

          {guide && (
            <div className="liq-panel ms-guide">
              <h4>How to read the scorecard</h4>
              <p className="liq-text" style={{ marginBottom: 6 }}>
                <b>Unified score:</b> the signal engine adds the weight of each source. 50 is neutral, above 65 leans
                bullish, below 35 leans bearish.
              </p>
              <p className="liq-text" style={{ marginBottom: 6 }}>
                <b>Key levels:</b> calculated from swing points and pivots of the loaded candles. They are estimates,
                not guaranteed targets.
              </p>
              <p className="liq-text">
                <b>Alignment matrix:</b> EMA 20 against EMA 50 and RSI 14 on each timeframe.
              </p>
            </div>
          )}

          <div className="ms-grid">
            <div className="liq-panel ms-col">
              <div className="ms-panel-head">
                <span className="tiny">Master bias</span>
                <CircleHelp size={13} className="ms-muted-icon" />
              </div>
              <div className={`ms-bias ${direction}`}>{word}</div>
              <div className="ms-scale">
                <i className={direction} style={{ width: `${Math.min(100, Math.max(2, score))}%` }} />
              </div>
              <div className="ms-row">
                <span className="liq-side">
                  Unified score · {sources.length}/{analysis?.signals.length ?? 0} sources
                </span>
                <b>{score}/100</b>
              </div>

              <div className="ms-sub">Source contribution</div>
              {sources.length === 0 && <p className="liq-text">No signals yet. Load candles to score the market.</p>}
              {sources.map((source) => (
                <div className="ms-source" key={source.name}>
                  <div>
                    <b>{source.name}</b>
                    <em>{source.weight}% weight</em>
                  </div>
                  <span className={`ms-points ${source.points >= 0 ? "bull" : "bear"}`}>
                    {source.points >= 0 ? "+" : ""}
                    {(source.points * 100).toFixed(1)}
                  </span>
                </div>
              ))}

              <p className="liq-text ms-note">
                Confidence {analysis?.confidence ?? 0}%. It shows the share of active source weight, not the chance of
                a correct call.
              </p>
            </div>

            <div className="liq-panel ms-col">
              <div className="ms-panel-head">
                <span className="tiny">Technical summary</span>
                <CircleHelp size={13} className="ms-muted-icon" />
              </div>
              <div className="ms-ring-row">
                <svg className="ms-ring" viewBox="0 0 120 120" role="img" aria-label={`Score ${score} of 100`}>
                  <circle cx="60" cy="60" r="50" className="ms-ring-track" />
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    className={`ms-ring-value ${direction}`}
                    strokeDasharray={`${(Math.min(100, Math.max(0, score)) / 100) * 314} 314`}
                  />
                  <text x="60" y="62" className="ms-ring-text">
                    {score}
                  </text>
                  <text x="60" y="78" className="ms-ring-label">
                    SCORE
                  </text>
                </svg>
                <div className="ms-summary">
                  <div className="ms-row">
                    <span className="liq-side">Trend direction</span>
                    <b className={direction}>{analysis?.trend.label ?? "—"}</b>
                  </div>
                  <div className="ms-row">
                    <span className="liq-side">RSI (14)</span>
                    <b>{analysis?.momentum.rsi?.toFixed(1) ?? "—"}</b>
                  </div>
                  <div className="ms-row">
                    <span className="liq-side">ATR ({timeframe})</span>
                    <b>{analysis?.volatility.atr?.toFixed(digits) ?? "—"}</b>
                  </div>
                  <div className="ms-row">
                    <span className="liq-side">Timeframes loaded</span>
                    <b>
                      {loaded}/{FRAMES.length}
                    </b>
                  </div>
                </div>
              </div>

              <div className="ms-sub">Timeframe alignment</div>
              {!matrix && <p className="liq-text">Loading alignment…</p>}
              {matrix?.map((row) => (
                <div className="ms-align" key={row.label}>
                  <span>{row.label}</span>
                  <b className={row.trend === "up" ? "bull" : row.trend === "down" ? "bear" : "flat"}>
                    {row.trend === "up" ? "Bullish" : row.trend === "down" ? "Bearish" : row.trend === "flat" ? "Neutral" : "—"}
                  </b>
                  <span className="liq-side">RSI {row.rsi !== null ? row.rsi.toFixed(1) : "—"}</span>
                  <span className={row.change !== null && row.change >= 0 ? "ms-up" : "ms-down"}>
                    {row.change !== null ? `${row.change >= 0 ? "+" : ""}${row.change.toFixed(2)}%` : "—"}
                  </span>
                </div>
              ))}
            </div>

            <div className="liq-panel ms-col ms-levels">
              <div className="ms-panel-head">
                <span className="tiny">Key levels &amp; targets</span>
                <span className="ms-chip">Swing · 60 candles</span>
              </div>
              {levels.length === 0 && <p className="liq-text">No levels yet.</p>}
              {levels.map((level, index) => {
                const above = price !== null && level.price > price;
                const distance = price !== null ? ((level.price - price) / price) * 100 : null;
                return (
                  <Fragment key={`${level.label}-${level.price}`}>
                    {index === liveIndex && liveRow}
                    <div className={`ms-level ${above ? "res" : "sup"}`}>
                      <span className="ms-level-name">
                        {above ? "↗" : "↘"} {level.label}
                      </span>
                      <span className="liq-side">{level.note}</span>
                      <span className="ms-level-price">
                        <b>{level.price.toFixed(digits)}</b>
                        <em>{distance !== null ? `${distance >= 0 ? "+" : ""}${distance.toFixed(2)}%` : "—"}</em>
                      </span>
                    </div>
                  </Fragment>
                );
              })}
              {liveIndex === -1 && liveRow}
            </div>
          </div>

          <FedPolicy />

          <p className="liq-note">
            {symbolLabel} · {timeframe} · Prices and readings come from the connected provider. Key levels are
            calculated estimates, not targets or financial advice. The alignment matrix uses EMA 20, EMA 50 and RSI 14
            on each timeframe.
          </p>
        </div>
      )}
    </section>
  );
}
