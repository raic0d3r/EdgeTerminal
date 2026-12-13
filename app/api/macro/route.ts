import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getMacro } from "@/lib/macro";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Macro readings for the Fed policy block. Requires a signed-in user. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to read macro data." }, { status: 401 });

  try {
    const snapshot = await getMacro();
    return NextResponse.json(snapshot);
  } catch {
    return NextResponse.json({ error: "Could not load the macro data." }, { status: 502 });
  }
}
