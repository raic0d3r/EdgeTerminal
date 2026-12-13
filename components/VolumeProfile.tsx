"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, RefreshCw } from "lucide-react";
import type { Candle, Timeframe } from "@/lib/types";

const OPEN_KEY = "et.vp.open";

type Session = "ALL" | "RTH" | "ETH" | "ASIA" | "LDN" | "NY";
type Tab = "profile" | "footprint";

type Rule = { zone: string; from: number; to: number; invert?: boolean };

/** Session windows in the clock of the market that owns the session. */
const SESSION_RULES: Record<Session, Rule | null> = {
  ALL: null,
  RTH: { zone: "America/New_York", from: 9 * 60 + 30, to: 16 * 60 },
  ETH: { zone: "America/New_York", from: 9 * 60 + 30, to: 16 * 60, invert: true },
  ASIA: { zone: "Asia/Tokyo", from: 0, to: 9 * 60 },
  LDN: { zone: "Europe/London", from: 8 * 60, to: 17 * 60 },
  NY: { zone: "America/New_York", from: 8 * 60, to: 17 * 60 },
};

const ZONES = [
  { id: "Europe/Berlin", label: "Germany · Berlin" },
  { id: "UTC", label: "UTC" },
  { id: "Europe/London", label: "UK · London" },
  { id: "America/New_York", label: "US · New York" },
  { id: "Asia/Tokyo", label: "Japan · Tokyo" },
];

const LOOKBACKS = [50, 100, 200, 500];
const ROW_CHOICES = [24, 36, 60];

const zoneFormats = new Map<string, Intl.DateTimeFormat>();

function minutesInZone(timeMs: number, zone: string): number {
  let format = zoneFormats.get(zone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    zoneFormats.set(zone, format);
  }
  const parts = format.formatToParts(new Date(timeMs));
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? "0");
  return (hour % 24) * 60 + minute;
}

type Bin = {
  price: number;
  volume: number;
  buy: number;
  sell: number;
};

type Profile = {
  bins: Bin[];
  total: number;
  max: number;
  poc: number;
  vah: number;
  val: number;
  last: number;
};

/**
 * Spread each candle's volume over the price range it covers, then find the
 * point of control and the value area. The buy and sell split comes from where
 * the candle closed inside its range.
 */
