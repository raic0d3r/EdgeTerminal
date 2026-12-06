"use client";

/*
 * REDESIGN — footprint look matching Raihan's target screenshot.
 * Based on EdgeTerminal commit 551cda9, components/order-flow-footprint.tsx.
 *
 * What changed (visual only — no new data source):
 *  - 10 candles visible instead of 24, 12 price rows instead of 10, so the
 *    bid/ask numbers no longer overlap.
 *  - Levels are plain text on pure black: no red/green background fill on
 *    every cell. Sell-heavy numbers are red text, buy-heavy are green text,
 *    everything else is grey-white. One grey box per candle marks the POC
 *    row — now the true highest-volume row (max sell+buy), not the old
 *    close-position / middle-row approximation.
 *  - Pro mode now draws a solid thin vertical red/green body through the
 *    centre of each candle (red = close < open, green = close >= open),
 *    spanning high-low, instead of the old faint outline. Beginner mode is
 *    unchanged.
 *  - The global yellow dashed vPOC line is removed. It only marked the
 *    current price, not a volume POC, and the target design has no such
 *    line. Per-candle POC boxes replace it.
 *  - Per-candle volume/delta no longer sit cramped under each candle.
 *    They moved to a stats strip under the chart: Volume / Delta /
 *    Max level-delta / Min level-delta / Delta %.
 *  - New delta histogram panel under the strip: green/red bars with a
 *    thin wick, magenta bar for the largest |delta| in view, and a magenta
 *    dot above (bearish DIV) or below (bullish DIV) the bar when the
 *    existing divergenceForBar() rule fires. The old tiny "Bearish DIV"
 *    text under the candle is gone.
 *
 * V2 FIX (2026-11-29, after Raihan applied v1 on 15m XAU/USD):
 *  - ALIGNMENT: chart + stats strip + delta histogram now live inside ONE
 *    shared horizontal scroll container (.ofp-scroll > .ofp-scroll-inner)
 *    with ONE candle width (96px at 100% zoom, scaled by zoom) and ONE
 *    layout: 46px left label/gutter + N candle columns + 62px right
 *    price-axis column. Every row is a flex row with the same pitch
 *    (candle width + 2px gap), so a strip/histogram column sits exactly
 *    under its candle at any zoom, width or scroll position. The old
 *    absolute-% bar positioning and the separate strip/histogram grids
 *    are gone — that split is what let the columns drift apart.
 *  - HISTORY: requests historyBars=1000 from /api/market (which
 *    honours 100–2500, default 500) and renders up to 1,000 candles.
 *    Scroll / drag left to go back through history, right to the newest.
 *    The view auto-follows the latest candle only while you are at the
 *    right edge; scrolling left pauses follow-up, and RESET / "Jump to
 *    latest" resumes it. Renders whatever the API returns, up to 1000 —
 *    no bars are invented. If the API returns fewer candles, history is
 *    limited to what it returns (see README).
 *  - SIGN BUG: Δ MAX / Δ MIN / Δ now use fmtSigned() — "+" only for
 *    positive, "-" comes from the number itself. The old code printed
 *    "+-267" (a literal "+" glued onto a negative number) for Δ MAX
 *    and showed Δ MIN without any sign ("267" instead of "+267").

 *
 * What did NOT change:
 *  - Data fetching, auth, absorption panel, toolbar, settings, help modal,
 *    PDF export structure, and all data-transparency disclaimers.
 *  - The bid/ask split is still a candle-derived estimate (buyShare from
 *    close position inside the candle range). It is NOT exchange-reported
 *    aggressor-side trade flow. Nothing here makes it real order flow.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, BookOpen, ChevronDown, CircleHelp, Download, Expand, Minus, Plus, RotateCcw, Settings, Signal, X, ZoomIn, ZoomOut } from "lucide-react";

import { marketApiUrl, getActiveMarketBroker, fetchMarketData } from "@/lib/market-selection";
import { auth } from "@/lib/auth-client";

import {
  buildFootprint,
  buildVolumeProfile,
  calculateValueArea,
} from "@/lib/orderflow/engine";

type Candle = { time: string; open: number; high: number; low: number; close: number; volume?: number | null };
type ApiQuote = { status: string; data?: { price?: number | null; source?: string; updatedAt?: string | null; candles?: Candle[]; history?: { requestedBars?: number; returnedBars?: number; oldestCandle?: string | null; newestCandle?: string | null } }; error?: string };
type AbsorptionCandidate = { timestamp: number; price: number; type: "buy-absorption" | "sell-absorption"; aggressorSide: "buy" | "sell"; aggressorVolume: number; opposingVolume: number; followThroughTicks: number; strength: "low" | "moderate" | "high"; evidence: string };
type AbsorptionResponse = { status: string; dataNote?: string; candidateCount?: number; candidates?: AbsorptionCandidate[]; error?: string };

function fmt(n: number, digits = 2) { return n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }); }
function timeLabel(value: string) { const d = new Date(value); return Number.isNaN(d.getTime()) ? value.slice(-5) : d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }); }
function dateTimeLabel(value: string | null | undefined) { if (!value) return "—"; const d = new Date(value); return Number.isNaN(d.getTime()) ? value : d.toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }); }

// V2 — signed formatting. Never produces "+-": "+" is added only for a
// positive value; a negative value already carries its own "-".
// fmtSigned(1087) = "+1,087" · fmtSigned(-267) = "-267" · fmtSigned(0) = "0"
function fmtSigned(n: number) { const v = Math.round(n); return v > 0 ? `+${v.toLocaleString("en-US")}` : v.toLocaleString("en-US"); }
function fmtSignedPct(p: number) { return p > 0 ? `+${p.toFixed(2)}%` : `${p.toFixed(2)}%`; }

function getFootprintSymbol(asset: string): "XAU/USD" | "XAG/USD" | "BTC/USD" {
  const normalized = asset.toUpperCase().replace(/[^A-Z]/g, "");
  if (normalized.includes("BTC")) return "BTC/USD";
  if (normalized.includes("XAG") || normalized.includes("SILVER")) return "XAG/USD";
  return "XAU/USD";
}
function getFootprintLabel(asset: string): string {
  const symbol = getFootprintSymbol(asset);
  return symbol.replace("/", "");
}
function getFootprintAssetName(asset: string): string {
  const symbol = getFootprintSymbol(asset);
  return symbol === "BTC/USD" ? "BITCOIN" : symbol === "XAG/USD" ? "SILVER" : "GOLD";
}

export default function OrderFlowFootprint({ asset = "XAU/USD", interval = "5min" }: { asset?: string; interval?: string }) {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [price, setPrice] = useState<number | null>(null);
  const [source, setSource] = useState("");
  const [marketProvider, setMarketProvider] = useState<"ctrader" | "exness">("ctrader");
  useEffect(() => { const sync = () => setMarketProvider(getActiveMarketBroker(asset)); sync(); window.addEventListener("edge-terminal-broker-change", sync); return () => window.removeEventListener("edge-terminal-broker-change", sync); }, [asset]);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [status, setStatus] = useState("loading");
  const [absorptionCandidates, setAbsorptionCandidates] = useState<AbsorptionCandidate[]>([]);
  const [absorptionStatus, setAbsorptionStatus] = useState<"loading" | "ready" | "error">("loading");
  const [absorptionNote, setAbsorptionNote] = useState("");
  const [zoom, setZoom] = useState(100);
  const [wrapWidth, setWrapWidth] = useState(1100);
  const [showSignals, setShowSignals] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  useEffect(() => {
    if (!showSettings) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && !target.closest(".ofp-settings-menu") && !target.closest(".ofp-settings-button")) {
        setShowSettings(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowSettings(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [showSettings]);
  useEffect(() => {
    if (!showHelp) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setShowHelp(false); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [showHelp]);
  const [indicators, setIndicators] = useState({
    pocBox: true, diagonalImbalances: true, totalCandleVolume: true,
    candleDelta: true, deltaDivergence: true, wickAbsorption: true,
    stackedImbalances: true, zeroPrints: true, unfinishedAuctions: true,
  });
  const toggleIndicator = (key: keyof typeof indicators) => setIndicators(current => ({ ...current, [key]: !current[key] }));
  const [viewMode, setViewMode] = useState<"beginner" | "pro">("pro");
  const [legend, setLegend] = useState(false);
  const [expanded, setExpanded] = useState(false);
  // How many bars to ask the market API for. /api/market honours
  // ?historyBars= (clamped 100–2500, default 500) — see README.
  const HISTORY_BARS = 1000;
  const [historyInfo, setHistoryInfo] = useState<{ requested: number; returned: number; oldest: string | null; newest: string | null } | null>(null);
  const chartWrapRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef<{ startX: number; scrollLeft: number; pointerId: number } | null>(null);
  // Index of the first candle currently visible in the horizontal viewport.
  // The vertical price scale follows the visible window, not all 1,000 bars.
  const [visibleAnchor, setVisibleAnchor] = useState(0);

  useEffect(() => {
    const node = chartWrapRef.current;
    if (!node) return;
    const measure = () => setWrapWidth(node.clientWidth || 1100);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const changeZoom = (nextZoom: number) => {
    const node = chartWrapRef.current;
    if (!node) { setZoom(nextZoom); return; }
    const oldWidth = Math.max(node.scrollWidth, 1);
    const centerRatio = (node.scrollLeft + node.clientWidth / 2) / oldWidth;
    setZoom(nextZoom);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const updated = chartWrapRef.current;
      if (!updated) return;
      updated.scrollLeft = Math.max(0, centerRatio * updated.scrollWidth - updated.clientWidth / 2);
    }));
  };

  const onChartPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("button, a, input, select")) return;
    event.preventDefault();
    dragState.current = { startX: event.clientX, scrollLeft: event.currentTarget.scrollLeft, pointerId: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.classList.add("ofp-dragging");
  };
  const onChartPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current) return;
    const dx = event.clientX - dragState.current.startX;
    event.preventDefault();
    event.currentTarget.scrollLeft = dragState.current.scrollLeft - dx;
  };
  const onChartPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragState.current && event.currentTarget.hasPointerCapture(dragState.current.pointerId)) {
      event.currentTarget.releasePointerCapture(dragState.current.pointerId);
    }
    dragState.current = null;
    event.currentTarget.classList.remove("ofp-dragging");
  };

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const symbol = getFootprintSymbol(asset);
        // Ask for the full history window: without this the API
        // defaults to historyBars=500, so 1,000 bars could never load.
        const baseUrl = marketApiUrl(symbol, interval);
        const historyUrl = `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}historyBars=${HISTORY_BARS}`;
        const res = await fetchMarketData(historyUrl, { cache: "no-store" });
        const json: ApiQuote = await res.json();
        if (!alive) return;
        // Exness can return verified historical candles while its live tick
        // stream is unavailable (for example, outside market hours). Render
        // those candles instead of requiring status === "live".
        const hasVerifiedCandles = Array.isArray(json.data?.candles) && json.data.candles.length > 0;
        if (json.data && (json.status === "live" || json.status === "historical" || json.status === "closed") && hasVerifiedCandles) {
          setCandles(json.data.candles || []);
          setHistoryInfo(json.data.history ? { requested: json.data.history.requestedBars ?? HISTORY_BARS, returned: json.data.history.returnedBars ?? (json.data.candles || []).length, oldest: json.data.history.oldestCandle ?? null, newest: json.data.history.newestCandle ?? null } : null);
          setPrice(json.data.price ?? null);
          setSource(json.data.source || "Market provider");
          setUpdatedAt(json.data.updatedAt || null);
          setStatus(json.status);
        } else {
          setStatus(json.status || "unavailable");
          setCandles([]);
          setHistoryInfo(null);
          setPrice(null);
        }
      } catch { if (alive) setStatus("unavailable"); }
    };
    load();
    const timer = window.setInterval(load, 5_000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [asset, interval, marketProvider]);

  useEffect(() => {
    let alive = true;
    const loadAbsorption = async () => {
      setAbsorptionStatus("loading");
      try {
        if (getFootprintSymbol(asset) === "BTC/USD") {
          setAbsorptionCandidates([]);
          setAbsorptionStatus("error");
          setAbsorptionNote("No verified BTC/USD aggressor-side trade-print feed is connected. Broker candle volume is not classified as buy/sell order flow.");
          return;
        }
        const instrument = getFootprintSymbol(asset) === "XAG/USD" ? "SI" : "GC";
        const user = auth?.currentUser;
        if (!user) throw new Error("Sign in to access Order Flow Footprint.");
        const token = await user.getIdToken();
        const response = await fetch(`/api/orderflow/absorption?instrument=${instrument}`, { cache: "no-store", headers: { Authorization: `Bearer ${token}` } });
        const json: AbsorptionResponse = await response.json();
        if (!alive) return;
        if (!response.ok || json.status !== "ok") throw new Error(json.error || "Absorption data unavailable");
        setAbsorptionCandidates(json.candidates || []);
        setAbsorptionNote(json.dataNote || "");
        setAbsorptionStatus("ready");
      } catch {
        if (alive) { setAbsorptionCandidates([]); setAbsorptionStatus("error"); }
      }
    };
    loadAbsorption();
    const timer = window.setInterval(loadAbsorption, 60_000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [asset]);

  // V2: 12 rows, and up to HISTORY_BARS candles of history (was 10).
  // The component renders whatever the API returned, up to this cap —
  // no bars are invented. The fetch above asks for historyBars=1000;
  // the status bar shows how many the API actually returned.
  const rows = 12;
  const bars = useMemo(() => candles.slice(-HISTORY_BARS).map((c, index) => {
    const span = Math.max(c.high - c.low, 0.01);
    const base = Math.max(1, Math.round(c.volume || 0));
    const closeStrength = Math.min(0.9, Math.max(0.1, (c.close - c.low) / span));
    const buyShare = c.close >= c.open ? 0.53 + closeStrength * 0.25 : 0.48 - (1 - closeStrength) * 0.25;
    const totalBuy = Math.round(base * buyShare);
    const totalSell = Math.max(0, base - totalBuy);
    const levels = Array.from({ length: rows }, (_, row) => {
      const weight = 0.45 + Math.max(0, 1 - Math.abs(row - (rows - 1) * closeStrength / 1.0) / (rows * 0.8)) * 1.4;
      const sell = Math.round(totalSell * weight / 5.4);
      const buy = Math.round(totalBuy * weight / 5.4);
      return { sell, buy, delta: buy - sell };
    });
    const max = Math.max(...levels.flatMap(l => [l.sell, l.buy]), 1);
    // POC row = the row with the most modelled volume in this candle.
    const pocRowIndex = levels.reduce((best, level, i) => (level.sell + level.buy > levels[best].sell + levels[best].buy ? i : best), 0);
    const levelDeltas = levels.map(l => l.delta);
    const maxLevelDelta = Math.max(...levelDeltas);
    const minLevelDelta = Math.min(...levelDeltas);
    const totalVolume = totalBuy + totalSell;
    const deltaPct = totalVolume ? (totalBuy - totalSell) / totalVolume * 100 : 0;
    return { ...c, index, levels, max, totalBuy, totalSell, delta: totalBuy - totalSell, totalVolume, deltaPct, pocRowIndex, maxLevelDelta, minLevelDelta, time: (interval === "1d" || interval === "1w" || interval === "1M" ? dateTimeLabel(c.time).slice(0, 6) : timeLabel(c.time)) };
  }), [candles]);
  const current = bars[bars.length - 1];
  const cvd = bars.reduce((sum, b) => sum + b.delta, 0);
  const volume = current ? current.totalBuy + current.totalSell : 0;
  const delta = current?.delta || 0;
  const poc = price ?? current?.close ?? null;
  const lastCandle = current;

  // V2 — ONE shared column layout for chart + strip + histogram.
  // Every row is: 46px left label/gutter + N candle columns of
  // `candleWidth` + 2px gap each + 62px right price-axis column.
  // The same `candleWidth` / `innerWidth` values drive the chart, the
  // stats strip and the histogram, so the three can never drift apart.
  // 1000 bars × 12 rows is ~18k DOM nodes: plain text only, no shadows
  // or filters on levels, and content-visibility on bar columns (CSS)
  // keeps off-screen painting cheap. See README for the virtualisation
  // note if this is still too heavy on low-end machines.
  const LABEL_WIDTH = 46;
  const AXIS_WIDTH = 62;
  const GAP = 2;
  const zoomFactor = Math.max(0.65, Math.min(1.6, zoom / 100));
  const baseCandleWidth = 96 * zoomFactor;
  const fillCandleWidth = bars.length > 0 ? (wrapWidth - LABEL_WIDTH - AXIS_WIDTH) / bars.length - GAP : baseCandleWidth;
  const candleWidth = Math.max(24, Math.round(Math.max(baseCandleWidth, fillCandleWidth)));
  const innerWidth = bars.length ? LABEL_WIDTH + bars.length * (candleWidth + GAP) + AXIS_WIDTH : Math.max(wrapWidth, 1100);

  // IMPORTANT: calculate the y-axis from the candles in the current viewport.
  // Using the min/max of all 1,000 history bars compresses recent candles into
  // a thin horizontal strip (the issue shown in the user's screenshot).
  // Keep one neighbouring candle on either side to avoid scale jumps at edges.
  const visibleStart = Math.max(0, visibleAnchor - 1);
  const visibleEnd = Math.min(
    bars.length,
    visibleAnchor + Math.ceil(wrapWidth / (candleWidth + GAP)) + 2,
  );
  const visibleBars = bars.slice(visibleStart, Math.max(visibleStart + 1, visibleEnd));
  const rawMinPrice = visibleBars.length
    ? Math.min(...visibleBars.map(bar => bar.low))
    : (price ?? 0) - (getFootprintSymbol(asset) === "BTC/USD" ? 100 : 4);
  const rawMaxPrice = visibleBars.length
    ? Math.max(...visibleBars.map(bar => bar.high))
    : (price ?? 0) + (getFootprintSymbol(asset) === "BTC/USD" ? 100 : 4);
  const rawRange = Math.max(rawMaxPrice - rawMinPrice, 0.1);
  const scalePadding = rawRange * 0.10;
  const minPrice = rawMinPrice - scalePadding;
  const maxPrice = rawMaxPrice + scalePadding;
  const range = Math.max(maxPrice - minPrice, 0.1);
  const priceLevels = Array.from({ length: rows }, (_, i) => maxPrice - (range * i / (rows - 1)));

  // V2 — history scrolling: follow the newest candle only while the user
  // is at the right edge. Scrolling left pauses follow-up so the view
  // does not yank back every 5s refresh; RESET / "Jump to latest"
  // resumes it. First load jumps straight to the newest candle.
  const [followLatest, setFollowLatest] = useState(true);
  const followLatestRef = useRef(true);
  const didInitialScrollRef = useRef(false);
  const lastCandleTime = candles.length ? candles[candles.length - 1].time : "";
  const scrollToLatest = () => {
    const node = chartWrapRef.current;
    if (!node) return;
    followLatestRef.current = true;
    setFollowLatest(true);
    node.scrollLeft = node.scrollWidth;
  };
  useEffect(() => {
    const node = chartWrapRef.current;
    if (!node || !bars.length) return;
    if (!didInitialScrollRef.current) { node.scrollLeft = node.scrollWidth; didInitialScrollRef.current = true; return; }
    if (followLatestRef.current) node.scrollLeft = node.scrollWidth;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastCandleTime, bars.length]);
  const onScroll = () => {
    const node = chartWrapRef.current;
    if (!node) return;
    const nearRight = node.scrollWidth - node.scrollLeft - node.clientWidth < 80;
    followLatestRef.current = nearRight;
    setFollowLatest(nearRight);
    const nextAnchor = Math.max(0, Math.floor(
      Math.max(0, node.scrollLeft - LABEL_WIDTH) / (candleWidth + GAP),
    ));
    setVisibleAnchor(previous => previous === nextAnchor ? previous : nextAnchor);
  };

  // Largest |delta| in view — that bar (and its stats cell) is magenta,
  // matching the target screenshot where the most extreme candle stands out.
  const maxAbsDelta = Math.max(1, ...bars.map(b => Math.abs(b.delta)));
  const maxLevelDeltaRange = Math.max(1, ...bars.map(b => b.maxLevelDelta - b.minLevelDelta));
  const isExtremeDelta = (bar: (typeof bars)[number]) => Math.abs(bar.delta) >= maxAbsDelta;

  // Mark divergence only when price makes a fresh local extreme while estimated
  // delta fails to confirm it. This replaces the old volume-threshold rule,
  // which incorrectly printed DIV on many unrelated candles.
  // REDESIGN: the rule is unchanged — only the rendering changed. It is now
  // a magenta dot on the delta histogram instead of tiny text under the candle.
  const divergenceForBar = (index: number): "Bullish DIV" | "Bearish DIV" | null => {
    const bar = bars[index];
    if (!bar || index < 3) return null;
    const previous = bars.slice(Math.max(0, index - 3), index);
    if (previous.length < 3) return null;
    const priorHigh = Math.max(...previous.map(item => item.high));
    const priorLow = Math.min(...previous.map(item => item.low));
    const priorDeltaHigh = Math.max(...previous.map(item => item.delta));
    const priorDeltaLow = Math.min(...previous.map(item => item.delta));
    const deltaRange = Math.max(1, ...previous.map(item => Math.abs(item.delta)));
    const meaningfulDeltaDifference = Math.abs(bar.delta - (bar.high > priorHigh ? priorDeltaHigh : priorDeltaLow)) >= deltaRange * 0.15;
    if (bar.high > priorHigh && bar.delta < priorDeltaHigh && meaningfulDeltaDifference) return "Bearish DIV";
    if (bar.low < priorLow && bar.delta > priorDeltaLow && meaningfulDeltaDifference) return "Bullish DIV";
    return null;
  };

  const exportPdf = () => {
    if (!bars.length) return;
    // Build a dedicated audit report instead of printing the whole webpage.
    // The browser print dialog lets the user save this report as a PDF.
    const reportWindow = window.open("", "_blank", "width=1400,height=900");
    if (!reportWindow) {
      window.alert("Please allow pop-ups for this site to export the footprint PDF report.");
      return;
    }
    const escapeMap: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    const esc = (value: unknown) => String(value ?? "—").replace(/[&<>"']/g, ch => escapeMap[ch] || ch);
    const reportBars = bars.slice(-5);
    const pinned = reportBars[reportBars.length - 1];
    const reportRows = Array.from({ length: rows }, (_, rowIndex) => {
      const priceLevel = maxPrice - (range * rowIndex / (rows - 1));
      const cells = reportBars.map((bar, colIndex) => {
        // Rows are a candle-derived volume-at-price estimate, not exchange trade data.
        const level = bar.levels[rows - 1 - rowIndex];
        const imbalance = level && (level.buy >= Math.max(1, level.sell) * 3 || level.sell >= Math.max(1, level.buy) * 3);
        // PDF rows are flipped vs the on-screen levels array, so the POC row
        // is the mirrored index of the candle's true max-volume row.
        const pocRow = rowIndex === (rows - 1 - bar.pocRowIndex);
        const tone = imbalance ? (level.buy > level.sell ? "buy" : "sell") : (pocRow ? "poc" : "");
        return `<td class="${tone}">${level ? `${level.sell.toLocaleString("en-US")} × ${level.buy.toLocaleString("en-US")}` : "—"}</td>`;
      }).join("");
      return `<tr><th>$${fmt(priceLevel)}</th>${cells}</tr>`;
    }).join("");
    const headers = reportBars.map((bar, i) => {
      const title = i === reportBars.length - 1 ? "[PINNED] TARGET" : `T-${reportBars.length - 1 - i}`;
      return `<th class="${i === reportBars.length - 1 ? "pinned" : ""}">${title}<br>${esc(bar.time)} UK<br>O:${fmt(bar.open)} H:${fmt(bar.high)}<br>L:${fmt(bar.low)} C:${fmt(bar.close)}<br>Vol:${(bar.totalBuy + bar.totalSell).toLocaleString("en-US")} · Δ:${bar.delta > 0 ? "+" : ""}${bar.delta}<br>CVD:${reportBars.slice(0, i + 1).reduce((sum, item) => sum + item.delta, 0)}</th>`;
    }).join("");
    const totalBuy = reportBars.reduce((sum, bar) => sum + bar.totalBuy, 0);
    const totalSell = reportBars.reduce((sum, bar) => sum + bar.totalSell, 0);
    const sequenceDelta = totalBuy - totalSell;
    const buyPercent = totalBuy + totalSell ? Math.round(totalBuy / (totalBuy + totalSell) * 100) : 0;
    const divergence = divergenceForBar(bars.length - 1);
    const imbalanceText = pinned ? pinned.levels.filter(level => level.buy >= Math.max(1, level.sell) * 3 || level.sell >= Math.max(1, level.buy) * 3).length : 0;
    const generatedAt = new Date().toLocaleString("en-GB", { timeZone: "Europe/London", dateStyle: "short", timeStyle: "medium" });
    reportWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Order Flow Footprint Audit</title><style>
      @page{size:A4 landscape;margin:8mm}*{box-sizing:border-box}body{margin:0;background:#10131a;color:#e7edf8;font:11px Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}.page{padding:10px 12px;border-top:5px solid #e5bc36}h1{font-size:23px;margin:0 0 5px}h2{font-size:12px;margin:0;padding:8px 10px;background:#242b3a;color:#fff;text-transform:uppercase;letter-spacing:.3px}.sub{color:#e6b52a;font-size:14px;margin-bottom:12px}.top{display:flex;justify-content:space-between;align-items:start;gap:15px;margin-bottom:10px}.stamp{background:#1b2230;border:1px solid #354158;padding:10px 12px;border-radius:7px;min-width:260px}.stamp b{color:#ffb000;font-size:13px}.stamp div{color:#9db0c9;margin-top:5px}.cards{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:12px}.card{border:1px solid #354158;border-radius:7px;overflow:hidden;background:#171c26;min-height:105px}.body{padding:10px 12px;line-height:1.6}.label{color:#90a8c7}.gold{color:#ffb600;font-weight:bold}.red{color:#ff535b;font-weight:bold}.green{color:#00d69a;font-weight:bold}.muted{color:#8290a5}.tablewrap{margin-top:7px}table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:9px}th,td{border:1px solid #293244;padding:4px 3px;text-align:center;overflow-wrap:anywhere}thead th{background:#202736;font-size:9px;line-height:1.35}thead th:first-child{width:95px}.pinned{background:#332c18;color:#ffbd20}tbody th{background:#202633;color:#ffb000;text-align:right;white-space:nowrap}tbody td{background:#151923;color:#d8e0ef}.buy{background:#12372a;color:#35e4a0;font-weight:bold}.sell{background:#421e25;color:#ff7278;font-weight:bold}.poc{background:#3b3215;color:#ffdb61;font-weight:bold}.foot{margin-top:10px;color:#8491a4;font-size:9px;display:flex;justify-content:space-between;gap:10px}.note{margin-top:9px;border-top:1px solid #2c3444;padding-top:7px;color:#8f9db1;font-size:9px}@media print{body{background:#10131a}.page{padding:0}.card,table{break-inside:avoid}}
      </style></head><body><main class="page"><div class="top"><div><h1>EDGE TERMINAL</h1><div class="sub">ORDER FLOW FOOTPRINT MICRO-STRUCTURE &amp; CONFLUENCE AUDIT</div></div><div class="stamp"><b>ASSET: ${esc(getFootprintAssetName(asset))} | TF: ${esc(interval.toUpperCase())}</b><div>${esc(generatedAt)} (UK Time)</div><div>Provider: ${esc(source || "Unavailable")} · ${esc(status)}</div></div></div>
      <div class="cards"><section class="card"><h2>Pinned Candle Metadata</h2><div class="body"><span class="label">Time:</span> <b>${esc(pinned?.time)}</b> &nbsp;&nbsp; <span class="label">OHLC:</span> <b>${pinned ? `${fmt(pinned.open)} / ${fmt(pinned.high)} / ${fmt(pinned.low)} / ${fmt(pinned.close)}` : "—"}</b><br><span class="label">Total Vol:</span> <b>${(pinned?.totalBuy + pinned?.totalSell || 0).toLocaleString("en-US")}</b> &nbsp;&nbsp; <span class="label">Delta:</span> <b class="${(pinned?.delta || 0) < 0 ? "red" : "green"}">${(pinned?.delta || 0) > 0 ? "+" : ""}${pinned?.delta ?? 0} (${100 - buyPercent}% sell est.)</b><br><span class="label">POC Level:</span> <b class="gold">${poc === null ? "—" : "$" + fmt(poc)} (price proxy)</b><br><span class="label">Seq. Cumulative Delta:</span> <b class="${sequenceDelta < 0 ? "red" : "green"}">${sequenceDelta > 0 ? "+" : ""}${sequenceDelta}</b><br><span class="muted">(Sequence of ${reportBars.length} candles; estimated)</span></div></section>
      <section class="card"><h2>Imbalance &amp; Absorption Callouts</h2><div class="body">• <b>${divergence ? esc(divergence) : "No confirmed local delta divergence"}</b> on the pinned candle under the current estimated-data rule.<br>• <b>${imbalanceText}</b> price levels show a 3:1 diagonal buy/sell imbalance in the pinned candle (estimated).<br>• <span class="muted">Wick absorption is not confirmed by this candle-only feed.</span><br>• <span class="muted">Treat these as analytical estimates, not institutional trade prints.</span></div></section>
      <section class="card"><h2>Technical Confluence</h2><div class="body"><span class="label">Current price:</span> <b class="gold">${price === null ? "Unavailable" : "$" + fmt(price)}</b><br><span class="label">5-candle estimated delta:</span> <b class="${sequenceDelta < 0 ? "red" : "green"}">${sequenceDelta > 0 ? "+" : ""}${sequenceDelta}</b><br><span class="label">Estimated buy share:</span> <b>${buyPercent}%</b><br><span class="label">Bias:</span> <b class="${sequenceDelta < 0 ? "red" : "green"}">${sequenceDelta < 0 ? "SELLER LEAN (EST.)" : "BUYER LEAN (EST.)"}</b><br><span class="muted">RSI/MACD are omitted because this report uses the currently loaded candle window only.</span></div></section></div>
      <div class="tablewrap"><table><thead><tr><th>PRICE TICK ($)</th>${headers}</tr></thead><tbody>${reportRows}</tbody></table></div>
      <div class="foot"><span>Generated from the current Order Flow Footprint view · ${esc(source || "Market provider")}</span><span>Report time: ${esc(generatedAt)} UK</span></div><div class="note"><b>DATA TRANSPARENCY:</b> Buy/sell split, delta, price-level cells, and imbalances are candle-derived estimates. They are not exchange-reported bid/ask trades. True footprint delta requires trade-level data with aggressor-side classification. This report is informational, not financial advice.</div></main><script>window.onload=()=>setTimeout(()=>window.print(),350);</script></body></html>`);
    reportWindow.document.close();
  };

  return <section className={`ofp-shell ${expanded ? "ofp-expanded" : ""}`}>
    {getFootprintSymbol(asset) === "BTC/USD" && <div className="ofp-data-warning" role="status">BTC/USD · Showing BTC-specific broker candles and a candle-volume estimate. No verified BTC aggressor-side trade-print feed is connected, so bid/ask footprint, delta and absorption are estimates—not exchange trade flow.</div>}
    <div className="ofp-toolbar"><div className="ofp-left-tools"><span className="ofp-symbol">{getFootprintLabel(asset)}</span><span className="ofp-provider-control ofp-provider-fixed" aria-label="Market data provider"><span>DATA</span><b>{marketProvider === "exness" ? "Exness" : "cTrader"}</b></span><button type="button" className={`ofp-chip ofp-mode ${viewMode === "beginner" ? "selected" : ""}`} aria-pressed={viewMode === "beginner"} onClick={() => setViewMode("beginner")}><Activity size={12}/> Candles</button><button type="button" className={`ofp-chip ofp-pro ofp-mode ${viewMode === "pro" ? "selected" : ""}`} aria-pressed={viewMode === "pro"} onClick={() => setViewMode("pro")}>▰ Footprint</button><span className="ofp-chip ofp-time">◷ {updatedAt ? timeLabel(updatedAt) : "LIVE"}</span></div><div className="ofp-right-tools"><button onClick={() => { setZoom(100); requestAnimationFrame(() => scrollToLatest()); }}><RotateCcw size={13}/> RESET</button><button aria-label="Zoom out" onClick={() => changeZoom(Math.max(50, zoom - 10))}><ZoomOut size={13}/></button><b>{zoom}%</b><button aria-label="Zoom in" onClick={() => changeZoom(Math.min(200, zoom + 10))}><ZoomIn size={13}/></button><button className={`ofp-signals ${showSignals ? "active" : ""}`} onClick={() => setShowSignals(v => !v)}><Signal size={13}/> Signals</button><button onClick={exportPdf}><Download size={13}/> Export PDF</button><button aria-label="Help" title="Beginner order flow cheat sheet" onClick={() => setShowHelp(true)}><CircleHelp size={15}/></button><button aria-label="Settings" title="Core footprint indicators" aria-expanded={showSettings} className={showSettings ? "ofp-settings-button active" : "ofp-settings-button"} onClick={() => setShowSettings(v => !v)}><Settings size={15}/></button><button aria-label="Toggle full chart" onClick={() => setExpanded(v => !v)}><Expand size={15}/></button></div>
      {showSettings && <div className="ofp-settings-menu" role="group" aria-label="Core footprint indicators">
        <strong>CORE FOOTPRINT INDICATORS</strong>
        {([
          ["pocBox", "POC Box"], ["diagonalImbalances", "Diagonal Imbalances"],
          ["totalCandleVolume", "Total Candle Volume"], ["candleDelta", "Candle Delta"],
          ["deltaDivergence", "Delta Divergence (DIV)"], ["wickAbsorption", "Wick Absorption"],
          ["stackedImbalances", "Stacked Imbalances"], ["zeroPrints", "Zero Prints (Exhaustion)"],
          ["unfinishedAuctions", "Unfinished Auctions (*)"],
        ] as [keyof typeof indicators, string][]).map(([key, label]) => <label key={key}>
          <input type="checkbox" checked={indicators[key]} onChange={() => toggleIndicator(key)} />
          <span>{label}</span>
        </label>)}
        <small>Signals are estimated from candle data, not exchange-reported bid/ask trades.</small>
      </div>}
    </div>
    {showHelp && <div className="ofp-help-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowHelp(false); }}>
      <section className="ofp-help-modal" role="dialog" aria-modal="true" aria-labelledby="ofp-help-title">
        <header className="ofp-help-header"><div className="ofp-help-icon"><BookOpen size={22}/></div><div><h2 id="ofp-help-title">Beginner&apos;s Order Flow Cheat Sheet</h2><p>How to read footprints and interpret the current market auction</p></div><button type="button" aria-label="Close cheat sheet" onClick={() => setShowHelp(false)}><X size={22}/></button></header>
        <div className="ofp-help-content">
          <section className="ofp-help-routine"><h3>✧ THE 3-STEP BEGINNER ORDER FLOW ROUTINE</h3><div className="ofp-help-steps"><article><h4>1. Check CVD Gauge</h4><p>Compare estimated buying and selling activity across the visible candles. Positive delta suggests more estimated buying; negative delta suggests more estimated selling.</p></article><article><h4>2. Read Trade Context</h4><p>Review the signal banner, candle direction, delta and divergence together. No single indicator confirms a trade or guarantees the next move.</p></article><article><h4>3. Watch the POC</h4><p>The grey POC box marks the estimated highest-volume price row in each candle. Watch how price reacts if it returns to that level.</p></article></div></section>
          <h3 className="ofp-help-section-title">CORE CONCEPTS EXPLAINED</h3>
          <article className="ofp-help-concept"><b className="ofp-help-badge bidask">Bid|Ask</b><div><h4>Left (Red) vs Right (Green) <span>Inside Candle</span></h4><p><strong className="ofp-red">Left numbers (Bid):</strong> estimated sell-side activity. <strong className="ofp-green">Right numbers (Ask):</strong> estimated buy-side activity. These values are modelled from candle/provider data, not actual exchange trade prints.</p></div></article>
          <article className="ofp-help-concept"><b className="ofp-help-badge poc">POC</b><div><h4>Point of Control <span>High-volume estimate</span></h4><p>The POC box marks the estimated price row with the greatest modelled volume in that candle. It can be used as a reference for support, resistance or a retest, not as a guaranteed institutional level.</p></div></article>
          <article className="ofp-help-concept"><b className="ofp-help-badge div">DIV</b><div><h4>Candle Delta &amp; Divergence <span>Potential warning</span></h4><p><strong className="ofp-green">Delta</strong> is estimated buying minus estimated selling. <strong className="ofp-gold">Divergence</strong> appears when price makes a local high/low that estimated delta does not confirm — shown as a magenta dot on the delta histogram. It is a clue to investigate, not a standalone reversal signal.</p></div></article>
          <article className="ofp-help-concept"><b className="ofp-help-badge abs">ABS</b><div><h4>Wick Absorption <span>Possible rejection</span></h4><p>A long wick can indicate rejection of a price area. Candle-only data cannot prove that large market orders were absorbed by passive limit orders, so this marker is only an estimate.</p></div></article>
          <div className="ofp-help-disclaimer">DATA TRANSPARENCY: This version estimates bid/ask splits and order-flow signals from candle data and provider volume proxies. It does not contain exchange-reported aggressor-side trade data.</div>
        </div>
        <footer className="ofp-help-footer"><span>Current mode: <b>{viewMode === "pro" ? "Pro Mode" : "Beginner Mode"}</b></span><div><button type="button" onClick={() => { setViewMode("beginner"); setShowHelp(false); }}>✧ Switch to Beginner View</button><button type="button" className="primary" onClick={() => { setViewMode("pro"); setShowHelp(false); }}>▰ Switch to Pro View</button></div></footer>
      </section>
    </div>}
    <div className="ofp-metrics">
      <article><label>VISIBLE CVD <small>Est.</small></label><strong className={cvd < 0 ? "negative" : "positive"}>{cvd > 0 ? "+" : ""}{Math.round(cvd).toLocaleString("en-US")}</strong><span>A: {bars.reduce((s,b)=>s+b.totalBuy,0).toLocaleString("en-US")} &nbsp; B: {bars.reduce((s,b)=>s+b.totalSell,0).toLocaleString("en-US")}</span></article>
      <article><label>INSPECT VOLUME</label><strong>{volume.toLocaleString("en-US")}</strong><span>Provider volume proxy</span></article>
      <article><label>INSPECT DELTA</label><strong className={delta < 0 ? "negative" : "positive"}>{delta > 0 ? "+" : ""}{delta.toLocaleString("en-US")}</strong><span>{volume ? Math.round((current?.totalBuy || 0) / volume * 100) : 0}% Buy · estimated</span></article>
      <article><label>INSPECT POC</label><strong className="gold">{poc === null ? "—" : "$" + fmt(poc)}</strong><span>Current price proxy</span></article>
    </div>
    {showSignals && <div className="ofp-signalbar"><b className={delta < 0 ? "negative" : "positive"}>↘ {delta < 0 ? "SELLING PRESSURE (EST.)" : "BUYING PRESSURE (EST.)"}</b><span>Volume-at-price estimate</span><strong>{price === null ? "Price unavailable" : "$" + fmt(price)}</strong><small>{status === "live" ? `Source: ${source}` : "Waiting for verified live provider data"}</small></div>}
    {/* V2 — history status bar: outside the scroll area so it stays visible. */}
    <div className="ofp-history-bar"><span>Showing <b>{bars.length}</b> candle{bars.length === 1 ? "" : "s"}{historyInfo ? ` · API returned ${historyInfo.returned} of ${historyInfo.requested} requested` : ` · up to ${HISTORY_BARS}`} · {historyInfo ? `${dateTimeLabel(historyInfo.oldest)} – ${dateTimeLabel(historyInfo.newest)}` : "scroll / drag left for older history"}</span><span className={followLatest ? "ofp-follow on" : "ofp-follow"}>{followLatest ? "Following latest" : "Paused — you scrolled into history"}</span>{!followLatest && <button type="button" onClick={scrollToLatest}>Jump to latest →</button>}</div>
    {/* V2 — ONE shared scroll container for chart + strip + histogram.
        One inner width, one candle width, one 46px left gutter and one
        62px right axis column, so every strip/histogram column sits
        exactly under its candle at any zoom or scroll position. */}
    <div ref={chartWrapRef} className="ofp-scroll" onScroll={onScroll} onPointerDown={onChartPointerDown} onPointerMove={onChartPointerMove} onPointerUp={onChartPointerUp} onPointerCancel={onChartPointerUp}>
      <div className="ofp-scroll-inner" style={{ width: `${innerWidth}px`, "--ofp-candle-width": `${candleWidth}px` } as React.CSSProperties & { "--ofp-candle-width": string }}>
      <div className="ofp-chart" style={{ height: `${600 * zoom / 100}px`, "--ofp-zoom": zoomFactor } as React.CSSProperties & { "--ofp-zoom": number }}>
        <div className="ofp-chart-gutter" style={{ width: `${LABEL_WIDTH}px` }} />
        <div className="ofp-grid">{priceLevels.map((p,i)=><div key={i} className="ofp-gridline" style={{ top: `${i/(rows-1)*100}%` }} />)}
          {bars.length ? bars.map((bar, bi) => {
            const candleTop = Math.max(0, (maxPrice - bar.high) / range * 100);
            const candleHeight = Math.max(0.35, (bar.high - bar.low) / range * 100);
            const bodyTop = (maxPrice - Math.max(bar.open, bar.close)) / range * 100;
            const bodyHeight = Math.max(0.35, Math.abs(bar.close - bar.open) / range * 100);
            const bullish = bar.close >= bar.open;
            const chartHeightPx = 600 * zoom / 100;
            const candleTopPx = (maxPrice - bar.high) / range * chartHeightPx;
            const candleRangePx = Math.max(1, (bar.high - bar.low) / range * chartHeightPx);
            // A narrow candle cannot physically fit 12 readable text rows.
            // Aggregate adjacent modelled price rows until each displayed row
            // has ~22px of vertical room (min 3 rows / 66px). All 12 source rows are retained in
            // the aggregation and in the row tooltip; totals and POC survive.
            const minFootprintRowPx = 22;
            // V2 readability: at least 3 rows of 22px (66px min height) even
            // for a $2-10 candle, so short candles never collapse to a single
            // 16px row. The footprint is centred on the candle's true range
            // and clamped inside the chart; it therefore extends beyond the
            // candle's high-low on very short candles — readability over
            // exact price placement for those rows.
            const displayRowCount = Math.max(3, Math.min(rows, Math.floor(candleRangePx / minFootprintRowPx)));
            const footprintHeightPx = Math.max(candleRangePx, displayRowCount * minFootprintRowPx, 66);
            const footprintTopPx = Math.max(0, Math.min(chartHeightPx - footprintHeightPx, candleTopPx - (footprintHeightPx - candleRangePx) / 2));
            const displayLevels = Array.from({ length: displayRowCount }, (_, groupIndex) => {
              const from = Math.floor(groupIndex * rows / displayRowCount);
              const to = Math.max(from + 1, Math.floor((groupIndex + 1) * rows / displayRowCount));
              const members = bar.levels.slice(from, to);
              const sell = members.reduce((sum, level) => sum + level.sell, 0);
              const buy = members.reduce((sum, level) => sum + level.buy, 0);
              const containsPoc = bar.pocRowIndex >= from && bar.pocRowIndex < to;
              const details = members.map((level, offset) => `${from + offset + 1}: ${level.sell.toLocaleString("en-US")}/${level.buy.toLocaleString("en-US")}`).join(" · ");
              return { sell, buy, isPoc: containsPoc, details, from, to };
            });
            // V2: flex child, fixed width from the shared candleWidth —
            // no more absolute left % (that is what drifted from the strip).
            return <div className="ofp-bar-column" key={`${bar.time}-${bi}`}>
              {viewMode === "beginner" ? <>
                <div className="ofp-candle-wick ofp-beginner-wick" style={{ top: `${candleTop}%`, height: `${candleHeight}%`, background: bullish ? "#20ad65" : "#e14c53" }} />
                <div className={`ofp-beginner-body ${bullish ? "up" : "down"}`} style={{ top: `${bodyTop}%`, height: `${bodyHeight}%` }} />
                <div className="ofp-beginner-poc" style={{ top: `${(maxPrice - (bar.high - (bar.high - bar.low) * 0.5)) / range * 100}%` }} title="Estimated point of control">POC</div>
              </> : (
                <>
                  {/* Pro candle uses the real OHLC geometry: a thin neutral
                      wick from high to low, plus a red/green body from open
                      to close. The body no longer incorrectly spans high-low. */}
                  <div className="ofp-candle-wick ofp-solid-wick" style={{ top: `${candleTop}%`, height: `${candleHeight}%` }} />
                  <div className={`ofp-solid-body ${bullish ? "up" : "down"}`} style={{ top: `${bodyTop}%`, height: `${bodyHeight}%` }} title={bullish ? "Bullish candle (close >= open, est.)" : "Bearish candle (close < open, est.)"} />
                </>
              )}
              {viewMode === "pro" && <div className="ofp-footprint-levels" style={{ top: `${footprintTopPx}px`, height: `${footprintHeightPx}px` }}>{displayLevels.map((level, ri) => {
                const sellImbalance = indicators.diagonalImbalances && level.sell >= Math.max(1, level.buy) * 1.5;
                const buyImbalance = indicators.diagonalImbalances && level.buy >= Math.max(1, level.sell) * 1.5;
                const isPocRow = indicators.pocBox && level.isPoc;
                return <div key={ri} className={`ofp-level ${isPocRow ? "poc-level" : ""} ${buyImbalance ? "buy-heavy" : sellImbalance ? "sell-heavy" : ""}`} title={`Aggregated price rows ${level.from + 1}–${level.to} · bid ${level.sell.toLocaleString("en-US")} · ask ${level.buy.toLocaleString("en-US")} · source rows: ${level.details}`}>
                  <span className={sellImbalance ? "imbalance-sell" : ""}>{level.sell.toLocaleString("en-US")}</span>
                  <span className={buyImbalance ? "imbalance-buy" : ""}>{level.buy.toLocaleString("en-US")}</span>
                </div>;
              })}</div>}
              {/* REDESIGN: volume/delta moved to the stats strip below the
                  chart. Only the small markers (absorption / zero print /
                  unfinished auction) stay here. */}
              <div className="ofp-bar-stats">{indicators.wickAbsorption && (bar.high - Math.max(bar.open,bar.close) > (bar.high-bar.low)*0.35 || Math.min(bar.open,bar.close)-bar.low > (bar.high-bar.low)*0.35) && <em title="Possible wick absorption (estimated)">✦</em>}{indicators.zeroPrints && bar.levels.some(level => level.sell === 0 || level.buy === 0) && <i title="Possible zero print (estimated)">Z</i>}{indicators.unfinishedAuctions && (bar.close === bar.high || bar.close === bar.low) && <u title="Possible unfinished auction (estimated)">*</u>}</div>
              <div className="ofp-bar-time">{bar.time}</div>
            </div>;
          }) : <div className="ofp-empty">{status === "loading" ? "Loading market candles…" : "No verified live candles available. Check the market-data provider configuration."}</div>}
        </div>
        {/* V2: price axis is a flex sibling inside the chart (sticky-width
            column, same 62px as the strip/histogram spacer), not an
            absolutely-positioned overlay — so it can never cover a candle. */}
        <div className="ofp-price-axis" style={{ width: `${AXIS_WIDTH}px` }}>{priceLevels.map((p,i)=><div key={i} style={{ top: `${i/(rows-1)*100}%` }}>${fmt(p)}</div>)}</div>
      </div>
    {/* V2: stats strip + delta histogram now live INSIDE the shared
        scroll container (see above) and each row is a flex row with the
        same layout as the chart: 46px label + N fixed-width candle
        columns + 62px spacer. Same candleWidth, same pitch — a column
        cannot drift away from its candle.
        Rows: total volume / delta / largest level-delta /
        smallest level-delta / delta %. Magenta = largest |delta|.
        V2 sign fix: fmtSigned() — never "+-", and Δ MIN shows "+267"
        when every level delta is positive. */}
    {bars.length > 0 && <>
      <div className="ofp-stats-strip">
        <div className="ofp-stat-row"><span className="ofp-stat-label">VOL</span>{bars.map((bar, bi) => <span key={`v-${bi}`} className="ofp-stat-cell ofp-stat-vol">{indicators.totalCandleVolume ? (bar.totalBuy + bar.totalSell).toLocaleString("en-US") : "—"}</span>)}<span className="ofp-stat-spacer" /></div>
        <div className="ofp-stat-row"><span className="ofp-stat-label">Δ</span>{bars.map((bar, bi) => <span key={`d-${bi}`} className={`ofp-stat-cell ofp-stat-delta ${bar.delta < 0 ? "negative" : "positive"} ${isExtremeDelta(bar) ? "ofp-stat-extreme" : ""}`}>{indicators.candleDelta ? fmtSigned(bar.delta) : "—"}</span>)}<span className="ofp-stat-spacer" /></div>
        <div className="ofp-stat-row"><span className="ofp-stat-label">Δ MAX</span>{bars.map((bar, bi) => <span key={`mx-${bi}`} className="ofp-stat-cell ofp-stat-max">{fmtSigned(bar.maxLevelDelta)}</span>)}<span className="ofp-stat-spacer" /></div>
        <div className="ofp-stat-row"><span className="ofp-stat-label">Δ MIN</span>{bars.map((bar, bi) => <span key={`mn-${bi}`} className="ofp-stat-cell ofp-stat-min">{fmtSigned(bar.minLevelDelta)}</span>)}<span className="ofp-stat-spacer" /></div>
        <div className="ofp-stat-row"><span className="ofp-stat-label">Δ %</span>{bars.map((bar, bi) => <span key={`p-${bi}`} className={`ofp-stat-cell ofp-stat-pct ${bar.deltaPct < 0 ? "negative" : "positive"}`}>{fmtSignedPct(bar.deltaPct)}</span>)}<span className="ofp-stat-spacer" /></div>
      </div>
      <div className="ofp-delta-hist">
        <div className="ofp-hist-row"><span className="ofp-stat-label">Δ HIST</span>
        {bars.map((bar, bi) => {
          const divergence = indicators.deltaDivergence ? divergenceForBar(bi) : null;
          const barH = Math.max(4, Math.abs(bar.delta) / maxAbsDelta * 100);
          const wickH = Math.max(2, (bar.maxLevelDelta - bar.minLevelDelta) / maxLevelDeltaRange * 100);
          const wickBottom = Math.max(0, (barH - wickH) / 2);
          return <div key={`h-${bi}`} className="ofp-hist-col" title={`${bar.time} · Vol ${(bar.totalBuy + bar.totalSell).toLocaleString("en-US")} · Δ ${fmtSigned(bar.delta)}${divergence ? ` · ${divergence}` : ""}`}>
            {divergence && <span className={`ofp-div-dot ${divergence === "Bullish DIV" ? "below" : "above"}`} title={`${divergence}: price extreme is not confirmed by estimated delta`}>●</span>}
            <span className="ofp-hist-wick" style={{ height: `${wickH}%`, bottom: `${wickBottom}%` }} />
            <div className={`ofp-hist-bar ${bar.delta >= 0 ? "up" : "down"} ${isExtremeDelta(bar) ? "extreme" : ""}`} style={{ height: `${barH}%` }} />
          </div>;
        })}
        <span className="ofp-hist-spacer" /></div>
      </div>
      <p className="ofp-hist-caption">Δ histogram · magenta bar = largest |Δ| in view · <span className="ofp-div-dot-inline">●</span> = delta divergence (estimated) · All bid/ask, delta and POC values are candle-derived estimates, not exchange trade prints.</p>
    </>}
  </div>
