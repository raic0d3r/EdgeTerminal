import { NextRequest, NextResponse } from "next/server";
import { requireUid } from "@/lib/server/auth";
import { getUserPreference, setUserPreference } from "@/lib/server/store";
import { enforceIpRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export const CHART_ASSETS = ["XAU/USD", "XAG/USD", "BTC/USD"] as const;

/** Drawing tools the Edge chart can place (no "cursor" — it draws nothing). */
export const DRAWING_TOOLS = [
  "trend", "horizontal", "vertical", "label", "fib", "fib-extension",
  "long-position", "short-position", "position-forecast", "bars-pattern", "ghost-feed",
  "sector", "anchored-vwap", "fixed-range-volume", "anchored-volume",
  "price-range", "date-range", "date-price-range", "brush", "highlighter",
  "arrow-marker", "arrow", "arrow-up", "arrow-down", "rectangle", "rotated-rectangle",
  "path", "circle", "ellipse", "polyline", "triangle", "arc", "curve", "double-curve",
] as const;

const MAX_DRAWINGS = 1000;
const MAX_BODY_BYTES = 1_000_000;
const MAX_TEXT_LENGTH = 500;
const MAX_POINTS = 5000;

function drawingsKey(symbol: string, chartPosition: number): string {
  // Keep chart 1 on its original key so existing cloud drawings are preserved.
  return chartPosition === 1 ? `drawings:${symbol}` : `drawings:${symbol}:chart:${chartPosition}`;
}

/** A drawing's time can be an epoch number, an ISO string, or a lightweight-charts BusinessDay object. */
function isDrawingTime(value: unknown): boolean {
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "string") return value.length > 0;
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const o = value as Record<string, unknown>;
    return typeof o.year === "number" && typeof o.month === "number" && typeof o.day === "number";
  }
  return false;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Validate one drawing and strip unknown fields. Returns the cleaned drawing,
 * or null when the item is not a drawing at all. Shared shape with the
 * client-side sanitizer in components/edge-lightweight-chart.tsx.
 */
function sanitizeDrawingItem(item: unknown): Record<string, unknown> | null {
  if (!item || typeof item !== "object" || Array.isArray(item)) return null;
  const d = item as Record<string, unknown>;
  if (!isFiniteNumber(d.id)) return null;
  if (typeof d.tool !== "string" || !(DRAWING_TOOLS as readonly string[]).includes(d.tool)) return null;
  if (!isDrawingTime(d.t1) || !isDrawingTime(d.t2)) return null;
  if (!isFiniteNumber(d.p1) || !isFiniteNumber(d.p2)) return null;
  const cleaned: Record<string, unknown> = { id: d.id, tool: d.tool, t1: d.t1, p1: d.p1, t2: d.t2, p2: d.p2 };
  if (d.t3 !== undefined) {
    if (!isDrawingTime(d.t3)) return null;
    cleaned.t3 = d.t3;
  }
  if (d.p3 !== undefined) {
    if (!isFiniteNumber(d.p3)) return null;
    cleaned.p3 = d.p3;
  }
  if (d.points !== undefined) {
    if (!Array.isArray(d.points) || d.points.length > MAX_POINTS) return null;
    const points: Array<{ time: unknown; price: number }> = [];
    for (const pt of d.points as unknown[]) {
      if (!pt || typeof pt !== "object" || Array.isArray(pt)) return null;
      const p = pt as Record<string, unknown>;
      if (!isDrawingTime(p.time) || !isFiniteNumber(p.price)) return null;
      points.push({ time: p.time, price: p.price });
    }
    cleaned.points = points;
  }
  if (d.text !== undefined) {
    if (typeof d.text !== "string" || d.text.length > MAX_TEXT_LENGTH) return null;
    cleaned.text = d.text;
  }
  if (d.locked !== undefined) {
    if (typeof d.locked !== "boolean") return null;
    cleaned.locked = d.locked;
  }
  return cleaned;
}

/** Lenient read-side sanitize: drop bad items, keep the rest. */
function sanitizeDrawings(value: unknown): Record<string, unknown>[] | null {
  if (!Array.isArray(value)) return null;
  const out: Record<string, unknown>[] = [];
  for (const item of value as unknown[]) {
    const cleaned = sanitizeDrawingItem(item);
    if (cleaned) out.push(cleaned);
  }
  return out;
}

