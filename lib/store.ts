import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { getDb, logAudit } from "@/lib/db";
import type { Plan, Role, SavedPineScript, Tier, UserStatus } from "@/lib/types";

export type UserRow = {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: Role;
  plan: Plan;
  status: UserStatus;
  created_at: number;
  last_login_at: number | null;
};

export type PublicUser = Omit<UserRow, "password_hash">;

export type FeatureRow = {
  key: string;
  name: string;
  description: string;
  tier: Tier;
  enabled: number;
  sort_order: number;
};

export type GrantRow = { user_id: string; feature_key: string; enabled: number };

export type AuditRow = {
  id: string;
  actor_id: string | null;
  action: string;
  detail: string;
  created_at: number;
};

function strip(user: UserRow): PublicUser {
  const { password_hash: _hash, ...rest } = user;
  return rest;
}

export function findUserByEmail(email: string): UserRow | undefined {
  return getDb().prepare("SELECT * FROM users WHERE email = ?").get(email.trim().toLowerCase()) as
    | UserRow
    | undefined;
}

export function findUserById(id: string): UserRow | undefined {
  return getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
}

export function listUsers(): PublicUser[] {
  const rows = getDb()
    .prepare("SELECT * FROM users ORDER BY created_at ASC")
    .all() as UserRow[];
  return rows.map(strip);
}

export function createUser(input: { email: string; name: string; password: string }): PublicUser {
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  if (input.name.trim().length < 2) throw new Error("Name must be at least 2 characters.");
  if (input.password.length < 8) throw new Error("Password must be at least 8 characters.");
  if (findUserByEmail(email)) throw new Error("An account with this email already exists.");

  const id = crypto.randomUUID();
  getDb()
    .prepare(
      `INSERT INTO users (id, email, name, password_hash, role, plan, status, created_at)
       VALUES (?, ?, ?, ?, 'user', 'free', 'active', ?)`,
    )
    .run(id, email, input.name.trim(), bcrypt.hashSync(input.password, 10), Date.now());

  logAudit(null, "user.register", `New account ${email}`);
  return strip(findUserById(id)!);
}

export function verifyPassword(user: UserRow, password: string): boolean {
  return bcrypt.compareSync(password, user.password_hash);
}

export function markLogin(userId: string): void {
  getDb().prepare("UPDATE users SET last_login_at = ? WHERE id = ?").run(Date.now(), userId);
}

export function updateUser(
  actorId: string,
  userId: string,
  patch: { role?: Role; plan?: Plan; status?: UserStatus; password?: string },
): PublicUser {
  const user = findUserById(userId);
  if (!user) throw new Error("User not found.");

  const fields: string[] = [];
  const values: unknown[] = [];
  const notes: string[] = [];

  if (patch.role && patch.role !== user.role) {
    fields.push("role = ?");
    values.push(patch.role);
    notes.push(`role ${user.role} -> ${patch.role}`);
  }
  if (patch.plan && patch.plan !== user.plan) {
    fields.push("plan = ?");
    values.push(patch.plan);
    notes.push(`plan ${user.plan} -> ${patch.plan}`);
  }
  if (patch.status && patch.status !== user.status) {
    fields.push("status = ?");
    values.push(patch.status);
    notes.push(`status ${user.status} -> ${patch.status}`);
  }
  if (patch.password) {
    if (patch.password.length < 8) throw new Error("Password must be at least 8 characters.");
    fields.push("password_hash = ?");
    values.push(bcrypt.hashSync(patch.password, 10));
    notes.push("password reset");
  }
  if (!fields.length) return strip(user);

  getDb()
    .prepare(`UPDATE users SET ${fields.join(", ")} WHERE id = ?`)
    .run(...values, userId);
  logAudit(actorId, "user.update", `${user.email}: ${notes.join(", ")}`);
  return strip(findUserById(userId)!);
}

export function listFeatures(): FeatureRow[] {
  return getDb()
    .prepare("SELECT * FROM features ORDER BY sort_order ASC, key ASC")
    .all() as FeatureRow[];
}

export function updateFeature(
  actorId: string,
  key: string,
  patch: { tier?: Tier; enabled?: boolean },
): FeatureRow {
  const feature = getDb().prepare("SELECT * FROM features WHERE key = ?").get(key) as
    | FeatureRow
    | undefined;
  if (!feature) throw new Error("Feature not found.");

  const fields: string[] = [];
  const values: unknown[] = [];
  const notes: string[] = [];

  if (patch.tier && patch.tier !== feature.tier) {
    fields.push("tier = ?");
    values.push(patch.tier);
    notes.push(`tier ${feature.tier} -> ${patch.tier}`);
  }
  if (typeof patch.enabled === "boolean" && Number(patch.enabled) !== feature.enabled) {
    fields.push("enabled = ?");
    values.push(patch.enabled ? 1 : 0);
    notes.push(patch.enabled ? "enabled" : "disabled");
  }
  if (fields.length) {
    getDb()
      .prepare(`UPDATE features SET ${fields.join(", ")} WHERE key = ?`)
      .run(...values, key);
    logAudit(actorId, "feature.update", `${key}: ${notes.join(", ")}`);
  }
  return getDb().prepare("SELECT * FROM features WHERE key = ?").get(key) as FeatureRow;
}

