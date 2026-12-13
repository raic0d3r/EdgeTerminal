"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, CircleHelp, RefreshCw, TrendingDown, TrendingUp } from "lucide-react";
import type { CotSnapshot } from "@/lib/cot";

const OPEN_KEY = "et.cot.open";

function fmt(value: number): string {
  return value.toLocaleString("en-US");
}

function share(long: number, short: number): { long: number; short: number } {
  const total = long + short;
  if (total <= 0) return { long: 50, short: 50 };
  return { long: Math.round((long / total) * 100), short: 100 - Math.round((long / total) * 100) };
}

/**
 * COT institutional sentiment: the weekly CFTC gold report, with the managed
 * money, commercial and small-account groups, plus a 16-week net history.
 */
export function CotSentiment({ symbol }: { symbol: string }) {
  const [open, setOpen] = useState(true);
  const [guide, setGuide] = useState(false);
  const [data, setData] = useState<CotSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(OPEN_KEY) === "closed") setOpen(false);
    } catch {
      /* storage can be off; the section then opens by default */
    }
  }, []);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/cot", { cache: "no-store" });
      const payload = (await res.json()) as CotSnapshot & { error?: string };
      if (!res.ok) {
        setError(payload.error ?? "Could not load the COT report.");
        setData(null);
      } else {
        setData(payload);
        setError(payload.error ?? null);
      }
    } catch {
      setError("Network error. The COT report did not load.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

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

  const smart = data?.smart;
  const smartShare = smart ? share(smart.long, smart.short) : { long: 50, short: 50 };
  const retail = data?.small ? share(data.small.long, data.small.short) : { long: 50, short: 50 };
  const reportSymbol = symbol.length === 6 ? `${symbol.slice(0, 3)}/${symbol.slice(3)}` : symbol;

  const chart = useMemo(() => {
    const rows = data?.history ?? [];
    if (rows.length < 2) return null;
    const values = rows.map((row) => row.net);
    const high = Math.max(...values, 0);
    const low = Math.min(...values, 0);
    const span = high - low || 1;
    const width = 640;
    const height = 150;
    const pad = 14;
    const x = (index: number) => pad + (index / (rows.length - 1)) * (width - pad * 2);
    const y = (value: number) => pad + ((high - value) / span) * (height - pad * 2);
    return {
      width,
      height,
      points: rows.map((row, index) => `${x(index).toFixed(1)},${y(row.net).toFixed(1)}`).join(" "),
      zero: y(0),
      first: rows[0].date,
      middle: rows[Math.floor(rows.length / 2)].date,
      last: rows[rows.length - 1].date,
      low,
      high,
    };
  }, [data]);

  return (
    <section className="cot-section">
      <button
        type="button"
        className="liq-toggle"
        onClick={toggle}
        aria-expanded={open}
        title={open ? "Hide this section" : "Show this section"}
      >
        <span className="liq-toggle-title">
          COT Institutional Sentiment <span className="vp-mark">COT</span>
        </span>
        <span className="liq-toggle-icon">
          <ChevronDown size={16} />
        </span>
      </button>

      {open && (
        <div className="card cot-card">
          <div className="cot-head">
            <button type="button" className="cot-guide-btn" onClick={() => setGuide((value) => !value)}>
              <CircleHelp size={13} /> COT Sentiment guide {guide ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
            <button className="btn sm ghost" onClick={() => void load()} disabled={busy}>
              <RefreshCw size={13} /> {busy ? "Loading…" : "Refresh"}
            </button>
          </div>

          {guide && (
            <p className="cot-guide">
              The Commitments of Traders (COT) report shows how major trader groups are positioned in futures markets.
              Use the institutional report to review speculative and commercial positioning, then compare it with
              retail sentiment for {reportSymbol}. Large differences can highlight a positioning divergence, but
              neither group is always right and sentiment alone does not predict price direction. COT data is
              reported weekly, while retail sentiment may update more frequently.
            </p>
          )}

          {error && <p className="liq-text">{error}</p>}

          <div className="cot-label">Retail Market Sentiment · {reportSymbol}</div>
          <div className="liq-panel cot-retail">
            <div className="cot-retail-head">
              <div className="cot-asset">
                <b>{reportSymbol}</b>
                <span className="tiny">Gold</span>
              </div>
              <span className="badge neutral">
                {retail.long > retail.short ? "Long bias" : retail.short > retail.long ? "Short bias" : "— Neutral"}
              </span>
            </div>
            <div className="cot-legend-row">
              <span>Long {retail.long}%</span>
              <span>Short {retail.short}%</span>
            </div>
            <div className="cot-bar">
              <i className="buy" style={{ width: `${retail.long}%` }} />
              <i className="sell" style={{ width: `${retail.short}%` }} />
            </div>
            <p className="liq-text">
              Proxy: CFTC non-reportable (small account) positions. No retail broker feed is connected.
            </p>
          </div>

          <div className="cot-label">Institutional COT Report · GOLD</div>
          <div className="liq-panel cot-report">
            <div className="cot-report-head">
              <div className="cot-asset">
                <span className={`cot-icon ${data?.bullish ? "bull" : "bear"}`}>
                  {data?.bullish ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                </span>
                <b>{data?.contract ?? "GOLD"}</b>
                <span className={`badge ${data?.bullish ? "buy" : "sell"}`}>
                  {data ? (data.bullish ? "BULLISH" : "BEARISH") : "—"}
                </span>
                <span className="tiny">Report Date {data?.reportDate || "—"}</span>
              </div>
              <div className="cot-report-net">
                <b className={!data ? "" : data.smart.net >= 0 ? "bull" : "bear"}>
                  {data ? `${data.smart.net >= 0 ? "+" : ""}${fmt(data.smart.net)}` : "—"}
                </b>
                <span className="tiny">Net contracts</span>
                <span className="tiny">
                  WoW change{" "}
                  {data
                    ? `${data.wowChange >= 0 ? "+" : ""}${fmt(data.wowChange)}${
                        data.wowPct === null ? "" : ` (${data.wowPct >= 0 ? "+" : ""}${data.wowPct.toFixed(0)}%)`
                      }`
                    : "—"}
                </span>
              </div>
            </div>

            <div className="cot-legend-row">
              <span>● Smart Money Long: {smartShare.long}% ({smart ? fmt(smart.long) : "—"})</span>
              <span>● Short: {smartShare.short}% ({smart ? fmt(smart.short) : "—"})</span>
            </div>
            <div className="cot-bar big">
              <i className="buy" style={{ width: `${smartShare.long}%` }} />
              <i className="sell" style={{ width: `${smartShare.short}%` }} />
            </div>

            <div className="cot-groups">
              <div className="cot-group">
                <div className="cot-group-head">
                  <b>SMART MONEY</b>
                  <span className="tiny">Speculators</span>
                </div>
                <b className={!data ? "" : data.smart.net >= 0 ? "bull" : "bear"}>
                  {data ? `${data.smart.net >= 0 ? "+" : ""}${fmt(data.smart.net)}` : "—"}
                </b>
                <div className="cot-group-row">
                  <span className="bull">L {data ? fmt(data.smart.long) : "—"}</span>
                  <span className="bear">S {data ? fmt(data.smart.short) : "—"}</span>
                </div>
              </div>
              <div className="cot-group">
                <div className="cot-group-head">
                  <b>COMMERCIALS</b>
                  <span className="tiny">Hedgers</span>
                </div>
                <b className={!data ? "" : data.commercial.net >= 0 ? "bull" : "bear"}>
                  {data ? `${data.commercial.net >= 0 ? "+" : ""}${fmt(data.commercial.net)}` : "—"}
                </b>
                <div className="cot-group-row">
                  <span className="bull">L {data ? fmt(data.commercial.long) : "—"}</span>
                  <span className="bear">S {data ? fmt(data.commercial.short) : "—"}</span>
                </div>
              </div>
              <div className="cot-group">
                <div className="cot-group-head">
                  <b>SMALL SPECULATORS</b>
                  <span className="tiny">Retail</span>
                </div>
                <b className={!data ? "" : data.small.net >= 0 ? "bull" : "bear"}>
                  {data ? `${data.small.net >= 0 ? "+" : ""}${fmt(data.small.net)}` : "—"}
                </b>
                <div className="cot-group-row">
                  <span className="bull">L {data ? fmt(data.small.long) : "—"}</span>
                  <span className="bear">S {data ? fmt(data.small.short) : "—"}</span>
                </div>
              </div>
            </div>

            <div className="cot-chart-head">
              <span className="tiny">CFTC Historical Net Smart Money (Last 16 Weeks)</span>
              <span className="tiny">● Net smart money</span>
            </div>
            {chart ? (
              <svg className="cot-chart" viewBox={`0 0 ${chart.width} ${chart.height}`} role="img" aria-label="Net smart money, 16 weeks">
                <line x1={14} x2={chart.width - 14} y1={chart.zero} y2={chart.zero} stroke="rgba(148,163,184,0.35)" strokeDasharray="4 4" />
                <polyline points={chart.points} fill="none" stroke="#2dd4bf" strokeWidth="1.8" />
                {chart.points.split(" ").map((point) => {
                  const [x, y] = point.split(",");
                  return <circle key={point} cx={x} cy={y} r="2.2" fill="#2dd4bf" />;
                })}
                <text x={14} y={chart.height - 2} className="cot-axis">{chart.first}</text>
                <text x={chart.width / 2} y={chart.height - 2} className="cot-axis" textAnchor="middle">{chart.middle}</text>
                <text x={chart.width - 14} y={chart.height - 2} className="cot-axis" textAnchor="end">{chart.last}</text>
              </svg>
            ) : (
              <p className="liq-text">History is not available.</p>
            )}

            <p className="liq-text cot-foot">
              Source: CFTC Commitments of Traders, futures only, {data?.exchange ?? "COMEX"} {data?.unit ?? "contracts"}.
              Reported each Tuesday and released on Friday. Positioning data is not a forecast or trading advice.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
