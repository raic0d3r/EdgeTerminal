"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ChevronDown, Layers, RefreshCw } from "lucide-react";
import type { Candle } from "@/lib/types";

const OPEN_KEY = "et.bd.open";

type ZoneKind = "buy" | "sell" | "volume";

type Zone = {
  price: number;
  kind: ZoneKind;
  strength: number;
  note: string;
  units?: number;
};

const KIND_LABEL: Record<ZoneKind, string> = {
  buy: "Buy-side liquidity",
  sell: "Sell-side liquidity",
  volume: "High-volume node",
};

const KIND_NOTE: Record<ZoneKind, string> = {
  buy: "Prior swing high · potential stops above",
  sell: "Prior swing low · potential stops below",
  volume: "Volume-at-price proxy",
};

/**
 * Find swing highs and lows, then add the strongest volume-at-price bins.
 * Levels close to each other are merged so the list stays readable.
 */
function buildZones(candles: Candle[], wanted: number, current: number | null): Zone[] {
  if (candles.length < 10) return [];

  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  for (const candle of candles) {
    if (candle.low < lo) lo = candle.low;
    if (candle.high > hi) hi = candle.high;
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return [];

  const close = 0.002 * (hi - lo);
  const found: Zone[] = [];
  const touches = new Map<string, number>();

  function push(kind: ZoneKind, price: number, strength: number) {
    const existing = found.find((zone) => zone.kind === kind && Math.abs(zone.price - price) <= close);
    if (existing) {
      // A second touch makes a level stronger.
      const key = `${kind}:${existing.price.toFixed(6)}`;
      const count = (touches.get(key) ?? 1) + 1;
      touches.set(key, count);
      existing.strength = Math.min(100, existing.strength + 6);
      return;
    }
    found.push({ price, kind, strength: Math.min(100, strength), note: KIND_NOTE[kind] });
  }

  // Swing highs and lows need two candles on each side.
  for (let index = 2; index < candles.length - 2; index += 1) {
    const candle = candles[index];
    const left = [candles[index - 1], candles[index - 2]];
    const right = [candles[index + 1], candles[index + 2]];
    const isHigh =
      left.every((item) => item.high < candle.high) && right.every((item) => item.high < candle.high);
    const isLow = left.every((item) => item.low > candle.low) && right.every((item) => item.low > candle.low);
    if (isHigh) push("buy", candle.high, 68);
    if (isLow) push("sell", candle.low, 62);
  }

  // Volume-at-price bins give the high-volume nodes.
  const rows = 30;
  const step = (hi - lo) / rows;
  const bins = new Array<number>(rows).fill(0);
  for (const candle of candles) {
    const lowBin = Math.max(0, Math.min(rows - 1, Math.floor((candle.low - lo) / step)));
    const highBin = Math.max(0, Math.min(rows - 1, Math.floor((candle.high - lo) / step)));
    const spans = highBin - lowBin + 1;
    const share = Math.max(candle.volume, 1) / spans;
    for (let row = lowBin; row <= highBin; row += 1) bins[row] += share;
  }
  const maxBin = Math.max(...bins, 1);
  const ranked = bins
    .map((volume, row) => ({ volume, price: lo + (row + 0.5) * step }))
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 6);
  for (const item of ranked) {
    push("volume", item.price, (item.volume / maxBin) * 100);
    const zone = found.find(
      (entry) => entry.kind === "volume" && Math.abs(entry.price - item.price) < 1e-9,
    );
    if (zone) zone.units = Math.round(item.volume);
  }

  const list = [...found]
    .map((zone) => ({
      ...zone,
      note:
        zone.kind === "volume"
          ? `Volume-at-price proxy · ${(zone.units ?? 0).toLocaleString("en-GB")} units`
          : zone.note,
      strength: Math.round(zone.strength),
    }))
    .sort((a, b) => b.price - a.price);

  // Keep the zones on both sides of the price, so the map never leans one way.
  if (current === null) return list.slice(0, wanted);
  const half = Math.ceil(wanted / 2);
  const above = list.filter((zone) => zone.price > current).sort((a, b) => b.strength - a.strength);
  const below = list.filter((zone) => zone.price <= current).sort((a, b) => b.strength - a.strength);
  const picked = [...above.slice(0, half), ...below.slice(0, half)];
  const spare = wanted - picked.length;
  if (spare > 0) {
    picked.push(...above.slice(half, half + spare), ...below.slice(half, half + spare));
  }
  return picked.slice(0, wanted).sort((a, b) => b.price - a.price);
}

