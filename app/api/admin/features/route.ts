import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { updateFeature } from "@/lib/store";
import type { Tier } from "@/lib/types";

export const runtime = "nodejs";

export async function PATCH(request: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Admins only." }, { status: 403 });
  }

  try {
    const body = (await request.json()) as { key?: string; tier?: Tier; enabled?: boolean };
    if (!body.key) return NextResponse.json({ error: "Missing feature key." }, { status: 400 });
    if (body.tier && !["free", "pro"].includes(body.tier)) {
      return NextResponse.json({ error: "Bad tier." }, { status: 400 });
    }
    const feature = updateFeature(admin.id, body.key, { tier: body.tier, enabled: body.enabled });
    return NextResponse.json({ feature });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
