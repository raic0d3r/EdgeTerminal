import { NextResponse } from "next/server";
import { createSession } from "@/lib/auth";
import { createUser } from "@/lib/store";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; name?: string; password?: string };
    if (!body.email || !body.name || !body.password) {
      return NextResponse.json({ error: "Name, email and password are required." }, { status: 400 });
    }
    const user = createUser({ email: body.email, name: body.name, password: body.password });
    await createSession({ id: user.id, role: user.role });
    return NextResponse.json({ user });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
