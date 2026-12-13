import { NextResponse } from "next/server";
import { createSession } from "@/lib/auth";
import { logAudit } from "@/lib/db";
import { findUserByEmail, markLogin, verifyPassword } from "@/lib/store";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    if (!body.email || !body.password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const user = findUserByEmail(body.email);
    if (!user || !verifyPassword(user, body.password)) {
      return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
    }
    if (user.status !== "active") {
      return NextResponse.json(
        { error: "This account is suspended. Ask the administrator for access." },
        { status: 403 },
      );
    }

    await createSession({ id: user.id, role: user.role });
    markLogin(user.id);
    logAudit(user.id, "user.login", `${user.email} signed in`);
    return NextResponse.json({ ok: true, role: user.role });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