</div>
    <section className="ofp-absorption-panel" aria-label="Absorption candidates">
      <div className="ofp-absorption-heading"><div><span>TRADE-PRINT ANALYTICS</span><h3>Absorption Candidates</h3></div><b>{absorptionStatus === "loading" ? "LOADING" : absorptionStatus === "error" ? "UNAVAILABLE" : `${absorptionCandidates.length} FOUND`}</b></div>
      <p className="ofp-absorption-disclaimer">Heuristic candidates from stored trade prints. These are separate from the candle-derived footprint above and do not confirm hidden or institutional orders.</p>
      {absorptionStatus === "error" ? <p className="ofp-absorption-empty">Absorption data could not be loaded. Check the stored-trade API.</p> : absorptionStatus === "loading" ? <p className="ofp-absorption-empty">Loading stored trade-print candidates…</p> : absorptionCandidates.length === 0 ? <p className="ofp-absorption-empty">No absorption candidates in the available stored-trade window.</p> : <div className="ofp-absorption-list">{absorptionCandidates.slice(0, 12).map((candidate, index) => <article key={`${candidate.timestamp}-${candidate.price}-${index}`} className={candidate.type === "buy-absorption" ? "buy" : "sell"}><div><b>{candidate.type === "buy-absorption" ? "BUY ABSORPTION" : "SELL ABSORPTION"}</b><span className={`strength ${candidate.strength}`}>{candidate.strength.toUpperCase()}</span></div><strong>{fmt(candidate.price, 2)}</strong><small>{new Date(candidate.timestamp).toLocaleString()} · Aggressor {candidate.aggressorSide} {fmt(candidate.aggressorVolume, 0)} · Follow-through {candidate.followThroughTicks} ticks</small><p>{candidate.evidence}</p></article>)}</div>}
      {absorptionNote && <small className="ofp-absorption-source">{absorptionNote}</small>}
    </section>
    <div className="ofp-data-note">DATA TRANSPARENCY: The cells and buy/sell split are <b>candle-derived estimates</b>, not exchange-reported bid/ask volume. True footprint delta requires trade-level aggressor-side data. {source && `Provider: ${source}.`}</div>
    <button className="ofp-legend-toggle" onClick={() => setLegend(v => !v)}><b>Order Flow Footprint Legend &amp; Indicators</b><span>Estimated view · {source || "Market feed"}</span><ChevronDown size={16}/></button>
    {legend && <div className="ofp-legend"><span><i className="buy"></i> Relative buy-side estimate</span><span><i className="sell"></i> Relative sell-side estimate</span><span><i className="poc"></i> POC — highest-volume row (est.)</span><p>Numbers are modelled from candle direction and provider volume/tick-volume proxies; they are not real bid × ask prints, and should not be used as verified order-flow signals.</p></div>}
  </section>;
}
