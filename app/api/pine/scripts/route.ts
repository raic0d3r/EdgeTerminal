import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { deletePineScript, listPineScripts, savePineScript } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_NAME = 60;
const MAX_SOURCE = 1_000_000;

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return NextResponse.json({ scripts: listPineScripts(user.id) });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { name?: string; source?: string };
  const name = (body.name ?? "").trim().slice(0, MAX_NAME);
  const source = body.source ?? "";
  if (!name) return NextResponse.json({ error: "Give the script a name." }, { status: 400 });
  if (!source.trim()) return NextResponse.json({ error: "The script is empty." }, { status: 400 });
  if (source.length > MAX_SOURCE) {
    return NextResponse.json({ error: "The script is too large to save." }, { status: 400 });
  }

  return NextResponse.json({ scripts: savePineScript(user.id, name, source) });
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!id) return NextResponse.json({ error: "Missing script id." }, { status: 400 });

  return NextResponse.json({ scripts: deletePineScript(user.id, id) });
}
