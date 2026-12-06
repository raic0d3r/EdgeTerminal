import { NextRequest, NextResponse } from "next/server";
import { requireUid } from "@/lib/server/auth";
import { getUserPreference, setUserPreference } from "@/lib/server/store";
import { enforceIpRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

/** Layout counts offered by the chart layout picker in app/page.tsx. */
export const CHART_LAYOUT_COUNTS = [1, 2, 3, 4, 6, 8, 9, 12, 16] as const;
/** Timeframe values offered by the app's timeframe buttons. */
export const CHART_TIMEFRAMES = ["1m", "5m", "10m", "15m", "30m", "1h", "4h", "1d", "1w", "1mo"] as const;
export const CHART_ASSETS = ["XAU/USD", "XAG/USD", "BTC/USD"] as const;

export type ChartPreferences = { chartLayoutCount: number; timeframe: string; asset: string };
export const DEFAULT_CHART_PREFERENCES: ChartPreferences = { chartLayoutCount: 1, timeframe: "15m", asset: "XAU/USD" };

const CHART_PREFS_KEY = "chart";

function sanitizePreferences(value: unknown): ChartPreferences {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return {
    chartLayoutCount:
      typeof v.chartLayoutCount === "number" && (CHART_LAYOUT_COUNTS as readonly number[]).includes(v.chartLayoutCount)
        ? v.chartLayoutCount
        : DEFAULT_CHART_PREFERENCES.chartLayoutCount,
    timeframe:
      typeof v.timeframe === "string" && (CHART_TIMEFRAMES as readonly string[]).includes(v.timeframe)
        ? v.timeframe
        : DEFAULT_CHART_PREFERENCES.timeframe,
    asset:
      typeof v.asset === "string" && (CHART_ASSETS as readonly string[]).includes(v.asset)
        ? v.asset
        : DEFAULT_CHART_PREFERENCES.asset,
  };
}

export async function GET(request: NextRequest) {
  const limited = await enforceIpRateLimit(request, "chart-prefs-read", 60, 60);
  if (limited) return limited;
  const uid = await requireUid(request);
  if (!uid) return NextResponse.json({ error: "Authentication required" }, { status: 401, headers: NO_STORE });
  try {
    const saved = await getUserPreference<ChartPreferences>(uid, CHART_PREFS_KEY);
    // Missing table (or any read failure) returns defaults: the page keeps working.
    return NextResponse.json({ preferences: sanitizePreferences(saved) }, { headers: NO_STORE });
  } catch (error) {
    console.error("Chart preferences read failed:", error);
    return NextResponse.json({ preferences: DEFAULT_CHART_PREFERENCES }, { headers: NO_STORE });
  }
}

export async function PATCH(request: NextRequest) {
  const limited = await enforceIpRateLimit(request, "chart-prefs-write", 30, 60);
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
    return NextResponse.json({ error: "Invalid preferences" }, { status: 400, headers: NO_STORE });
  }
  const patch = body as Record<string, unknown>;
  // Unknown fields are ignored; a provided known field with a bad value is rejected.
  if (
    patch.chartLayoutCount !== undefined &&
    (typeof patch.chartLayoutCount !== "number" || !(CHART_LAYOUT_COUNTS as readonly number[]).includes(patch.chartLayoutCount))
  ) {
    return NextResponse.json({ error: "Invalid chartLayoutCount" }, { status: 400, headers: NO_STORE });
  }
  if (
    patch.timeframe !== undefined &&
    (typeof patch.timeframe !== "string" || !(CHART_TIMEFRAMES as readonly string[]).includes(patch.timeframe))
  ) {
    return NextResponse.json({ error: "Invalid timeframe" }, { status: 400, headers: NO_STORE });
  }
  if (
    patch.asset !== undefined &&
    (typeof patch.asset !== "string" || !(CHART_ASSETS as readonly string[]).includes(patch.asset))
  ) {
    return NextResponse.json({ error: "Invalid asset" }, { status: 400, headers: NO_STORE });
  }
  try {
    const current = await getUserPreference<ChartPreferences>(uid, CHART_PREFS_KEY);
    const merged: ChartPreferences = {
      ...sanitizePreferences(current),
      ...(patch.chartLayoutCount !== undefined ? { chartLayoutCount: patch.chartLayoutCount as number } : {}),
      ...(patch.timeframe !== undefined ? { timeframe: patch.timeframe as string } : {}),
      ...(patch.asset !== undefined ? { asset: patch.asset as string } : {}),
    };
    const saved = await setUserPreference(uid, CHART_PREFS_KEY, merged);
    if (!saved) {
      return NextResponse.json(
        { error: "Chart preferences are not set up yet: the user_preferences table could not be created. Check the database user can create tables, or run db/schema.sql against the database." },
        { status: 503, headers: NO_STORE },
      );
    }
    return NextResponse.json({ ok: true, preferences: merged }, { headers: NO_STORE });
  } catch (error) {
    console.error("Chart preferences write failed:", error);
    return NextResponse.json({ error: "Could not save chart preferences" }, { status: 503, headers: NO_STORE });
  }
}