export async function GET(request: NextRequest) {
  const limited = await enforceIpRateLimit(request, "chart-drawings-read", 60, 60);
  if (limited) return limited;
  const uid = await requireUid(request);
  if (!uid) return NextResponse.json({ error: "Authentication required" }, { status: 401, headers: NO_STORE });
  const symbol = request.nextUrl.searchParams.get("symbol") ?? "";
  const rawPosition = request.nextUrl.searchParams.get("chartPosition");
  const chartPosition = rawPosition === null ? 1 : Number(rawPosition);
  if (!Number.isInteger(chartPosition) || chartPosition < 1 || chartPosition > 16) {
    return NextResponse.json({ error: "Invalid chart position" }, { status: 400, headers: NO_STORE });
  }
  if (!(CHART_ASSETS as readonly string[]).includes(symbol)) {
    return NextResponse.json({ error: "Invalid symbol" }, { status: 400, headers: NO_STORE });
  }
  try {
    const saved = await getUserPreference<unknown>(uid, drawingsKey(symbol, chartPosition));
    // No row ever saved (or the table is missing): return null, NOT an empty
    // array. The client must be able to tell "never saved" from "saved
    // empty" — an empty array is a deliberate clear, null means keep local.
    if (saved === undefined) return NextResponse.json({ drawings: null }, { headers: NO_STORE });
    const sanitized = sanitizeDrawings(saved);
    return NextResponse.json({ drawings: sanitized }, { headers: NO_STORE });
  } catch (error) {
    console.error("Chart drawings read failed:", error);
    return NextResponse.json({ drawings: null }, { headers: NO_STORE });
  }
}

export async function PATCH(request: NextRequest) {
  const limited = await enforceIpRateLimit(request, "chart-drawings-write", 30, 60);
  if (limited) return limited;
  const uid = await requireUid(request);
  if (!uid) return NextResponse.json({ error: "Authentication required" }, { status: 401, headers: NO_STORE });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400, headers: NO_STORE });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid drawings" }, { status: 400, headers: NO_STORE });
  }
  const patch = body as Record<string, unknown>;
  const chartPosition = patch.chartPosition === undefined ? 1 : Number(patch.chartPosition);
  if (!Number.isInteger(chartPosition) || chartPosition < 1 || chartPosition > 16) {
    return NextResponse.json({ error: "Invalid chart position" }, { status: 400, headers: NO_STORE });
  }
  if (typeof patch.symbol !== "string" || !(CHART_ASSETS as readonly string[]).includes(patch.symbol)) {
    return NextResponse.json({ error: "Invalid symbol" }, { status: 400, headers: NO_STORE });
  }
  if (!Array.isArray(patch.drawings) || patch.drawings.length > MAX_DRAWINGS) {
    return NextResponse.json({ error: "Invalid drawings" }, { status: 400, headers: NO_STORE });
  }
  if (JSON.stringify(body).length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Drawings too large" }, { status: 400, headers: NO_STORE });
  }
  // Strict write-side validation: one bad item rejects the whole save, so a
  // corrupt client can never poison the stored drawings.
  const cleaned: Record<string, unknown>[] = [];
  for (let i = 0; i < (patch.drawings as unknown[]).length; i++) {
    const item = sanitizeDrawingItem((patch.drawings as unknown[])[i]);
    if (!item) {
      return NextResponse.json({ error: `Invalid drawing at index ${i}` }, { status: 400, headers: NO_STORE });
    }
    cleaned.push(item);
  }
  try {
    // A PATCH replaces the whole snapshot for this symbol — drawings are a
    // full list, not a merge.
    const saved = await setUserPreference(uid, drawingsKey(patch.symbol as string, chartPosition), cleaned);
    if (!saved) {
      return NextResponse.json(
        { error: "Chart drawings are not set up yet: the user_preferences table could not be created. Check the database user can create tables, or run db/schema.sql against the database." },
        { status: 503, headers: NO_STORE },
      );
    }
    return NextResponse.json({ ok: true, drawings: cleaned }, { headers: NO_STORE });
  } catch (error) {
    console.error("Chart drawings write failed:", error);
    return NextResponse.json({ error: "Could not save chart drawings" }, { status: 503, headers: NO_STORE });
  }
}
