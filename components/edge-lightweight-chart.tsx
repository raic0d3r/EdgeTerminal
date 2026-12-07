"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { auth, onAuthStateChanged, getIdToken } from "@/lib/auth-client";

type Candle = { time: string; open: number; high: number; low: number; close: number; volume?: number | null };
type Indicator = { id: string; name: string; kind: "ema" | "sma" | "zigzag"; period: number; color: string };
type FvgSettings = { enabled: boolean; filter: "FVG Only" | "BAG Only" | "Both"; minGap: number; extendRight: boolean };
type FvgZone = { id: string; direction: "bull" | "bear"; start: number; top: number; bottom: number; label: string };
type DrawTool = "cursor" | "trend" | "horizontal" | "vertical" | "label" | "fib" | "fib-extension" | "long-position" | "short-position" | "position-forecast" | "bars-pattern" | "ghost-feed" | "sector" | "anchored-vwap" | "fixed-range-volume" | "anchored-volume" | "price-range" | "date-range" | "date-price-range" | "brush" | "highlighter" | "arrow-marker" | "arrow" | "arrow-up" | "arrow-down" | "rectangle" | "rotated-rectangle" | "path" | "circle" | "ellipse" | "polyline" | "triangle" | "arc" | "curve" | "double-curve";
type ChartModule = {
  createChart: (el: HTMLElement, options: Record<string, unknown>) => any;
  CandlestickSeries: any; BarSeries: any; LineSeries: any; HistogramSeries: any;
  ColorType: any; CrosshairMode: any;
};

function toEpoch(value: string): number {
  const n = Date.parse(value);
  return Number.isFinite(n) ? Math.floor(n / 1000) : 0;
}
function movingAverage(rows: Candle[], period: number, exponential: boolean) {
  const values: Array<{ time: number; value: number }> = [];
  if (rows.length < period) return values;
  if (!exponential) {
    let sum = 0;
    rows.forEach((row, i) => {
      sum += row.close;
      if (i >= period) sum -= rows[i - period].close;
      if (i >= period - 1) values.push({ time: toEpoch(row.time), value: sum / period });
    });
  } else {
    const alpha = 2 / (period + 1);
    let prev = rows.slice(0, period).reduce((a, b) => a + b.close, 0) / period;
    values.push({ time: toEpoch(rows[period - 1].time), value: prev });
    for (let i = period; i < rows.length; i++) {
      prev = rows[i].close * alpha + prev * (1 - alpha);
      values.push({ time: toEpoch(rows[i].time), value: prev });
    }
  }
  return values;
}

function zigZagPoints(rows: Candle[], depth = 12, deviationPercent = 0.5) {
  if (rows.length < depth * 2 + 1) return [] as Array<{ time: number; value: number }>;
  const pivots: Array<{ index: number; price: number; type: "high" | "low" }> = [];
  for (let i = depth; i < rows.length - depth; i++) {
    let isHigh = true;
    let isLow = true;
    for (let j = i - depth; j <= i + depth; j++) {
      if (j === i) continue;
      if (rows[j].high > rows[i].high) isHigh = false;
      if (rows[j].low < rows[i].low) isLow = false;
      if (!isHigh && !isLow) break;
    }
    if (!isHigh && !isLow) continue;
    const candidates = [
      ...(isHigh ? [{ index: i, price: rows[i].high, type: "high" as const }] : []),
      ...(isLow ? [{ index: i, price: rows[i].low, type: "low" as const }] : []),
    ];
    for (const candidate of candidates) {
      const last = pivots[pivots.length - 1];
      if (!last) { pivots.push(candidate); continue; }
      if (candidate.type === last.type) {
        if ((candidate.type === "high" && candidate.price > last.price) || (candidate.type === "low" && candidate.price < last.price)) pivots[pivots.length - 1] = candidate;
        continue;
      }
      const change = Math.abs(candidate.price - last.price) / Math.max(Math.abs(last.price), 1e-9) * 100;
      if (change >= deviationPercent) pivots.push(candidate);
    }
  }
  return pivots.map(p => ({ time: toEpoch(rows[p.index].time), value: p.price })).filter(p => p.time > 0);
}

