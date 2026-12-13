import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getChartState, setChartState } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_DOCUMENT = 2_000_000;

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return NextResponse.json({ document: getChartState(user.id) });
}

export async function PUT(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { document?: string };
  const document = body.document;
  if (typeof document !== "string" || !document) {
    return NextResponse.json({ error: "Missing chart state." }, { status: 400 });
  }
  if (document.length > MAX_DOCUMENT) {
    return NextResponse.json({ error: "The chart state is too large." }, { status: 413 });
  }

  try {
    const parsed = JSON.parse(document) as { version?: unknown };
    if (!parsed || typeof parsed !== "object") throw new Error("not an object");
  } catch {
    return NextResponse.json({ error: "The chart state is not valid JSON." }, { status: 400 });
  }

  setChartState(user.id, document);
  return NextResponse.json({ ok: true });
}
