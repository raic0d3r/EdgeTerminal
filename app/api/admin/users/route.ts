import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { updateUser } from "@/lib/store";
import type { Plan, Role, UserStatus } from "@/lib/types";

export const runtime = "nodejs";

export async function PATCH(request: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Admins only." }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      userId?: string;
      role?: Role;
      plan?: Plan;
      status?: UserStatus;
      password?: string;
    };
    if (!body.userId) return NextResponse.json({ error: "Missing user." }, { status: 400 });
    if (body.role && !["user", "admin"].includes(body.role)) {
      return NextResponse.json({ error: "Bad role." }, { status: 400 });
    }
    if (body.plan && !["free", "pro"].includes(body.plan)) {
      return NextResponse.json({ error: "Bad plan." }, { status: 400 });
    }
    if (body.status && !["active", "suspended"].includes(body.status)) {
      return NextResponse.json({ error: "Bad status." }, { status: 400 });
    }
    if (body.userId === admin.id && (body.role === "user" || body.status === "suspended")) {
      return NextResponse.json({ error: "You cannot remove your own admin access." }, { status: 400 });
    }

    const user = updateUser(admin.id, body.userId, {
      role: body.role,
      plan: body.plan,
      status: body.status,
      password: body.password,
    });
    return NextResponse.json({ user });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
