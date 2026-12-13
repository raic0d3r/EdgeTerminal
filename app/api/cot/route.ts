import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getCot } from "@/lib/cot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The weekly CFTC gold positioning report. Requires a signed-in user. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to read the COT report." }, { status: 401 });

  try {
    const snapshot = await getCot();
    return NextResponse.json(snapshot);
  } catch {
    return NextResponse.json({ error: "Could not load the COT report." }, { status: 502 });
  }
}