export function listGrants(userId?: string): GrantRow[] {
  if (userId) {
    return getDb()
      .prepare("SELECT * FROM user_features WHERE user_id = ?")
      .all(userId) as GrantRow[];
  }
  return getDb().prepare("SELECT * FROM user_features").all() as GrantRow[];
}

/** enabled = true grants access, false blocks it, null removes the override. */
export function setGrant(
  actorId: string,
  userId: string,
  featureKey: string,
  enabled: boolean | null,
): void {
  const user = findUserById(userId);
  if (!user) throw new Error("User not found.");
  const feature = getDb().prepare("SELECT key FROM features WHERE key = ?").get(featureKey);
  if (!feature) throw new Error("Feature not found.");

  if (enabled === null) {
    getDb()
      .prepare("DELETE FROM user_features WHERE user_id = ? AND feature_key = ?")
      .run(userId, featureKey);
    logAudit(actorId, "grant.clear", `${user.email} / ${featureKey}: back to plan default`);
  } else {
    getDb()
      .prepare(
        `INSERT INTO user_features (user_id, feature_key, enabled) VALUES (?, ?, ?)
         ON CONFLICT(user_id, feature_key) DO UPDATE SET enabled = excluded.enabled`,
      )
      .run(userId, featureKey, enabled ? 1 : 0);
    logAudit(actorId, "grant.set", `${user.email} / ${featureKey}: ${enabled ? "granted" : "blocked"}`);
  }
}

export function listWatchlist(userId: string): string[] {
  const rows = getDb()
    .prepare("SELECT symbol FROM watchlist WHERE user_id = ? ORDER BY created_at ASC")
    .all(userId) as { symbol: string }[];
  return rows.map((r) => r.symbol);
}

export function addWatchlist(userId: string, symbol: string): void {
  getDb()
    .prepare(
      `INSERT INTO watchlist (id, user_id, symbol, created_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, symbol) DO NOTHING`,
    )
    .run(crypto.randomUUID(), userId, symbol.toUpperCase(), Date.now());
}

export function removeWatchlist(userId: string, symbol: string): void {
  getDb()
    .prepare("DELETE FROM watchlist WHERE user_id = ? AND symbol = ?")
    .run(userId, symbol.toUpperCase());
}

// ── saved Pine scripts ────────────────────────────────────────

export function listPineScripts(userId: string): SavedPineScript[] {
  const rows = getDb()
    .prepare("SELECT id, name, source, updated_at FROM pine_scripts WHERE user_id = ? ORDER BY updated_at DESC")
    .all(userId) as { id: string; name: string; source: string; updated_at: number }[];
  return rows.map((row) => ({ id: row.id, name: row.name, source: row.source, savedAt: row.updated_at }));
}

/** Add a script, or replace the user's script with the same name. */
export function savePineScript(userId: string, name: string, source: string): SavedPineScript[] {
  const now = Date.now();
  const existing = getDb()
    .prepare("SELECT id FROM pine_scripts WHERE user_id = ? AND lower(name) = lower(?)")
    .get(userId, name) as { id: string } | undefined;
  if (existing) {
    getDb()
      .prepare("UPDATE pine_scripts SET name = ?, source = ?, updated_at = ? WHERE id = ?")
      .run(name, source, now, existing.id);
  } else {
    getDb()
      .prepare("INSERT INTO pine_scripts (id, user_id, name, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
      .run(crypto.randomUUID(), userId, name, source, now, now);
  }
  return listPineScripts(userId);
}

export function deletePineScript(userId: string, id: string): SavedPineScript[] {
  getDb().prepare("DELETE FROM pine_scripts WHERE user_id = ? AND id = ?").run(userId, id);
  return listPineScripts(userId);
}

// ── chart state (drawings, view and indicator ledger) ──────────

export function getChartState(userId: string): string | null {
  const row = getDb().prepare("SELECT document FROM chart_state WHERE user_id = ?").get(userId) as
    | { document: string }
    | undefined;
  return row?.document ?? null;
}

export function setChartState(userId: string, document: string): void {
  getDb()
    .prepare(
      `INSERT INTO chart_state (user_id, document, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET document = excluded.document, updated_at = excluded.updated_at`,
    )
    .run(userId, document, Date.now());
}

export function listAudit(limit = 25): AuditRow[] {
  return getDb()
    .prepare("SELECT * FROM audit_log ORDER BY created_at DESC LIMIT ?")
    .all(limit) as AuditRow[];
}

export function adminStats() {
  const db = getDb();
  const total = (db.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number }).n;
  const active = (db.prepare("SELECT COUNT(*) AS n FROM users WHERE status = 'active'").get() as { n: number }).n;
  const pro = (db.prepare("SELECT COUNT(*) AS n FROM users WHERE plan = 'pro'").get() as { n: number }).n;
  const admins = (db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'").get() as { n: number }).n;
  return { total, active, pro, admins, suspended: total - active };
}
