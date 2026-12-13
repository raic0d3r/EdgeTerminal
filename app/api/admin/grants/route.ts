import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { setGrant } from "@/lib/store";

export const runtime = "nodejs";

export async function PUT(request: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Admins only." }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      userId?: string;
      featureKey?: string;
      enabled?: boolean | null;
    };
    if (!body.userId || !body.featureKey) {
      return NextResponse.json({ error: "Missing user or feature." }, { status: 400 });
    }
    if (body.enabled !== null && typeof body.enabled !== "boolean") {
      return NextResponse.json({ error: "enabled must be true, false or null." }, { status: 400 });
    }
    setGrant(admin.id, body.userId, body.featureKey, body.enabled);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
