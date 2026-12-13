import { getDb } from "@/lib/db";

/** The admin-set Telegram invite link. */
export const SETTING_TELEGRAM = "telegram_url";

/** A setting value, or null when it was never set (or was cleared). */
export function getSetting(key: string): string | null {
  const row = getDb().prepare("SELECT value FROM settings WHERE key = ?").get(key) as
    | { value: string }
    | undefined;
  const value = row?.value?.trim();
  return value ? value : null;
}

/** Store a setting. An empty value deletes it. */
export function setSetting(key: string, value: string): void {
  const clean = value.trim();
  if (!clean) {
    getDb().prepare("DELETE FROM settings WHERE key = ?").run(key);
    return;
  }
  getDb()
    .prepare(
      `INSERT INTO settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    )
    .run(key, clean);
}