export default function EdgeLightweightChart({
  symbol, chartPosition = 1, interval, candles, indicators, fvgSettings = { enabled: false, filter: "FVG Only", minGap: 0, extendRight: true }, livePrice, quoteMode, drawingTool = "cursor", clearDrawingsVersion = 0, onChartType, onIntervalChange, toolbarControls, toolbarActions, globalDrawingsLocked = false, drawingsVisible = true,
}: {
  symbol: string; chartPosition?: number; interval: string; candles: Candle[]; indicators: Indicator[]; fvgSettings?: FvgSettings;
  livePrice: number | null; quoteMode: string; drawingTool?: DrawTool; clearDrawingsVersion?: number; onChartType?: (type: string) => void; onIntervalChange?: (value: string) => void; toolbarControls?: ReactNode; toolbarActions?: ReactNode; globalDrawingsLocked?: boolean; drawingsVisible?: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  type Drawing = { id: number; tool: Exclude<DrawTool, "cursor">; points?: Array<{ time: any; price: number }>; t1: any; p1: number; t2: any; p2: number; t3?: any; p3?: number; text?: string; locked?: boolean };
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  // Keep drawings per instrument, not per timeframe: TradingView-style drawings
  // remain visible when the user switches intervals or the chart remounts.
  const drawingsStorageKey = `edge-terminal-chart-drawings:${symbol}${chartPosition === 1 ? "" : `:chart:${chartPosition}`}`;
  const cloudSyncRef = useRef<{ uid: string | null; ready: boolean }>({ uid: null, ready: false });
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const undoStackRef = useRef<Drawing[][]>([]);
  const redoStackRef = useRef<Drawing[][]>([]);
  const drawingsRef = useRef<Drawing[]>([]);
  drawingsRef.current = drawings;
  function recordDrawingChange(next: Drawing[]) {
    undoStackRef.current = [...undoStackRef.current, drawingsRef.current.map(d => ({ ...d }))].slice(-100);
    redoStackRef.current = [];
    setCanUndo(true); setCanRedo(false);
    drawingsRef.current = next;
    setDrawings(next);
  }
  function undoDrawing() {
    const previous = undoStackRef.current.pop();
    if (!previous) return;
    redoStackRef.current = [...redoStackRef.current, drawingsRef.current.map(d => ({ ...d }))].slice(-100);
    drawingsRef.current = previous; setDrawings(previous);
    setCanUndo(undoStackRef.current.length > 0); setCanRedo(true); setSelectedDrawing(null);
  }
  function redoDrawing() {
    const next = redoStackRef.current.pop();
    if (!next) return;
    undoStackRef.current = [...undoStackRef.current, drawingsRef.current.map(d => ({ ...d }))].slice(-100);
    drawingsRef.current = next; setDrawings(next);
    setCanUndo(true); setCanRedo(redoStackRef.current.length > 0); setSelectedDrawing(null);
  }
  const [selectedDrawing, setSelectedDrawing] = useState<number | null>(null);
  const dragDrawingRef = useRef<{ id: number; startX: number; startY: number; handle?: "start" | "end" | null; original: any } | null>(null);
  const [draft, setDraft] = useState<{ tool: Exclude<DrawTool, "cursor" | "label">; points?: Array<{ time: any; price: number }>; t1: any; p1: number; t2: any; p2: number; t3?: any; p3?: number; locked?: boolean; text?: string } | null>(null);
  const [drawVersion, setDrawVersion] = useState(0);
  const [fibStep, setFibStep] = useState(0);
  const chartRef = useRef<any>(null);
  const candleSeriesRef = useRef<any>(null);
  const volumeSeriesRef = useRef<any>(null);
  const indicatorSeriesRef = useRef<Map<string, any>>(new Map());
  const drawingPriceLinesRef = useRef<Array<{ series: any; line: any }>>([]);
  const [module, setModule] = useState<ChartModule | null>(null);
  const [chartType, setChartType] = useState<"candles" | "bars" | "line">("candles");
  const [timeframeOpen, setTimeframeOpen] = useState(false);
  const [ohlc, setOhlc] = useState<Candle | null>(null);
  const [loadError, setLoadError] = useState("");
  const digits = symbol === "BTC/USD" ? 1 : 2;
  const drawingMode = drawingTool !== "cursor";

  useEffect(() => {
    let alive = true;
    let loadVersion = 0;

    cloudSyncRef.current = { uid: null, ready: false };

    let localDrawings: Drawing[] = [];
    try {
      const raw = window.localStorage.getItem(drawingsStorageKey);
      const saved = raw ? JSON.parse(raw) : [];
      localDrawings = Array.isArray(saved) ? saved : [];
    } catch {
      localDrawings = [];
    }

    drawingsRef.current = localDrawings;
    setDrawings(localDrawings);
    undoStackRef.current = [];
    redoStackRef.current = [];
    setCanUndo(false);
    setCanRedo(false);
    setSelectedDrawing(null);

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!alive) return;

      const version = ++loadVersion;

      if (!user) {
        cloudSyncRef.current = { uid: null, ready: false };
        drawingsRef.current = [];
        setDrawings([]);
        return;
      }

      const uid = user.uid;
      cloudSyncRef.current = { uid, ready: false };

      void (async () => {
        try {
          const token = await getIdToken(user);
          const response = await fetch(
            `/api/chart-drawings?symbol=${encodeURIComponent(symbol)}&chartPosition=${chartPosition}`,
            {
              headers: { Authorization: `Bearer ${token}` },
              cache: "no-store"
            }
          );

          if (!response.ok) {
            throw new Error(`Drawing read failed: ${response.status}`);
          }

          const data = await response.json();
          if (!alive || version !== loadVersion) return;

          const ownerKey = `${drawingsStorageKey}:owner`;

          if (Array.isArray(data.drawings)) {
            const restored = data.drawings as Drawing[];
            window.localStorage.setItem(drawingsStorageKey, JSON.stringify(restored));
            window.localStorage.setItem(ownerKey, uid);
            drawingsRef.current = restored;
            setDrawings(restored);
            cloudSyncRef.current = { uid, ready: true };
            return;
          }

          if (data.drawings !== null) {
            throw new Error("Unexpected chart drawings response.");
          }

          // No cloud snapshot exists. Migrate local drawings only
          // when they are not marked as belonging to another user.
          const previousOwner = window.localStorage.getItem(ownerKey);
          const migrationDrawings =
            previousOwner === null || previousOwner === uid ? localDrawings : [];

          window.localStorage.setItem(ownerKey, uid);
          drawingsRef.current = migrationDrawings;
          setDrawings(migrationDrawings);

          if (migrationDrawings.length > 0) {
            const saveResponse = await fetch("/api/chart-drawings", {
              method: "PATCH",
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ symbol, chartPosition, drawings: migrationDrawings }),
            });

            if (!saveResponse.ok) {
              throw new Error(`Drawing migration failed: ${saveResponse.status}`);
            }
          }

          if (!alive || version !== loadVersion) return;
          cloudSyncRef.current = { uid, ready: true };
        } catch (error) {
          console.error("Chart drawing cloud sync failed:", error);
        }
      })();
    });

    return () => {
      alive = false;
      unsubscribe();
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [drawingsStorageKey, symbol, chartPosition]);

  useEffect(() => {
    const sync = cloudSyncRef.current;
    if (!sync.uid || !sync.ready) return;

    const uid = sync.uid;
    const snapshot = drawings;

    try {
      window.localStorage.setItem(drawingsStorageKey, JSON.stringify(snapshot));
    } catch {
      // Local storage may be unavailable or full.
    }

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

    saveTimerRef.current = setTimeout(() => {
      void (async () => {
        try {
          const user = auth.currentUser;
          if (!user || user.uid !== uid) return;
          if (cloudSyncRef.current.uid !== uid || !cloudSyncRef.current.ready) return;

          const token = await getIdToken(user);
          const response = await fetch("/api/chart-drawings", {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ symbol, chartPosition, drawings: snapshot }),
          });

          if (!response.ok) {
            console.error("Could not save chart drawings:", response.status);
          }
        } catch (error) {
          console.error("Chart drawing save failed:", error);
        }
      })();
    }, 1000);

  }, [drawings, drawingsStorageKey, symbol, chartPosition]);

  useEffect(() => {
    if (drawingsRef.current.length) recordDrawingChange([]);
    setDraft(null); setSelectedDrawing(null);
  // A clear action is represented by the version counter.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearDrawingsVersion]);
  useEffect(() => {
    const current = drawingsRef.current;
    if (current.some(d => Boolean(d.locked) !== globalDrawingsLocked)) {
      recordDrawingChange(current.map(d => ({ ...d, locked: globalDrawingsLocked })));
      setSelectedDrawing(null);
      dragDrawingRef.current = null;
    }
  }, [globalDrawingsLocked]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(target?.tagName || "")) return;
      if (event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redoDrawing(); else undoDrawing();
      } else if (event.key.toLowerCase() === "y") { event.preventDefault(); redoDrawing(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function drawingPoint(event: React.PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    const chart = chartRef.current;
    const series = candleSeriesRef.current;
    if (!chart || !series) return null;
    const time = chart.timeScale().coordinateToTime(px);
    const price = series.coordinateToPrice(py);
    return time != null && price != null && Number.isFinite(Number(price)) ? { time, price: Number(price) } : null;
  }

  function startDrawing(event: React.PointerEvent<SVGSVGElement>) {
    if (drawingTool === "cursor") {
      // Resolve the nearest drawing element: SVG clicks can land on nested text,
      // groups, or transparent hit areas rather than the visible line itself.
      const target = event.target as Element;
      const hit = target.closest?.("[data-drawing-id]") as SVGElement | null;
      const rawId = hit?.getAttribute("data-drawing-id");
      const id = rawId == null ? NaN : Number(rawId);
      const handle = target.closest?.("[data-drawing-handle]")?.getAttribute("data-drawing-handle") as "start" | "end" | null;
      if (!Number.isFinite(id)) { setSelectedDrawing(null); dragDrawingRef.current = null; return; }
      const item = drawings.find(d => d.id === id);
      if (!item) return;
      setSelectedDrawing(id);
      if (item.locked) return;
      const point = drawingPoint(event);
      if (!point) return;
      event.preventDefault();
      event.stopPropagation();
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch {}
      dragDrawingRef.current = { id, startX: event.clientX, startY: event.clientY, handle, original: { ...item, point } };
      return;
    }
    const point = drawingPoint(event);
    if (!point) return;
    if (drawingTool === "label") {
      const text = window.prompt("Enter chart label:", "Label");
      if (text?.trim()) recordDrawingChange([...drawingsRef.current, { id: Date.now(), tool: "label", t1: point.time, p1: point.price, t2: point.time, p2: point.price, text: text.trim() }]);
      return;
    }
    const tool = drawingTool as Exclude<typeof drawingTool, "cursor" | "label">;
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelectedDrawing(null);
    if (tool === "fib-extension" && draft?.tool === "fib-extension") {
      if (fibStep === 1) { setDraft(current => current ? { ...current, t2: point.time, p2: point.price } : null); setFibStep(2); }
      else if (fibStep === 2) { setDraft(current => current ? { ...current, t3: point.time, p3: point.price } : null); setFibStep(3); }
      return;
    }
    if (tool === "anchored-volume") {
      const last = cleanCandles.at(-1);
      const endTime = last ? last.epoch : point.time;
      recordDrawingChange([...drawingsRef.current, { id: Date.now(), tool, t1: point.time, p1: point.price, t2: endTime, p2: last?.close ?? point.price }]);
      return;
    }
    setDraft({ tool, t1: point.time, p1: point.price, t2: point.time, p2: point.price, ...(tool === "brush" || tool === "highlighter" ? { points: [point] } : {}) });
    if (tool === "fib-extension") setFibStep(1);
  }
  function moveDrawing(event: React.PointerEvent<SVGSVGElement>) {
    const drag = dragDrawingRef.current;
    if (drag) {
      const point = drawingPoint(event);
      if (!point) return;
      const original = drag.original;
      const deltaPrice = point.price - original.point.price;
      const timeScale = chartRef.current?.timeScale();
      const startX = timeScale?.timeToCoordinate(original.t1);
      const currentX = timeScale?.timeToCoordinate(point.time);
      const shift = startX != null && currentX != null ? currentX - startX : 0;
      const shiftedTime = (value: any) => {
        const x = timeScale?.timeToCoordinate(value);
        return x == null ? value : (timeScale.coordinateToTime(x + shift) ?? value);
      };
      setDrawings(current => { const next = current.map(d => {
        if (d.id !== drag.id) return d;
        if (drag.handle === "start") return { ...d, t1: point.time, p1: point.price };
        if (drag.handle === "end") return { ...d, t2: point.time, p2: point.price };
        return d.tool === "horizontal" ? { ...d, p1: d.p1 + deltaPrice, p2: d.p2 + deltaPrice } : d.tool === "vertical" ? { ...d, t1: shiftedTime(d.t1), t2: shiftedTime(d.t2) } : { ...d, t1: shiftedTime(d.t1), t2: shiftedTime(d.t2), ...(d.t3 != null ? { t3: shiftedTime(d.t3), p3: (d.p3 ?? 0) + deltaPrice } : {}), p1: d.p1 + deltaPrice, p2: d.p2 + deltaPrice };
      }); drawingsRef.current = next; return next; });
      dragDrawingRef.current = { ...drag, original: { ...original, point } };
      return;
    }
    if (!draft) return;
    const point = drawingPoint(event);
    if (point) setDraft(current => current ? (current.tool === "brush" || current.tool === "highlighter") ? { ...current, t2: point.time, p2: point.price, points: [...(current.points || []), point] } : current.tool === "fib-extension" && fibStep === 3 ? { ...current, t3: point.time, p3: point.price } : { ...current, t2: point.time, p2: point.price } : null);
  }
  function finishDrawing() {
    if (dragDrawingRef.current) {
      const drag = dragDrawingRef.current;
      dragDrawingRef.current = null;
      const { point: _point, ...before } = drag.original;
      // Commit the entire drag as one undo step, regardless of pointer-move count.
      undoStackRef.current = [...undoStackRef.current, drawingsRef.current.map(d => d.id === drag.id ? { ...before } as Drawing : { ...d })].slice(-100);
      redoStackRef.current = []; setCanUndo(true); setCanRedo(false);
      return;
    }
    if (!draft) return;
    if (draft.tool === "fib-extension" && fibStep < 3) return;
    recordDrawingChange([...drawingsRef.current, { ...draft, id: Date.now() }]);
    setDraft(null);
    setFibStep(0);
  }
  function drawingCoordinates(item: { tool: Exclude<DrawTool, "cursor">; points?: Array<{ time: any; price: number }>; t1: any; p1: number; t2: any; p2: number; t3?: any; p3?: number }) {
    const chart = chartRef.current;
    const series = candleSeriesRef.current;
    if (!chart || !series) return null;
    const timeScale = chart.timeScale();
    const x1 = timeScale.timeToCoordinate(item.t1);
    const x2 = timeScale.timeToCoordinate(item.t2);
    const y1 = series.priceToCoordinate(item.p1);
    const y2 = series.priceToCoordinate(item.p2);
    const x3 = item.t3 != null ? timeScale.timeToCoordinate(item.t3) : null;
    const y3 = item.p3 != null ? series.priceToCoordinate(item.p3) : null;
    if (x1 == null || x2 == null || y1 == null || y2 == null) return null;
    return { x1, x2, y1, y2, x3, y3 };
  }

  useEffect(() => {
    let alive = true;
    // Load the open-source TradingView Lightweight Charts runtime without
    // bundling a second copy into the Next.js server build.
    const importer = new Function("url", "return import(url)") as (url: string) => Promise<ChartModule>;
    importer("https://cdn.jsdelivr.net/npm/lightweight-charts@5.0.8/+esm")
      .then((m) => { if (alive) { setModule(m); setLoadError(""); } })
      .catch(() => { if (alive) setLoadError("Chart engine could not load. Check browser access to jsDelivr and refresh."); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!module || !hostRef.current) return;
    const el = hostRef.current;
    const chart = module.createChart(el, {
      width: el.clientWidth || 900,
      height: el.clientHeight || 480,
      layout: { background: { type: module.ColorType.Solid, color: "#050607" }, textColor: "#b8c0cc", fontFamily: "Arial, sans-serif", fontSize: 12 },
      grid: { vertLines: { color: "rgba(130,140,155,.14)", style: 1 }, horzLines: { color: "rgba(130,140,155,.18)", style: 1 } },
      crosshair: { mode: module.CrosshairMode.Normal, vertLine: { color: "#8b95a5", width: 1, style: 2, labelBackgroundColor: "#303743" }, horzLine: { color: "#8b95a5", width: 1, style: 2, labelBackgroundColor: "#303743" } },
      rightPriceScale: { visible: true, borderColor: "#30343d", scaleMargins: { top: 0.08, bottom: 0.2 }, entireTextOnly: true },
      timeScale: { visible: true, borderColor: "#30343d", timeVisible: true, secondsVisible: false, rightOffset: 8, barSpacing: 8, minBarSpacing: 2, fixLeftEdge: false, fixRightEdge: false },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
      handleScale: { axisPressedMouseMove: { time: true, price: true }, mouseWheel: true, pinch: true, axisDoubleClickReset: true },
      localization: { priceFormatter: (price: number) => price.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits }) },
    });
    chartRef.current = chart;
    chart.timeScale().subscribeVisibleLogicalRangeChange(() => setDrawVersion(v => v + 1));
    setDrawVersion(v => v + 1);
    const candleSeries = chart.addSeries(module.CandlestickSeries, {
      upColor: "#089981", downColor: "#f23645", borderUpColor: "#089981", borderDownColor: "#f23645",
      wickUpColor: "#089981", wickDownColor: "#f23645", priceLineVisible: true, lastValueVisible: true,
    });
    const volumeSeries = chart.addSeries(module.HistogramSeries, {
      priceScaleId: "volume", priceLineVisible: false, lastValueVisible: false, base: 0,
    });
    chart.priceScale("volume").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 }, visible: false });
    candleSeriesRef.current = candleSeries;
    volumeSeriesRef.current = volumeSeries;
    const resize = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box && box.width > 0 && box.height > 0) { chart.applyOptions({ width: Math.floor(box.width), height: Math.floor(box.height) }); setDrawVersion(v => v + 1); }
    });
    resize.observe(el);
    chart.subscribeCrosshairMove((param: any) => {
      const point = param?.seriesData?.get(candleSeries);
      if (point && Number.isFinite(point.open)) setOhlc({ time: String(param.time), open: point.open, high: point.high, low: point.low, close: point.close });
    });
    return () => { resize.disconnect(); chart.remove(); chartRef.current = null; candleSeriesRef.current = null; volumeSeriesRef.current = null; indicatorSeriesRef.current.clear(); };
  }, [module, digits]);

  const cleanCandles = useMemo(() => candles.map((c) => ({ ...c, epoch: toEpoch(c.time) })).filter(c => c.epoch > 0 && [c.open,c.high,c.low,c.close].every(Number.isFinite)).sort((a,b)=>a.epoch-b.epoch).filter((c,i,a)=>i===0 || c.epoch>a[i-1].epoch), [candles]);

  useEffect(() => {
    if (!module || !candleSeriesRef.current || !volumeSeriesRef.current || !cleanCandles.length) return;
    const candleData = cleanCandles.map(c => ({ time: c.epoch as any, open: c.open, high: c.high, low: c.low, close: c.close }));
    const volumeData = cleanCandles.map(c => ({ time: c.epoch as any, value: Math.max(0, Number(c.volume) || 0), color: c.close >= c.open ? "rgba(8,153,129,.48)" : "rgba(242,54,69,.48)" }));
    if (chartType === "line") candleSeriesRef.current.setData(cleanCandles.map(c => ({ time: c.epoch as any, value: c.close })));
    else candleSeriesRef.current.setData(candleData);
    volumeSeriesRef.current.setData(volumeData);
    if (livePrice != null && quoteMode === "live") {
      const last = candleData[candleData.length - 1];
      if (chartType === "line") candleSeriesRef.current.update({ time: last.time, value: livePrice });
      else candleSeriesRef.current.update({ ...last, close: livePrice, high: Math.max(last.high, livePrice), low: Math.min(last.low, livePrice) });
    }
    const chart = chartRef.current;
    if (chart && chart.timeScale().getVisibleLogicalRange() === null) chart.timeScale().fitContent();
    setOhlc(cleanCandles.at(-1) || null);
  }, [module, cleanCandles, livePrice, quoteMode, chartType]);

  useEffect(() => {
    if (!module || !chartRef.current || !candleSeriesRef.current) return;
    const chart = chartRef.current;
    for (const series of indicatorSeriesRef.current.values()) chart.removeSeries(series);
    indicatorSeriesRef.current.clear();
    for (const indicator of indicators) {
      const line = chart.addSeries(module.LineSeries, { color: indicator.color, lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, title: indicator.name });
      const points = indicator.kind === "zigzag" ? zigZagPoints(cleanCandles, indicator.period, 0.5) : movingAverage(cleanCandles, indicator.period, indicator.kind === "ema");
      line.setData(points.map(p => ({ time: p.time as any, value: p.value })));
      indicatorSeriesRef.current.set(indicator.id, line);
    }
  }, [module, indicators, cleanCandles]);

  // Render horizontal drawings as native Lightweight Charts price lines so each
  // level also receives a matching, readable marker on the right price scale.
  useEffect(() => {
    for (const item of drawingPriceLinesRef.current) {
      try { item.series.removePriceLine(item.line); } catch {}
    }
    drawingPriceLinesRef.current = [];
    const series = candleSeriesRef.current;
    if (!series) return;
    const horizontalItems = [...drawings, ...(draft ? [{ ...draft, id: -1 }] : [])].filter(item => item.tool === "horizontal");
    for (const item of horizontalItems) {
      const line = series.createPriceLine({
        price: item.p1,
        color: "#f4bd45",
        lineWidth: 2,
        lineStyle: 2,
        axisLabelVisible: true,
        title: "",
      });
      drawingPriceLinesRef.current.push({ series, line });
    }
    return () => {
      for (const item of drawingPriceLinesRef.current) {
        try { item.series.removePriceLine(item.line); } catch {}
      }
      drawingPriceLinesRef.current = [];
    };
  }, [drawings, draft, module, chartType]);

  useEffect(() => {
    if (!module || !chartRef.current || !cleanCandles.length) return;
    const chart = chartRef.current;
    const old = candleSeriesRef.current;
    if (old) chart.removeSeries(old);
    const next = chart.addSeries(chartType === "bars" ? module.BarSeries : chartType === "line" ? module.LineSeries : module.CandlestickSeries,
      chartType === "line" ? { color: "#26a69a", lineWidth: 2, priceLineVisible: true } : chartType === "bars" ? { upColor: "#089981", downColor: "#f23645", thinBars: false } : { upColor: "#089981", downColor: "#f23645", borderUpColor: "#089981", borderDownColor: "#f23645", wickUpColor: "#089981", wickDownColor: "#f23645" });
    candleSeriesRef.current = next;
    if (chartType === "line") next.setData(cleanCandles.map(c=>({time:toEpoch(c.time) as any,value:c.close})));
    else next.setData(cleanCandles.map(c=>({time:toEpoch(c.time) as any,open:c.open,high:c.high,low:c.low,close:c.close})));
    setOhlc(cleanCandles.at(-1) || null);
    next.applyOptions({ priceLineVisible: true, lastValueVisible: true });
    chart.subscribeCrosshairMove((param: any) => {
      const point = param?.seriesData?.get(next);
      if (point && Number.isFinite(point.open)) setOhlc({ time: String(param.time), open: point.open, high: point.high, low: point.low, close: point.close });
      else if (point && Number.isFinite(point.value)) setOhlc({ time: String(param.time), open: point.value, high: point.value, low: point.value, close: point.value });
    });
  }, [chartType, module]);

  const fvgZones = useMemo(() => {
    if (!fvgSettings?.enabled || cleanCandles.length < 3) return [] as FvgZone[];
    const zones: FvgZone[] = [];
    for (let i = 2; i < cleanCandles.length; i++) {
      const a = cleanCandles[i - 2], b = cleanCandles[i - 1], c = cleanCandles[i];
      const bullGap = c.low >= a.high;
      const bearGap = a.low >= c.high;
      if (bullGap) {
        const isFvg = c.close <= b.high;
        const isBag = c.close > b.high;
        if ((fvgSettings.filter === "FVG Only" && !isFvg) || (fvgSettings.filter === "BAG Only" && !isBag)) continue;
        const bottom = a.high, top = c.low;
        if (top - bottom < Math.max(0, fvgSettings.minGap)) continue;
        let liveTop = top, filled = false;
        for (let j = i + 1; j < cleanCandles.length; j++) {
          const next = cleanCandles[j];
          if (next.low < bottom) { filled = true; break; }
          if (next.low < liveTop) liveTop = next.low;
        }
        if (!filled && liveTop > bottom) zones.push({ id: `bull-${toEpoch(c.time)}`, direction: "bull", start: toEpoch(a.time), top: liveTop, bottom, label: `${interval} FVG` });
      }
      if (bearGap) {
        const isFvg = c.close >= b.low;
        const isBag = c.close < b.low;
        if ((fvgSettings.filter === "FVG Only" && !isFvg) || (fvgSettings.filter === "BAG Only" && !isBag)) continue;
        const top = a.low, bottom = c.high;
        if (top - bottom < Math.max(0, fvgSettings.minGap)) continue;
        let liveBottom = bottom, filled = false;
        for (let j = i + 1; j < cleanCandles.length; j++) {
          const next = cleanCandles[j];
          if (next.high > top) { filled = true; break; }
          if (next.high > liveBottom) liveBottom = next.high;
        }
        if (!filled && top > liveBottom) zones.push({ id: `bear-${toEpoch(c.time)}`, direction: "bear", start: toEpoch(a.time), top, bottom: liveBottom, label: `${interval} FVG` });
      }
    }
    return zones.slice(-80);
  }, [cleanCandles, fvgSettings, interval]);

  return <div className="edge-tv-chart-shell">
    <div className="edge-tv-chart-toolbar">
      <div className="edge-tv-symbol"><span className="edge-tv-search">⌕</span><strong>{symbol.replace("/", "")}</strong><button type="button" title="Symbol">＋</button></div>
      <div className="edge-tv-timeframe-wrap">
        <button type="button" className={`edge-tv-timeframes ${timeframeOpen ? "active" : ""}`} aria-haspopup="dialog" aria-expanded={timeframeOpen} onClick={() => setTimeframeOpen(v => !v)}><span>{interval}</span><span className="edge-tv-caret">⌄</span></button>
        {timeframeOpen && <div className="edge-tv-timeframe-menu" role="dialog" aria-label="Select chart timeframe">
          {[
            { title: "MINUTES", items: [["1m", "1 minute"], ["2m", "2 minutes"], ["3m", "3 minutes"], ["5m", "5 minutes"], ["10m", "10 minutes"], ["15m", "15 minutes"], ["30m", "30 minutes"], ["45m", "45 minutes"]] },
            { title: "HOURS", items: [["1h", "1 hour"], ["2h", "2 hours"], ["3h", "3 hours"], ["4h", "4 hours"]] },
            { title: "DAYS", items: [["1d", "1 day"], ["1w", "1 week"], ["1mo", "1 month"], ["3mo", "3 months"], ["6mo", "6 months"], ["12mo", "12 months"]] },
          ].map(group => <div className="edge-tv-timeframe-group" key={group.title}><div className="edge-tv-timeframe-group-title">{group.title}</div>{group.items.map(([value, label]) => <button type="button" key={value} className={interval === value ? "selected" : ""} onClick={() => { onIntervalChange?.(value); setTimeframeOpen(false); }}>{label}{interval === value && <span>✓</span>}</button>)}</div>)}
        </div>}
      </div>
      <div className="edge-tv-chart-types" aria-label="Chart type">
        <button type="button" className={chartType === "bars" ? "active" : ""} onClick={() => { setChartType("bars"); onChartType?.("bars"); }} title="Bars">☷</button>
        <button type="button" className={chartType === "candles" ? "active" : ""} onClick={() => { setChartType("candles"); onChartType?.("candles"); }} title="Candles">▥</button>
        <button type="button" className={chartType === "line" ? "active" : ""} onClick={() => { setChartType("line"); onChartType?.("line"); }} title="Line">⌁</button>
      </div>
      <div className="edge-tv-inline-group edge-tv-history-controls" aria-label="Undo and redo">
        <button type="button" onClick={undoDrawing} disabled={!canUndo} title="Undo (Ctrl/⌘+Z)" aria-label="Undo">↶</button>
        <button type="button" onClick={redoDrawing} disabled={!canRedo} title="Redo (Ctrl/⌘+Shift+Z)" aria-label="Redo">↷</button>
      </div>
      {toolbarControls}
      <div className="edge-tv-toolbar-spacer" />
      {toolbarActions}
      <span className="edge-tv-feed-badge">{quoteMode === "live" ? "● LIVE" : "BROKER DATA"}</span>
    </div>
    <div className="edge-tv-ohlc"><span className="edge-tv-market-dot"/> <strong>{symbol}</strong><span>· {interval} · {quoteMode === "live" ? "LIVE BROKER" : "BROKER"}</span>{ohlc && <b>O {ohlc.open.toFixed(digits)} H {ohlc.high.toFixed(digits)} L {ohlc.low.toFixed(digits)} C {ohlc.close.toFixed(digits)}</b>}</div>
    {loadError && <div className="edge-tv-load-error">{loadError}</div>}
    <div className="edge-tv-chart-stage">
      <div ref={hostRef} className="edge-tv-chart-host" aria-label={`${symbol} ${interval} broker candlestick chart`} />
      {drawingsVisible && fvgSettings?.enabled && <div className="edge-fvg-overlay" style={{ width: chartRef.current?.timeScale().width() ?? 0, height: hostRef.current ? hostRef.current.clientHeight - (chartRef.current?.timeScale().height() ?? 0) : 0 }} aria-label="Fair Value Gap zones">
        {fvgZones.map(zone => {
          const left = chartRef.current?.timeScale().timeToCoordinate(zone.start);
          const top = candleSeriesRef.current?.priceToCoordinate(zone.top);
          const bottom = candleSeriesRef.current?.priceToCoordinate(zone.bottom);
          if (left == null || top == null || bottom == null) return null;
          const width = chartRef.current?.timeScale().width() ?? 0;
          const right = fvgSettings.extendRight ? width : Math.max(left + 8, chartRef.current?.timeScale().timeToCoordinate(toEpoch(cleanCandles.at(-1)?.time || "")) ?? width);
          return <div key={zone.id} className={`edge-fvg-zone ${zone.direction}`} style={{ left, top: Math.min(top, bottom), width: Math.max(3, right - left), height: Math.max(2, Math.abs(bottom - top)) }}><span>{zone.label}</span></div>;
        })}
      </div>}
      <svg data-draw-version={drawVersion} className={`edge-tv-drawing-overlay ${drawingMode ? "drawing-active" : "cursor-active"}`} style={{ display: drawingsVisible ? undefined : "none", width: chartRef.current?.timeScale().width() ?? 0, height: hostRef.current ? hostRef.current.clientHeight - (chartRef.current?.timeScale().height() ?? 0) : 0 }} onPointerDown={startDrawing} onPointerMove={moveDrawing} onPointerUp={finishDrawing} onPointerCancel={() => { setDraft(null); setFibStep(0); dragDrawingRef.current = null; }} aria-label="Chart drawing surface">
        {[...drawings, ...(draft ? [{ ...draft, id: -1 }] : [])].map(item => {
          const c = drawingCoordinates(item);
          if (!c) return null;
          const width = chartRef.current?.timeScale().width() ?? 0;
          const height = hostRef.current ? hostRef.current.clientHeight - (chartRef.current?.timeScale().height() ?? 0) : 0;
          const selected = selectedDrawing === item.id;
          const common = { "data-drawing-id": String(item.id), stroke: selected ? "#60a5fa" : "#f4bd45", strokeWidth: selected ? 3 : 2, style: { pointerEvents: "stroke" as const, cursor: item.locked ? "not-allowed" : "move" } };
          if (["long-position", "short-position", "position-forecast", "price-range", "date-range", "date-price-range"].includes(item.tool)) {
            const left = Math.min(c.x1, c.x2), right = Math.max(c.x1, c.x2);
            const bullish = item.tool === "long-position";
            const bearish = item.tool === "short-position";
            const isPosition = bullish || bearish;
            const color = bullish ? "#089981" : bearish ? "#f23645" : "#60a5fa";
            const entry = item.p1, target = item.p2;
            const directionTarget = bullish ? Math.max(entry, target) : bearish ? Math.min(entry, target) : target;
            const stop = isPosition ? (entry - (directionTarget - entry) * 0.5) : entry;
            const targetY = isPosition ? candleSeriesRef.current?.priceToCoordinate(directionTarget) : c.y2;
            const stopY = isPosition ? candleSeriesRef.current?.priceToCoordinate(stop) : c.y2;
            const entryY = c.y1;
            const targetTop = Math.min(entryY, targetY ?? c.y2), targetBottom = Math.max(entryY, targetY ?? c.y2);
            const stopTop = Math.min(entryY, stopY ?? c.y2), stopBottom = Math.max(entryY, stopY ?? c.y2);
            const top = Math.min(targetTop, stopTop), bottom = Math.max(targetBottom, stopBottom);
            const change = directionTarget - entry;
            const pct = entry ? (change / entry) * 100 : 0;
            const distance = Math.abs(change);
            const label = bullish || bearish ? `${bullish ? "Target" : "Target"}: ${distance.toFixed(digits)} (${Math.abs(pct).toFixed(3)}%)` :
              item.tool === "position-forecast" ? "POSITION FORECAST" :
              item.tool === "price-range" ? `${change >= 0 ? "+" : ""}${change.toFixed(digits)} (${pct.toFixed(2)}%)` :
              item.tool === "date-range" ? `${Math.max(1, Math.round(Math.abs(Number(c.x2)-Number(c.x1)) / 8))} bars` : `${change.toFixed(digits)} · ${Math.abs(right-left).toFixed(0)}px`;
            const centerY = (entryY + (targetY ?? c.y2)) / 2;
            return <g key={item.id} data-drawing-id={item.id} style={{ pointerEvents: "all", cursor: item.locked ? "not-allowed" : "move" }}>
              {isPosition ? <>
                {/* Long: profit zone above entry, stop zone below. Short: inverse. */}
                <rect x={left} y={targetTop} width={Math.max(24,right-left)} height={Math.max(2,targetBottom-targetTop)} fill="#089981" fillOpacity=".22" stroke="#089981" strokeWidth="1" data-drawing-id={item.id}/>
                <rect x={left} y={stopTop} width={Math.max(24,right-left)} height={Math.max(2,stopBottom-stopTop)} fill="#f23645" fillOpacity=".20" stroke="#f23645" strokeWidth="1" data-drawing-id={item.id}/>
                <line x1={left} x2={right} y1={entryY} y2={entryY} stroke="#8b95a5" strokeWidth="1.5" data-drawing-id={item.id}/>
                <line x1={left} x2={right} y1={targetY ?? c.y2} y2={targetY ?? c.y2} stroke="#089981" strokeWidth="1.5" data-drawing-id={item.id}/>
                <line x1={left} x2={right} y1={stopY ?? c.y2} y2={stopY ?? c.y2} stroke="#f23645" strokeWidth="1.5" data-drawing-id={item.id}/>
                <rect x={left-7} y={targetTop-7} width="14" height="14" rx="4" fill="#dce7ff" stroke="#2563eb" strokeWidth="2" data-drawing-id={item.id}/>
                <rect x={right-7} y={entryY-7} width="14" height="14" rx="4" fill="#dce7ff" stroke="#2563eb" strokeWidth="2" data-drawing-id={item.id}/>
                <rect x={left-7} y={stopBottom-7} width="14" height="14" rx="4" fill="#dce7ff" stroke="#2563eb" strokeWidth="2" data-drawing-id={item.id}/>
                <rect x={left+6} y={Math.max(18,targetTop-34)} width={Math.max(190,right-left-12)} height="28" rx="7" fill="#089981" data-drawing-id={item.id}/>
                <text x={left+14} y={Math.max(37,targetTop-15)} fill="#fff" fontSize="13" fontWeight="600" data-drawing-id={item.id}>Target: {distance.toFixed(digits)} ({Math.abs(pct).toFixed(3)}%)</text>
                <rect x={left+6} y={Math.min(height-30,stopBottom+8)} width={Math.max(170,right-left-12)} height="28" rx="7" fill="#f23645" data-drawing-id={item.id}/>
                <text x={left+14} y={Math.min(height-11,stopBottom+27)} fill="#fff" fontSize="13" fontWeight="600" data-drawing-id={item.id}>Stop: {distance.toFixed(digits)} ({Math.abs(pct).toFixed(3)}%)</text>
                <rect x={(left+right)/2-118} y={centerY-25} width="236" height="50" rx="9" fill="#089981" stroke="#fff" strokeWidth="1.5" data-drawing-id={item.id}/>
                <text x={(left+right)/2} y={centerY-3} fill="#fff" fontSize="14" fontWeight="600" textAnchor="middle" data-drawing-id={item.id}>{bullish ? "Long" : "Short"} position</text>
                <text x={(left+right)/2} y={centerY+16} fill="#fff" fontSize="13" textAnchor="middle" data-drawing-id={item.id}>Risk/reward ratio: 2.00</text>
              </> : <>
                <rect x={left} y={Math.min(c.y1,c.y2)} width={Math.max(18,right-left)} height={Math.max(18,Math.abs(c.y2-c.y1))} fill={color} fillOpacity=".10" stroke={selected ? "#60a5fa" : color} strokeWidth="1.5" strokeDasharray={item.tool.includes("range") ? "4 3" : undefined} data-drawing-id={item.id}/>
                <text x={left+6} y={Math.max(14,top+16)} fill={color} fontSize="12" fontWeight="600" data-drawing-id={item.id}>{label}</text>
              </>}
              <rect x={left-10} y={top-10} width={Math.max(44,right-left+20)} height={Math.max(44,bottom-top+20)} fill="transparent" stroke="transparent" data-drawing-id={item.id}/>
            </g>;
          }
          if (item.tool === "sector") {
            const radius = Math.max(12, Math.hypot(c.x2-c.x1,c.y2-c.y1));
            const angle = Math.atan2(c.y2-c.y1,c.x2-c.x1);
            const ex = c.x1 + radius*Math.cos(angle), ey = c.y1 + radius*Math.sin(angle);
            const sweep = angle >= 0 ? 1 : 0;
            return <g key={item.id} data-drawing-id={item.id} style={{pointerEvents:"all",cursor:item.locked?"not-allowed":"move"}}><path d={`M ${c.x1} ${c.y1} L ${ex} ${c.y1} A ${radius} ${radius} 0 0 ${sweep} ${ex} ${ey} Z`} fill="#60a5fa" fillOpacity=".12" stroke={selected?"#60a5fa":"#d6a94b"} data-drawing-id={item.id}/></g>;
          }
          if (item.tool === "anchored-vwap") {
            const start = Number(item.t1);
            const rows = cleanCandles.filter(row => row.epoch >= start);
            let pv = 0, vol = 0;
            const points = rows.map(row => { const v=Math.max(1,Number(row.volume)||1); pv += ((row.high+row.low+row.close)/3)*v; vol += v; const x=chartRef.current?.timeScale().timeToCoordinate(row.epoch); const y=candleSeriesRef.current?.priceToCoordinate(pv/vol); return x==null||y==null?null:`${x},${y}`; }).filter(Boolean);
            return <g key={item.id} data-drawing-id={item.id}><polyline points={points.join(" ")} fill="none" stroke={selected?"#60a5fa":"#d6a94b"} strokeWidth="2" data-drawing-id={item.id}/><line x1={c.x1} x2={c.x1} y1="0" y2={height} stroke="transparent" strokeWidth="16" data-drawing-id={item.id}/></g>;
          }
          if (item.tool === "fixed-range-volume" || item.tool === "anchored-volume") {
            const lo = item.tool === "anchored-volume" ? Number(item.t1) : Math.min(Number(item.t1), Number(item.t2));
            const hi = item.tool === "anchored-volume" ? (cleanCandles.at(-1)?.epoch ?? Number(item.t2)) : Math.max(Number(item.t1), Number(item.t2));
            const rows = cleanCandles.filter(row => row.epoch >= lo && row.epoch <= hi);
            if (!rows.length) return null;
            const bins = 32;
            const min = Math.min(...rows.map(r => r.low));
            const max = Math.max(...rows.map(r => r.high));
            const step = Math.max((max - min) / bins, 1e-9);
            const totals = Array.from({ length: bins }, () => 0);
            // Candle volume is distributed evenly over the price bins crossed by each candle.
            // This is an OHLCV estimate, not exchange bid/ask volume-at-price.
            rows.forEach(row => {
              const first = Math.max(0, Math.min(bins - 1, Math.floor((row.low - min) / step)));
              const last = Math.max(0, Math.min(bins - 1, Math.floor((row.high - min) / step)));
              const count = Math.max(1, last - first + 1);
              const perBin = Math.max(1, Number(row.volume) || 1) / count;
              for (let i = first; i <= last; i++) totals[i] += perBin;
            });
            const maxVol = Math.max(1, ...totals);
            const pocIndex = totals.indexOf(maxVol);
            const totalVol = totals.reduce((a, b) => a + b, 0);
            let valueVol = 0, lowIndex = pocIndex, highIndex = pocIndex;
            while (valueVol < totalVol * .7 && (lowIndex > 0 || highIndex < bins - 1)) {
              const below = lowIndex > 0 ? totals[lowIndex - 1] : -1;
              const above = highIndex < bins - 1 ? totals[highIndex + 1] : -1;
              if (above > below) { highIndex++; valueVol += Math.max(0, above); }
              else { lowIndex--; valueVol += Math.max(0, below); }
            }
            const widthMax = item.tool === "anchored-volume" ? Math.min(190, width * .24) : Math.min(190, Math.max(90, Math.abs(c.x2 - c.x1) * .42));
            const anchorX = item.tool === "anchored-volume" ? width : Math.max(c.x1, c.x2);
            const xFor = (v: number) => item.tool === "anchored-volume" ? anchorX - (v / maxVol) * widthMax : Math.min(c.x1, c.x2) + (v / maxVol) * widthMax;
            const poc = min + (pocIndex + .5) * step;
            const vah = min + (highIndex + 1) * step;
            const val = min + lowIndex * step;
            const startX = chartRef.current?.timeScale().timeToCoordinate(item.t1) ?? c.x1;
            const endX = item.tool === "anchored-volume" ? width : (chartRef.current?.timeScale().timeToCoordinate(item.t2) ?? c.x2);
            return <g key={item.id} data-drawing-id={item.id} style={{ pointerEvents: "all", cursor: item.locked ? "not-allowed" : "move" }}>
              {item.tool === "fixed-range-volume" && <rect x={Math.min(startX, endX)} y={0} width={Math.max(8, Math.abs(endX - startX))} height={height} fill="#60a5fa" fillOpacity=".035" stroke="#60a5fa" strokeDasharray="4 4" data-drawing-id={item.id}/>}
              {totals.map((v, i) => { const price = min + (i + .5) * step; const y = candleSeriesRef.current?.priceToCoordinate(price); if (y == null) return null; const inValue = i >= lowIndex && i <= highIndex; const x = xFor(v); return <rect key={i} x={item.tool === "anchored-volume" ? x : xFor(0)} y={y - 2.5} width={Math.max(1, Math.abs(x - (item.tool === "anchored-volume" ? anchorX : xFor(0))))} height={5} fill={inValue ? "#22c1d6" : "#ff9800"} fillOpacity=".92" data-drawing-id={item.id}/>; })}
              <line x1={item.tool === "anchored-volume" ? width - widthMax : Math.min(startX, endX)} x2={item.tool === "anchored-volume" ? width : Math.max(startX, endX) + widthMax} y1={candleSeriesRef.current?.priceToCoordinate(poc) ?? 0} y2={candleSeriesRef.current?.priceToCoordinate(poc) ?? 0} stroke="#facc15" strokeWidth="2" data-drawing-id={item.id}/>
              <line x1={item.tool === "anchored-volume" ? width - widthMax : Math.min(startX, endX)} x2={item.tool === "anchored-volume" ? width : Math.max(startX, endX) + widthMax} y1={candleSeriesRef.current?.priceToCoordinate(vah) ?? 0} y2={candleSeriesRef.current?.priceToCoordinate(vah) ?? 0} stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" data-drawing-id={item.id}/>
              <line x1={item.tool === "anchored-volume" ? width - widthMax : Math.min(startX, endX)} x2={item.tool === "anchored-volume" ? width : Math.max(startX, endX) + widthMax} y1={candleSeriesRef.current?.priceToCoordinate(val) ?? 0} y2={candleSeriesRef.current?.priceToCoordinate(val) ?? 0} stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" data-drawing-id={item.id}/>
              <circle cx={startX} cy={c.y1} r="6" fill="#dbeafe" stroke="#2563eb" strokeWidth="2" data-drawing-id={item.id} data-drawing-handle="start" style={{ pointerEvents: "all", cursor: "ew-resize" }}/>
              {item.tool === "fixed-range-volume" && <circle cx={endX} cy={c.y2} r="6" fill="#dbeafe" stroke="#2563eb" strokeWidth="2" data-drawing-id={item.id} data-drawing-handle="end" style={{ pointerEvents: "all", cursor: "nwse-resize" }}/>}
              <text x={item.tool === "anchored-volume" ? Math.max(4, width - widthMax) : Math.min(startX, endX)} y="16" fill="#93c5fd" fontSize="10" data-drawing-id={item.id}>POC {poc.toFixed(digits)} · VAH {vah.toFixed(digits)} · VAL {val.toFixed(digits)}</text>
            </g>;
          }
          if (item.tool === "bars-pattern" || item.tool === "ghost-feed") {
            const a=Math.min(Number(item.t1),Number(item.t2)), b=Math.max(Number(item.t1),Number(item.t2));
            const rows=cleanCandles.filter(row=>row.epoch>=a&&row.epoch<=b);
            const shift=(chartRef.current?.timeScale().timeToCoordinate(item.t2)??c.x2)-(chartRef.current?.timeScale().timeToCoordinate(item.t1)??c.x1);
            const baseX=Math.max(c.x1,c.x2)+12;
            const scale=Math.max(.2,Math.min(2,Math.abs(c.y2-c.y1)/Math.max(1,Math.max(...rows.map(r=>r.high),item.p1)-Math.min(...rows.map(r=>r.low),item.p2))));
            return <g key={item.id} data-drawing-id={item.id}>{rows.map((row,i)=>{const x=baseX+i*7;const yH=candleSeriesRef.current?.priceToCoordinate(item.p2+(row.high-item.p1)*scale);const yL=candleSeriesRef.current?.priceToCoordinate(item.p2+(row.low-item.p1)*scale);const yO=candleSeriesRef.current?.priceToCoordinate(item.p2+(row.open-item.p1)*scale);const yC=candleSeriesRef.current?.priceToCoordinate(item.p2+(row.close-item.p1)*scale);if([yH,yL,yO,yC].some(v=>v==null))return null;const col=row.close>=row.open?"#089981":"#f23645";return <g key={i} opacity={item.tool==="ghost-feed"?.35:.8}><line x1={x+3} x2={x+3} y1={yH!} y2={yL!} stroke={col}/><rect x={x} y={Math.min(yO!,yC!)} width="6" height={Math.max(1,Math.abs(yC!-yO!))} fill={col}/></g>;})}<rect x={Math.min(c.x1,c.x2)} y={0} width={Math.max(18,Math.abs(c.x2-c.x1))} height={height} fill="transparent" stroke="transparent" data-drawing-id={item.id}/></g>;
          }
          if (item.tool === "brush" || item.tool === "highlighter") {
            const pts = (item.points || [{time:item.t1,price:item.p1},{time:item.t2,price:item.p2}]).map(pt => { const x=chartRef.current?.timeScale().timeToCoordinate(pt.time); const y=candleSeriesRef.current?.priceToCoordinate(pt.price); return x==null||y==null?null:`${x},${y}`; }).filter(Boolean).join(" ");
            return <g key={item.id} data-drawing-id={item.id}><polyline points={pts} fill="none" stroke={item.tool === "highlighter" ? "#facc15" : "#e5e7eb"} strokeWidth={item.tool === "highlighter" ? 12 : 3} strokeLinecap="round" strokeLinejoin="round" opacity={item.tool === "highlighter" ? .35 : 1} data-drawing-id={item.id} style={{pointerEvents:"stroke",cursor:item.locked?"not-allowed":"move"}}/></g>;
          }
          if (["rectangle","rotated-rectangle","circle","ellipse","triangle","arrow","arrow-marker","arrow-up","arrow-down","path","polyline","arc","curve","double-curve"].includes(item.tool)) {
            const x=Math.min(c.x1,c.x2), y=Math.min(c.y1,c.y2), w=Math.max(4,Math.abs(c.x2-c.x1)), h=Math.max(4,Math.abs(c.y2-c.y1));
            const stroke=selected?"#60a5fa":"#e5e7eb";
            if(item.tool==="rectangle" || item.tool==="rotated-rectangle") return <g key={item.id} data-drawing-id={item.id}><rect x={x} y={y} width={w} height={h} transform={item.tool==="rotated-rectangle"?`rotate(-20 ${x+w/2} ${y+h/2})`:undefined} fill="#60a5fa" fillOpacity=".08" stroke={stroke} strokeWidth="2" data-drawing-id={item.id}/></g>;
            if(item.tool==="circle" || item.tool==="ellipse") return <g key={item.id} data-drawing-id={item.id}><ellipse cx={(c.x1+c.x2)/2} cy={(c.y1+c.y2)/2} rx={item.tool==="circle"?Math.max(4,Math.min(w,h)/2):w/2} ry={item.tool==="circle"?Math.max(4,Math.min(w,h)/2):h/2} fill="#60a5fa" fillOpacity=".08" stroke={stroke} strokeWidth="2" data-drawing-id={item.id}/></g>;
            if(item.tool==="triangle") return <polygon key={item.id} points={`${c.x1},${c.y2} ${(c.x1+c.x2)/2},${c.y1} ${c.x2},${c.y2}`} fill="#60a5fa" fillOpacity=".08" stroke={stroke} strokeWidth="2" data-drawing-id={item.id}/>;
            if(item.tool.startsWith("arrow")) return <g key={item.id} data-drawing-id={item.id}><line x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2} stroke={stroke} strokeWidth="2.5" markerEnd="url(#edge-arrow-head)" data-drawing-id={item.id}/></g>;
            return <g key={item.id} data-drawing-id={item.id}><polyline points={`${c.x1},${c.y1} ${(c.x1+c.x2)/2},${c.y1} ${c.x2},${c.y2}`} fill="none" stroke={stroke} strokeWidth="2" data-drawing-id={item.id}/></g>;
          }
          if (item.tool === "label") return <g key={item.id} data-drawing-id={item.id} style={{ pointerEvents: "all", cursor: item.locked ? "not-allowed" : "move" }}><rect x={c.x1} y={c.y1 - 24} width={Math.max(70, (item.text || "Label").length * 8 + 18)} height={28} rx={5} fill="#202833" stroke={selected ? "#60a5fa" : "#f4bd45"} data-drawing-id={item.id}/><text x={c.x1 + 9} y={c.y1 - 5} fill="#fff" fontSize="13" data-drawing-id={item.id}>{item.text}</text></g>;
          if (item.tool === "fib" || item.tool === "fib-extension") {
            const ratios = item.tool === "fib" ? [0, .236, .382, .5, .618, .786, 1] : [0, .618, 1, 1.618, 2.618];
            const base = item.tool === "fib" ? item.p1 : (item.p3 ?? item.p2);
            const span = item.tool === "fib" ? item.p2 - item.p1 : item.p2 - item.p1;
            const left = item.tool === "fib" ? Math.min(c.x1, c.x2) : (c.x3 ?? c.x2);
            const right = item.tool === "fib" ? Math.max(c.x1, c.x2) : width;
            return <g key={item.id} data-drawing-id={item.id} style={{ pointerEvents: "stroke", cursor: item.locked ? "not-allowed" : "move" }}>
              {ratios.map(r => { const price = base + span * r; const y = candleSeriesRef.current?.priceToCoordinate(price); if (y == null) return null; return <g key={r}><line x1={left} x2={right} y1={y} y2={y} stroke={selected ? "#60a5fa" : "#d6a94b"} strokeWidth={selected ? 2.5 : 1.4} strokeDasharray="5 3" data-drawing-id={item.id}/><text x={Math.min(right - 48, left + 5)} y={y - 4} fill={selected ? "#93c5fd" : "#e6c36d"} fontSize="10" data-drawing-id={item.id}>{(r * 100).toFixed(r === 1.618 || r === 2.618 ? 1 : 1)}% · {price.toFixed(digits)}</text></g>; })}
              <rect x={Math.max(0, Math.min(left, right))} y={0} width={Math.max(24, Math.abs(right - left))} height={height} fill="transparent" stroke="transparent" data-drawing-id={item.id} style={{ pointerEvents: "all", cursor: item.locked ? "not-allowed" : "move" }}/>
              <line x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2} stroke="transparent" strokeWidth="18" data-drawing-id={item.id} style={{ pointerEvents: "stroke" }}/>
              {item.tool === "fib-extension" && c.x3 != null && c.y3 != null && <line x1={c.x2} y1={c.y2} x2={c.x3} y2={c.y3} stroke="transparent" strokeWidth="14" data-drawing-id={item.id}/>}
            </g>;
          }
          if (item.tool === "horizontal") return <g key={item.id}><line x1={0} x2={width} y1={c.y1} y2={c.y1} {...common} strokeDasharray="7 4" /><line x1={0} x2={width} y1={c.y1} y2={c.y1} stroke="transparent" strokeWidth="18" data-drawing-id={item.id} style={{ pointerEvents: "stroke", cursor: item.locked ? "not-allowed" : "move" }}/></g>;
          if (item.tool === "vertical") return <g key={item.id}><line x1={c.x1} x2={c.x1} y1={0} y2={height} {...common} strokeDasharray="6 4" /><line x1={c.x1} x2={c.x1} y1={0} y2={height} stroke="transparent" strokeWidth="18" data-drawing-id={item.id} style={{ pointerEvents: "stroke", cursor: item.locked ? "not-allowed" : "move" }}/></g>;
          return <g key={item.id}><line x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2} {...common} /><line x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2} stroke="transparent" strokeWidth="14" data-drawing-id={item.id} style={{ pointerEvents: "stroke", cursor: item.locked ? "not-allowed" : "move" }} /></g>;
        })}
      </svg>
      {drawingsVisible && selectedDrawing !== null && <div className="edge-drawing-selection-tools"><button type="button" onClick={() => recordDrawingChange(drawingsRef.current.map(d => d.id === selectedDrawing ? { ...d, locked: !d.locked } : d))}>{drawings.find(d => d.id === selectedDrawing)?.locked ? "Unlock" : "Lock"}</button><button type="button" onClick={() => { recordDrawingChange(drawingsRef.current.filter(d => d.id !== selectedDrawing)); setSelectedDrawing(null); }}>Delete</button><button type="button" onClick={() => setSelectedDrawing(null)}>Done</button></div>}
    </div>
  </div>;
}