function buildProfile(candles: Candle[], rows: number): Profile | null {
  if (candles.length < 5) return null;

  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  for (const candle of candles) {
    if (candle.low < lo) lo = candle.low;
    if (candle.high > hi) hi = candle.high;
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return null;

  const step = (hi - lo) / rows;
  const bins: Bin[] = Array.from({ length: rows }, (_, row) => ({
    price: lo + (rows - row - 0.5) * step,
    volume: 0,
    buy: 0,
    sell: 0,
  }));

  for (const candle of candles) {
    const lowBin = Math.max(0, Math.min(rows - 1, Math.floor((candle.low - lo) / step)));
    const highBin = Math.max(0, Math.min(rows - 1, Math.floor((candle.high - lo) / step)));
    const spans = highBin - lowBin + 1;
    const share = Math.max(candle.volume, 1) / spans;
    const range = candle.high - candle.low;
    const closePos = range > 0 ? (candle.close - candle.low) / range : 0.5;
    const buyShare = Math.min(0.85, Math.max(0.15, closePos));
    for (let row = lowBin; row <= highBin; row += 1) {
      // Row 0 is the top of the price range.
      const bin = bins[rows - 1 - row];
      bin.volume += share;
      bin.buy += share * buyShare;
      bin.sell += share * (1 - buyShare);
    }
  }

  const total = bins.reduce((sum, bin) => sum + bin.volume, 0);
  const max = Math.max(...bins.map((bin) => bin.volume), 1);
  const poc = bins.reduce((best, bin, index) => (bin.volume > bins[best].volume ? index : best), 0);

  // Grow the value area from the point of control until it holds 70%.
  let above = poc - 1;
  let below = poc + 1;
  let covered = bins[poc].volume;
  const target = total * 0.7;
  while (covered < target && (above >= 0 || below < rows)) {
    const upVolume = above >= 0 ? bins[above].volume : -1;
    const downVolume = below < rows ? bins[below].volume : -1;
    if (upVolume >= downVolume) {
      covered += Math.max(upVolume, 0);
      above -= 1;
    } else {
      covered += Math.max(downVolume, 0);
      below += 1;
    }
  }

  const vahIndex = Math.min(rows - 1, Math.max(0, above + 1));
  const valIndex = Math.min(rows - 1, Math.max(0, below - 1));

  return {
    bins,
    total,
    max,
    poc,
    vah: bins[vahIndex].price,
    val: bins[valIndex].price,
    last: candles[candles.length - 1].close,
  };
}

function volumeLabel(value: number): string {
  return Math.round(value).toLocaleString("en-GB");
}

/**
 * The volume profile and footprint module. It shows where volume built up by
 * price, the point of control, the value area and an estimated buy/sell split.
 */
export function VolumeProfile({
  candles,
  digits,
  symbol,
  timeframe,
  source,
  refreshing,
  onRefresh,
}: {
  candles: Candle[];
  digits: number;
  symbol: string;
  timeframe: Timeframe;
  source: "ctrader" | "demo";
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const [open, setOpen] = useState(true);
  const [session, setSession] = useState<Session>("ALL");
  const [zone, setZone] = useState("Europe/Berlin");
  const [tab, setTab] = useState<Tab>("profile");
  const [lookback, setLookback] = useState(100);
  const [rows, setRows] = useState(36);
  const [method, setMethod] = useState(false);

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

  const view = useMemo(() => {
    const rule = SESSION_RULES[session];
    const list = rule
      ? candles.filter((candle) => {
          const minutes = minutesInZone(candle.time * 1000, rule.zone);
          const inside = minutes >= rule.from && minutes < rule.to;
          return rule.invert ? !inside : inside;
        })
      : candles;
    return list.slice(-lookback);
  }, [candles, session, lookback]);

  const profile = useMemo(() => buildProfile(view, rows), [view, rows]);
  const symbolLabel = symbol.length === 6 ? `${symbol.slice(0, 3)}/${symbol.slice(3)}` : symbol;
  const stamp = view.length
    ? new Intl.DateTimeFormat("en-GB", {
        timeZone: zone,
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZoneName: "short",
      }).format(new Date(view[view.length - 1].time * 1000))
    : "—";

  return (
    <section className="vp-section">
      <button
        type="button"
        className="liq-toggle"
        onClick={toggle}
        aria-expanded={open}
        title={open ? "Hide this section" : "Show this section"}
      >
        <span className="liq-toggle-title">
          Volume Profile &amp; Footprint Analysis <span className="vp-mark">VP</span>
        </span>
        <span className="liq-toggle-icon">
          <ChevronDown size={16} />
        </span>
      </button>

      {open && (
        <div className="card vp-card">
          <div className="vp-head">
            <div>
              <div className="liq-eyebrow">Edge Terminal · Market structure</div>
              <div className="liq-title">Volume Profile &amp; Footprint Analysis</div>
              <p className="vp-meta">
                {symbolLabel} · {timeframe} · {source === "ctrader" ? "cTrader" : "demo data"} · {stamp}
              </p>
            </div>
            <span className={`vp-live${source === "ctrader" ? "" : " demo"}`}>
              {source === "ctrader" ? "LIVE FEED" : "DEMO FEED"}
            </span>
          </div>

          <div className="vp-controls">
            <div className="liq-sessions" role="group" aria-label="Session filter">
              {(["ALL", "RTH", "ETH", "ASIA", "LDN", "NY"] as Session[]).map((item) => (
                <button
                  type="button"
                  key={item}
                  className={`liq-chip${session === item ? " active" : ""}`}
                  onClick={() => setSession(item)}
                  title={
                    item === "RTH"
                      ? "New York regular hours, 09:30 to 16:00"
                      : item === "ETH"
                        ? "Outside the New York regular hours"
                        : item === "ALL"
                          ? "Every hour"
                          : `${item} session hours`
                  }
                >
                  {item}
                </button>
              ))}
            </div>

            <label className="liq-check">
              Time zone
              <select
                className="select sm"
                value={zone}
                onChange={(event) => setZone(event.target.value)}
                aria-label="Time zone"
              >
                {ZONES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="vp-tabs" role="group" aria-label="View">
              <button
                type="button"
                className={`vp-tab${tab === "profile" ? " active" : ""}`}
                onClick={() => setTab("profile")}
              >
                Volume Profile
              </button>
              <button
                type="button"
                className={`vp-tab${tab === "footprint" ? " active" : ""}`}
                onClick={() => setTab("footprint")}
              >
                Footprint Levels
              </button>
            </div>

            <label className="liq-check">
              Lookback
              <select
                className="select sm"
                value={lookback}
                onChange={(event) => setLookback(Number(event.target.value))}
                aria-label="Lookback candles"
              >
                {LOOKBACKS.map((choice) => (
                  <option key={choice} value={choice}>
                    {choice} candles
                  </option>
                ))}
              </select>
            </label>

            <label className="liq-check">
              Price rows
              <select
                className="select sm"
                value={rows}
                onChange={(event) => setRows(Number(event.target.value))}
                aria-label="Price rows"
              >
                {ROW_CHOICES.map((choice) => (
                  <option key={choice} value={choice}>
                    {choice}
                  </option>
                ))}
              </select>
            </label>

            <button className="btn sm ghost" onClick={onRefresh} disabled={refreshing} title="Load fresh candles">
              <RefreshCw size={13} /> {refreshing ? "Loading…" : "Refresh"}
            </button>
          </div>

          <div className="vp-stats">
            <div className="liq-stat">
              <span>Last price</span>
              <b>{profile ? profile.last.toFixed(digits) : "—"}</b>
              <em>{symbolLabel}</em>
            </div>
            <div className="liq-stat">
              <span>Point of control</span>
              <b className="vp-gold">{profile ? profile.poc >= 0 ? profile.bins[profile.poc].price.toFixed(digits) : "—" : "—"}</b>
              <em>Highest estimated volume row</em>
            </div>
            <div className="liq-stat">
              <span>Value area high</span>
              <b className="vp-green">{profile ? profile.vah.toFixed(digits) : "—"}</b>
              <em>Approx. 70% volume range</em>
            </div>
            <div className="liq-stat">
              <span>Value area low</span>
              <b className="vp-green">{profile ? profile.val.toFixed(digits) : "—"}</b>
              <em>Approx. 70% volume range</em>
            </div>
            <div className="liq-stat">
              <span>Profile volume</span>
              <b>{profile ? volumeLabel(profile.total) : "—"}</b>
              <em>
                {view.length} candles · {session === "ALL" ? "all sessions" : session}
              </em>
            </div>
          </div>

          {tab === "profile" ? (
            <div className="vp-panel">
              <div className="vp-panel-head">
                <div>
                  <h4>Volume-at-Price Profile</h4>
                  <p className="liq-text">All candles in view. Candle volume is spread across each price range.</p>
                </div>
                <div className="liq-legend" style={{ marginTop: 0 }}>
                  <span>
                    <span className="liq-swatch" style={{ background: "#12b886" }} />
                    Volume
                  </span>
                  <span>
                    <span className="liq-swatch" style={{ background: "#f5b942" }} />
                    POC
                  </span>
                  <span>
                    <span className="liq-swatch" style={{ background: "rgba(18,184,134,0.35)" }} />
                    Value area
                  </span>
                </div>
              </div>

              {profile ? (
                <div className="vp-rows">
                  {profile.bins.map((bin, index) => {
                    const inValueArea =
                      bin.price <= Math.max(profile.vah, profile.val) &&
                      bin.price >= Math.min(profile.vah, profile.val);
                    const width = Math.max(2, (bin.volume / profile.max) * 100);
                    return (
                      <div className={`vp-row${index === profile.poc ? " poc" : ""}`} key={index}>
                        <span className="vp-price">{bin.price.toFixed(digits)}</span>
                        <span className="vp-bar">
                          <span
                            className="vp-fill"
                            style={{ width: `${width}%`, opacity: inValueArea ? 1 : 0.45 }}
                          />
                        </span>
                        <span className="vp-vol">
                          {volumeLabel(bin.volume)}
                          {index === profile.poc && <span className="vp-tag">POC</span>}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="liq-text" style={{ marginTop: 10 }}>
                  No candles in this session. Pick ALL, or a larger lookback.
                </p>
              )}

              <div className="vp-foot">
                <span>VAL · {profile ? profile.val.toFixed(digits) : "—"}</span>
                <span>VAH · {profile ? profile.vah.toFixed(digits) : "—"}</span>
                <span>POC · {profile ? profile.bins[profile.poc].price.toFixed(digits) : "—"}</span>
              </div>
            </div>
          ) : (
            <div className="vp-panel">
              <div className="vp-panel-head">
                <div>
                  <h4>Estimated Bid / Ask by Price Level</h4>
                  <p className="liq-text">
                    Directional split is a candle-based proxy, not exchange-reported bid/ask.
                  </p>
                </div>
              </div>

              <div className="vp-scroll">
                <div className="vp-table-head">
                  <span>Price</span>
                  <span>Est. bid</span>
                  <span>Est. ask</span>
                  <span>Volume</span>
                  <span>Delta (est.)</span>
                  <span>Buy / sell split</span>
                </div>
                {profile ? (
                  profile.bins.map((bin, index) => {
                    const delta = bin.buy - bin.sell;
                    const total = bin.buy + bin.sell || 1;
                    const buyPct = (bin.buy / total) * 100;
                    return (
                      <div className={`vp-table-row${index === profile.poc ? " poc" : ""}`} key={index}>
                        <span className="vp-price">
                          {bin.price.toFixed(digits)}
                          {index === profile.poc && <span className="vp-tag">POC</span>}
                        </span>
                        <span>{volumeLabel(bin.sell)}</span>
                        <span>{volumeLabel(bin.buy)}</span>
                        <span>{volumeLabel(bin.volume)}</span>
                        <span className={delta >= 0 ? "vp-delta up" : "vp-delta down"}>
                          {delta >= 0 ? "+" : "−"}
                          {volumeLabel(Math.abs(delta))}
                        </span>
                        <span className="vp-split">
                          <span className="buy" style={{ width: `${buyPct}%` }} />
                          <span className="sell" style={{ width: `${100 - buyPct}%` }} />
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <p className="liq-text" style={{ padding: 10 }}>
                    No candles in this session. Pick ALL, or a larger lookback.
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="vp-method">
            <button className="btn sm ghost" onClick={() => setMethod((value) => !value)}>
              {method ? "Hide data methodology" : "Show data methodology"}
            </button>
            {method && (
              <div className="liq-panel" style={{ marginTop: 8 }}>
                <h4>How to read this module</h4>
                <p className="liq-text" style={{ marginBottom: 8 }}>
                  <b>Volume profile:</b> candle-reported volume is spread evenly across each candle&apos;s high-low
                  range. POC is the row with the most estimated volume, and the value area expands around it to about
                  70% of the profile.
                </p>
                <p className="liq-text" style={{ marginBottom: 8 }}>
                  <b>Footprint levels:</b> the buy/sell split is inferred from candle direction and is only a proxy. It
                  is not true bid/ask footprint data.
                </p>
                <p className="liq-text" style={{ marginBottom: 8 }}>
                  <b>Session / time zone:</b> sessions use each market clock and follow daylight saving. RTH 09:30-16:00
                  New York. ETH 16:00-09:30 New York. Asia 00:00-09:00 Tokyo. London 08:00-17:00 London. New York
                  08:00-17:00 New York.
                </p>
                <p className="liq-text">
                  <b>Data source:</b> {source === "ctrader" ? "cTrader" : "demo data"}. This is an estimate from
                  candles, not a real order book.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
