"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import type { MacroSnapshot } from "@/lib/macro";

const FOMC_CALENDAR = "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm";
const FEDWATCH = "https://www.cmegroup.com/markets/interest-rates/cme-fedwatch-tool.html";

function pp(value: number | null): string {
  if (value === null) return "—";
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)} pp`;
}

/**
 * Fed policy block: policy rate, inflation and jobs evidence, and a transparent
 * pressure score. It never guesses a rate decision or a market probability.
 */
export function FedPolicy() {
  const [data, setData] = useState<MacroSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/macro", { cache: "no-store" });
      const payload = (await res.json()) as MacroSnapshot & { error?: string };
      if (!res.ok) {
        setError(payload.error ?? "Could not load the macro data.");
        setData(null);
      } else {
        setData(payload);
        setError(payload.error ?? null);
      }
    } catch {
      setError("Network error. The macro data did not load.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const pressure = data?.pressure ?? null;
  const pressureWidth = pressure ? Math.min(100, Math.max(0, (pressure.score + 100) / 2)) : 0;
  const updated = data
    ? new Date(data.fetchedAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })
    : "—";

  const evidence = [
    {
      label: "CPI inflation · YoY",
      value: data?.cpi?.yoy !== null && data?.cpi?.yoy !== undefined ? `${data.cpi.yoy.toFixed(2)}%` : "—",
      note: data?.cpi ? `${data.cpi.date} · index ${data.cpi.value.toFixed(2)}` : "No data",
    },
    {
      label: "PCE inflation · YoY",
      value: data?.pce?.yoy !== null && data?.pce?.yoy !== undefined ? `${data.pce.yoy.toFixed(2)}%` : "—",
      note: data?.pce ? `${data.pce.date} · index ${data.pce.value.toFixed(2)}` : "No data",
    },
    {
      label: "Unemployment",
      value: data?.unemployment ? `${data.unemployment.value.toFixed(2)}%` : "—",
      note: data?.unemployment
        ? `${data.unemployment.date} · 3-month change ${pp(data.unemployment.change3m)}`
        : "No data",
    },
    {
      label: "2-year Treasury yield",
      value: data?.yield2 ? `${data.yield2.value.toFixed(2)}%` : "—",
      note: data?.yield2 ? `${data.yield2.date} · 5-day change ${pp(data.yield2.change5d)}` : "No data",
    },
    {
      label: "10-year Treasury yield",
      value: data?.yield10 ? `${data.yield10.value.toFixed(2)}%` : "—",
      note: data?.yield10 ? `${data.yield10.date} · 5-day change ${pp(data.yield10.change5d)}` : "No data",
    },
  ];

  return (
    <div className="fed-block">
      <div className="fed-head">
        <div>
          <div className="liq-eyebrow">Edge Terminal · Macro intelligence</div>
          <div className="fed-title">FED Monetary Policy Intelligence</div>
          <p className="vp-meta">Rate expectations, inflation, employment and Treasury-yield context</p>
        </div>
        <button className="btn sm ghost" onClick={() => void load()} disabled={busy}>
          <RefreshCw size={13} /> {busy ? "Loading…" : "Refresh"}
        </button>
      </div>

      {error && (
        <p className="liq-text" style={{ marginTop: 8 }}>
          {error}
        </p>
      )}

      <div className="fed-top">
        <div className="liq-panel fed-card">
          <span className="tiny">Economic policy pressure</span>
          <b className={`fed-pressure ${pressure ? (pressure.score >= 25 ? "bear" : pressure.score <= -25 ? "bull" : "flat") : "flat"}`}>
            {pressure ? pressure.label : busy ? "Loading…" : "No data"}
          </b>
          <div className="fed-score-row">
            <span className="liq-side">Directional context score</span>
            <b>{pressure ? `${pressure.score > 0 ? "+" : ""}${pressure.score}/100` : "—"}</b>
          </div>
          <div className="fed-scale">
            <i style={{ width: `${pressureWidth}%` }} />
            <span className="fed-scale-mid" />
          </div>
          <p className="liq-text">
            {pressure
              ? `${pressure.available}/${pressure.total} indicators available. This is a transparent heuristic, not a rate-hike probability.`
              : "Waiting for the macro feed."}
          </p>
        </div>

        <div className="liq-panel fed-card">
          <span className="tiny">Current policy rate</span>
          <b className="fed-big">{data?.fedFunds ? `${data.fedFunds.value.toFixed(2)}%` : "—"}</b>
          <p className="liq-text">
            {data?.fedFunds
              ? `Effective Federal Funds Rate · ${data.fedFunds.date}`
              : "No rate data from the feed."}
          </p>
        </div>

        <div className="liq-panel fed-card">
          <span className="tiny">Next FOMC meeting</span>
          <b className="fed-big">Check official calendar</b>
          <p className="liq-text">
            Meeting dates are not predicted here.{" "}
            <a href={FOMC_CALENDAR} target="_blank" rel="noreferrer" className="fed-link">
              Federal Reserve calendar
            </a>
          </p>
        </div>
      </div>

      <div className="fed-sub">Economic evidence</div>
      <div className="fed-evidence">
        {evidence.map((item) => (
          <div className="fed-card" key={item.label}>
            <span className="tiny">{item.label}</span>
            <b className="fed-value">{item.value}</b>
            <p className="liq-text">{item.note}</p>
          </div>
        ))}
      </div>

      <div className="liq-panel fed-watch">
        <div>
          <span className="tiny">Market-implied FOMC probabilities</span>
          <b className="fed-watch-title">CME FedWatch</b>
          <p className="liq-text">
            Live meeting probabilities need CME FedWatch data access. No probability is estimated or fabricated here.
          </p>
        </div>
        <a href={FEDWATCH} target="_blank" rel="noreferrer" className="fed-link">
          Open FedWatch ↗
        </a>
      </div>

      <div className="fed-foot">
        <span>Updated {updated} · FRED data, cached for one hour</span>
        <span>
          Economic indicators describe policy pressure, not a forecast. Only an official FOMC statement confirms a rate
          decision.
        </span>
      </div>
    </div>
  );
}
