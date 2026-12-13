import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  signSession,
  verifySession,
} from "@/lib/jwt";
import { findUserById, markLogin, type PublicUser, type UserRow } from "@/lib/store";
import type { Role } from "@/lib/types";

export async function createSession(user: { id: string; role: Role }): Promise<void> {
  const token = await signSession(user);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, sessionCookieOptions());
}

/**
 * The preview panel shows the app inside a frame on another site. A "lax" cookie is
 * blocked there, so the browser drops it after login. "none" works everywhere; a
 * Secure cookie is still accepted on http://localhost.
 */
function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "none" as const,
    secure: true,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
}

export async function readSession(): Promise<{ userId: string; role: Role } | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  const session = await readSession();
  if (!session) return null;
  const user = findUserById(session.userId);
  if (!user || user.status !== "active") return null;
  const { password_hash: _hash, ...rest } = user as UserRow;
  return rest;
}

export async function requireUser(): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<PublicUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/dashboard");
  return user;
}

export function recordLogin(userId: string): void {
  markLogin(userId);
}
