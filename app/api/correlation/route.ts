import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getCorrelation } from "@/lib/correlation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The correlation matrix for the requested window. Requires a signed-in user. */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to read the correlation matrix." }, { status: 401 });

  const windowDays = Number(request.nextUrl.searchParams.get("window") ?? 90);
  try {
    const snapshot = await getCorrelation(windowDays);
    return NextResponse.json(snapshot);
  } catch {
    return NextResponse.json({ error: "Could not build the correlation matrix." }, { status: 502 });
  }
}