/**
 * The liquidity and book depth map. It lists liquidity zones from past swing
 * points and high volume levels. It is a candle-based estimate, not a book.
 */
export function BookDepthMap({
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
  timeframe: string;
  source: "ctrader" | "demo";
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState<"map" | "levels">("map");
  const [lookback, setLookback] = useState(120);
  const [levels, setLevels] = useState(10);
  const [help, setHelp] = useState(false);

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

  const view = useMemo(() => candles.slice(-lookback), [candles, lookback]);
  const price = view.length ? view[view.length - 1].close : null;
  const zones = useMemo(() => buildZones(view, levels, price), [view, levels, price]);
  const above = zones.filter((zone) => price !== null && zone.price > price).length;
  const below = zones.length - above;
  const symbolLabel = symbol.length === 6 ? `${symbol.slice(0, 3)}/${symbol.slice(3)}` : symbol;
  const stamp = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  }).format(new Date());

  return (
    <section className="bd-section">
      <button
        type="button"
        className="liq-toggle"
        onClick={toggle}
        aria-expanded={open}
        title={open ? "Hide this section" : "Show this section"}
      >
        <span className="liq-toggle-title">Institutional Liquidity &amp; Book Depth Map</span>
        <span className="liq-toggle-icon">
          <ChevronDown size={16} />
        </span>
      </button>

      {open && (
        <div className="card bd-card">
          <div className="bd-head">
            <div className="bd-title-row">
              <span className="bd-icon">
                <Layers size={18} />
              </span>
              <div>
                <div className="liq-title">Institutional Liquidity &amp; Book Depth Map</div>
                <p className="vp-meta">
                  {symbolLabel} · {timeframe} · Historical liquidity-zone analysis
                </p>
              </div>
            </div>
            <div className="bd-actions">
              <button className="btn sm ghost" onClick={() => setHelp((value) => !value)}>
                {help ? "Hide guide" : "How to read"}
              </button>
              <button className="btn sm ghost" onClick={onRefresh} disabled={refreshing}>
                <RefreshCw size={13} /> {refreshing ? "Loading…" : "Refresh"}
              </button>
            </div>
          </div>

          {help && (
            <div className="liq-panel bd-help">
              <h4>How to read the liquidity zones</h4>
              <p className="liq-text" style={{ marginBottom: 6 }}>
                <b>Buy-side liquidity:</b> past swing highs. Short sellers put their stops just above them.
              </p>
              <p className="liq-text" style={{ marginBottom: 6 }}>
                <b>Sell-side liquidity:</b> past swing lows. Long buyers put their stops just below them.
              </p>
              <p className="liq-text">
                <b>High-volume node:</b> a price where the market traded a lot, from tick volume. Strong bars mean a
                stronger zone.
              </p>
            </div>
          )}

          <div className="bd-toolbar">
            <div className="vp-tabs" role="group" aria-label="View">
              <button
                type="button"
                className={`vp-tab${tab === "map" ? " active" : ""}`}
                onClick={() => setTab("map")}
              >
                Liquidity Map
              </button>
              <button
                type="button"
                className={`vp-tab${tab === "levels" ? " active" : ""}`}
                onClick={() => setTab("levels")}
              >
                Key Levels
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
                {[60, 120, 240, 480].map((choice) => (
                  <option key={choice} value={choice}>
                    {choice} candles
                  </option>
                ))}
              </select>
            </label>

            <label className="liq-check">
              Levels
              <select
                className="select sm"
                value={levels}
                onChange={(event) => setLevels(Number(event.target.value))}
                aria-label="Number of levels"
              >
                {[5, 10, 20, 30].map((choice) => (
                  <option key={choice} value={choice}>
                    {choice}
                  </option>
                ))}
              </select>
            </label>

            <span className="tiny bd-stamp">Updated {stamp}</span>
          </div>

          <div className="bd-stats">
            <div className="bd-stat">
              <span>Current price</span>
              <b className="vp-gold">{price !== null ? price.toFixed(digits) : "—"}</b>
            </div>
            <div className="bd-stat">
              <span>Visible zones</span>
              <b className="bd-blue">{zones.length}</b>
            </div>
            <div className="bd-stat">
              <span>Above price</span>
              <b className="side-sell">{above}</b>
            </div>
            <div className="bd-stat">
              <span>Below price</span>
              <b className="side-buy">{below}</b>
            </div>
          </div>

          {tab === "map" ? (
            <div className="bd-panel">
              <div className="bd-panel-head">
                <span className="tiny">Estimated liquidity zones</span>
                <span className="tiny">Price scale · {symbolLabel.slice(-3)}</span>
              </div>
              {zones.length === 0 && <p className="liq-text">No zones in this lookback. Load more candles.</p>}
              {zones.map((zone) => (
                <div className={`bd-zone kind-${zone.kind}`} key={`${zone.kind}-${zone.price}`}>
                  <span className="bd-price">{zone.price.toFixed(digits)}</span>
                  <span className="bd-bar">
                    <span style={{ width: `${Math.max(6, zone.strength)}%` }} />
                  </span>
                  <span className="bd-label">
                    <b>{KIND_LABEL[zone.kind]}</b>
                    <em>{zone.note}</em>
                  </span>
                </div>
              ))}
              <div className="bd-legend">
                <span>
                  <span className="liq-swatch" style={{ background: "#ef4444" }} />
                  Potential buy-side stops above swing highs
                </span>
                <span>
                  <span className="liq-swatch" style={{ background: "#12b886" }} />
                  Potential sell-side stops below swing lows
                </span>
                <span>
                  <span className="liq-swatch" style={{ background: "#e0b83c" }} />
                  Historical volume-at-price node
                </span>
              </div>
            </div>
          ) : (
            <div className="bd-panel">
              <div className="bd-table-head">
                <span>Price</span>
                <span>Zone type</span>
                <span>Interpretation</span>
                <span>Strength</span>
              </div>
              {zones.length === 0 && <p className="liq-text">No zones in this lookback. Load more candles.</p>}
              {zones.map((zone) => (
                <div className={`bd-table-row kind-${zone.kind}`} key={`${zone.kind}-${zone.price}`}>
                  <span className="bd-price">{zone.price.toFixed(digits)}</span>
                  <span>{KIND_LABEL[zone.kind]}</span>
                  <span className="liq-text">{KIND_NOTE[zone.kind]}</span>
                  <span>
                    <span className="bd-strength">
                      <i style={{ width: `${zone.strength}%` }} />
                    </span>
                    <b>{zone.strength}%</b>
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="bd-warning">
            <div className="bd-warning-head">
              <AlertTriangle size={14} /> Important data limitation
            </div>
            <p className="liq-text">
              The {source === "ctrader" ? "cTrader" : "demo"} feed does not send a verified Level 2 order book or
              resting orders. Buy-side and sell-side zones come from past swing highs and lows. Yellow nodes come from
              candle volume. This is <b>not live order-book depth</b>, and it cannot show real stop placement.
            </p>
            <p className="liq-text" style={{ marginTop: 6 }}>
              Source: {source === "ctrader" ? "cTrader" : "demo data"} · Provider timestamp: {stamp} · {view.length}{" "}
              candles analysed.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
