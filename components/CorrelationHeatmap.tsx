"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, RefreshCw, TriangleAlert } from "lucide-react";
import type { CorrelationSnapshot } from "@/lib/correlation";

const OPEN_KEY = "et.corr.open";
const WINDOWS = [60, 90, 180];

const TV_SYMBOL: Record<string, string> = {
  XAU: "OANDA%3AXAUUSD",
  XAG: "OANDA%3AXAGUSD",
  DXY: "TVC%3ADXY",
  US10Y: "TVC%3AUS10Y",
  SPY: "SP%3ASPX",
};

function strength(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 0.7) return "Strong";
  if (abs >= 0.4) return "Moderate";
  if (abs >= 0.2) return "Weak";
  return "Very weak";
}

function cellColor(value: number): string {
  const alpha = 0.10 + Math.min(0.55, Math.abs(value) * 0.65);
  return value >= 0 ? `rgba(59, 130, 246, ${alpha})` : `rgba(239, 68, 68, ${alpha})`;
}

/** The correlation matrix and the read-out for the selected pair. */
export function CorrelationHeatmap() {
  const [open, setOpen] = useState(true);
  const [windowDays, setWindowDays] = useState(90);
  const [data, setData] = useState<CorrelationSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [pair, setPair] = useState<[number, number]>([0, 2]);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(OPEN_KEY) === "closed") setOpen(false);
    } catch {
      /* storage can be off; the section then opens by default */
    }
  }, []);

  const load = useCallback(
    async (days: number) => {
      setBusy(true);
      try {
        const res = await fetch(`/api/correlation?window=${days}`, { cache: "no-store" });
        const payload = (await res.json()) as CorrelationSnapshot & { error?: string };
        if (!res.ok) {
          setError(payload.error ?? "Could not load the matrix.");
          setData(null);
        } else {
          setData(payload);
          setError(payload.error ?? null);
        }
      } catch {
        setError("Network error. The matrix did not load.");
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  useEffect(() => {
    void load(windowDays);
  }, [load, windowDays]);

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

  const assets = data?.assets ?? [];
  const matrix = data?.matrix ?? [];

  // Keep the selected pair inside the matrix when the asset list changes.
  useEffect(() => {
    if (!assets.length) return;
    if (pair[0] >= assets.length || pair[1] >= assets.length) {
      setPair([0, assets.findIndex((asset) => asset.id === "DXY")]);
    }
  }, [assets, pair]);

  const safePair = useMemo<[number, number]>(() => {
    const size = Math.max(1, assets.length);
    const row = Math.min(pair[0], size - 1);
    const col = Math.min(pair[1] >= 0 ? pair[1] : size - 1, size - 1);
    return row === col ? [row, col === 0 ? Math.min(1, size - 1) : 0] : [row, col];
  }, [assets.length, pair]);

  const selected = matrix[safePair[0]]?.[safePair[1]] ?? 0;
  const left = assets[safePair[0]];
  const right = assets[safePair[1]];
  const updated = data ? new Date(data.fetchedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—";
  const tv = left ? `https://www.tradingview.com/chart/?symbol=${TV_SYMBOL[left.id] ?? "OANDA%3AXAUUSD"}` : "https://www.tradingview.com/";

  return (
    <section className="corr-section">
      <button
        type="button"
        className="liq-toggle"
        onClick={toggle}
        aria-expanded={open}
        title={open ? "Hide this section" : "Show this section"}
      >
        <span className="liq-toggle-title">
          Intermarket Correlation Heatmap <span className="vp-mark">COR</span>
        </span>
        <span className="liq-toggle-icon">
          <ChevronDown size={16} />
        </span>
      </button>

      {open && (
        <div className="card corr-card">
          <div className="corr-head">
            <div>
              <div className="liq-eyebrow">◈ Macro relationships</div>
              <div className="corr-title">Intermarket Correlation Heatmap</div>
              <p className="vp-meta">Calculated from aligned historical daily returns.</p>
            </div>
            <div className="corr-controls">
              <label className="corr-window">
                Window
                <select
                  className="select sm"
                  value={windowDays}
                  onChange={(event) => setWindowDays(Number(event.target.value))}
                  aria-label="Correlation window"
                >
                  {WINDOWS.map((days) => (
                    <option key={days} value={days}>
                      {days}D
                    </option>
                  ))}
                </select>
              </label>
              <button className="btn sm ghost" onClick={() => void load(windowDays)} disabled={busy}>
                <RefreshCw size={13} /> {busy ? "Loading…" : "Refresh"}
              </button>
              <span className="badge live">Historical data</span>
            </div>
          </div>

          <p className="corr-note">
            <TriangleAlert size={12} /> This matrix uses Pearson correlation of daily percentage changes. Gold and silver
            come from the terminal price feed. DXY, US10Y and SPY come from the Federal Reserve (FRED) daily series.
            Sources are aligned by date.
          </p>

          {data?.demo && (
            <p className="corr-note demo">
              <TriangleAlert size={12} /> Gold and silver use demo candles. Their correlation with the real FRED series
              means nothing until the cTrader keys are set.
            </p>
          )}

          {error && <p className="liq-text">{error}</p>}

          <div className="corr-body">
            <div className="corr-matrix-wrap">
              <div
                className="corr-matrix"
                style={{ gridTemplateColumns: `72px repeat(${Math.max(1, assets.length)}, minmax(0, 1fr))` }}
              >
                <span className="corr-axis" />
                {assets.map((asset) => (
                  <span className="corr-axis head" key={`h-${asset.id}`}>
                    {asset.label}
                  </span>
                ))}
                {assets.map((asset, row) => (
                  <Fragment key={asset.id}>
                    <span className="corr-axis head">{asset.label}</span>
                    {assets.map((other, col) => {
                      const value = matrix[row]?.[col] ?? 0;
                      const isDiagonal = row === col;
                      const isSelected =
                        (row === safePair[0] && col === safePair[1]) || (row === safePair[1] && col === safePair[0]);
                      return (
                        <button
                          key={`${asset.id}-${other.id}`}
                          type="button"
                          className={`corr-cell${isDiagonal ? " diag" : ""}${isSelected ? " sel" : ""}`}
                          style={isDiagonal ? undefined : { background: cellColor(value) }}
                          onClick={() => !isDiagonal && setPair([row, col])}
                          title={`${asset.label} vs ${other.label}: ${value.toFixed(2)}`}
                          disabled={isDiagonal}
                        >
                          {value.toFixed(2)}
                        </button>
                      );
                    })}
                  </Fragment>
                ))}
              </div>

              <div className="corr-legend">
                <span>-1.0 Negative</span>
                <span className="corr-scale" />
                <span>Positive +1.0</span>
              </div>
              <p className="liq-text">
                {data
                  ? `Pearson correlation of aligned daily percentage changes · ${windowDays}D window · ${data.observations} observations (${data.from} to ${data.to}).`
                  : "Waiting for the daily series."}
              </p>
            </div>

            <aside className="corr-panel">
              <div className="corr-panel-head">
                <span className="tiny">Selected pair</span>
                <span className="badge live">Calculated</span>
              </div>
              <div className="corr-pair">
                <div>
                  <b>{left?.label ?? "—"}</b>
                  <span className="tiny">{left?.detail ?? ""}</span>
                </div>
                <span className="corr-arrow">↔</span>
                <div style={{ textAlign: "right" }}>
                  <b>{right?.label ?? "—"}</b>
                  <span className="tiny">{right?.detail ?? ""}</span>
                </div>
              </div>

              <div className="corr-coef">
                <span className="tiny">Correlation coefficient</span>
                <b className={selected >= 0 ? "bull" : "bear"}>
                  {selected > 0 ? "+" : ""}
                  {selected.toFixed(2)}
                </b>
                <span className={`corr-strength ${Math.abs(selected) >= 0.4 ? "strong" : ""}`}>
                  {strength(selected)} {selected >= 0 ? "positive" : "negative"} relationship
                </span>
              </div>

              <div className="corr-read">
                <b>How to read this</b>
                <p className="liq-text">
                  {data
                    ? `Over ${data.observations} aligned daily return observations, ${left?.label ?? "the first asset"} and ${
                        right?.label ?? "the second asset"
                      } showed a ${strength(selected).toLowerCase()} ${
                        selected >= 0 ? "positive" : "negative"
                      } relationship. Correlation describes historical co-movement. It does not establish cause and does not predict the next move.`
                    : "Correlation describes historical co-movement. It does not predict the next move."}
                </p>
                <p className="liq-text">Correlation is not a trading signal. It can change across market regimes.</p>
              </div>

              <a className="corr-link" href={tv} target="_blank" rel="noreferrer">
                View pair on TradingView ↗
              </a>

              <p className="liq-text corr-updated">Last retrieved {updated}. Data from FRED and the terminal feed.</p>
            </aside>
          </div>

          <p className="corr-foot">
            Market data via FRED and the terminal price feed. Correlation of daily percentage changes is a historical
            measure, not a forecast.
          </p>
        </div>
      )}
    </section>
  );
}
