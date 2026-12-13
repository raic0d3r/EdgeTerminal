import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { logAudit } from "@/lib/db";
import { SETTING_TELEGRAM, getSetting, setSetting } from "@/lib/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Admins only." }, { status: 403 });
  }
  return NextResponse.json({ telegramUrl: getSetting(SETTING_TELEGRAM) ?? "" });
}

export async function POST(request: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Admins only." }, { status: 403 });
  }

  try {
    const body = (await request.json()) as { telegramUrl?: string };
    const url = (body.telegramUrl ?? "").trim();
    if (url && !/^https?:\/\/[^\s]+$/i.test(url)) {
      return NextResponse.json(
        { error: "Enter a full link that starts with https://" },
        { status: 400 },
      );
    }
    setSetting(SETTING_TELEGRAM, url);
    logAudit(admin.id, "settings.update", url ? `Telegram link set to ${url}` : "Telegram link cleared");
    return NextResponse.json({ telegramUrl: url });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
