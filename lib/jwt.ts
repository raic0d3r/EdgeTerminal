import { jwtVerify, SignJWT } from "jose";
import type { Role } from "@/lib/types";

export const SESSION_COOKIE = "et_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export function sessionSecret(): Uint8Array {
  const value =
    process.env.SESSION_SECRET ||
    "dev-only-secret-change-me-2f8c1a4e9b7d5c3f0a6e8b2d4c1f7a9e";
  return new TextEncoder().encode(value);
}

export async function signSession(user: { id: string; role: Role }): Promise<string> {
  return new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(sessionSecret());
}

export async function verifySession(
  token: string,
): Promise<{ userId: string; role: Role } | null> {
  try {
    const { payload } = await jwtVerify(token, sessionSecret(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return { userId: payload.sub, role: (payload.role as Role) ?? "user" };
  } catch {
    return null;
  }
}
