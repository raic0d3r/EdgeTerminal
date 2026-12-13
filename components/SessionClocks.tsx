"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock } from "lucide-react";

type Session = {
  id: string;
  name: string;
  /** Minutes after 00:00 UTC. */
  open: number;
  close: number;
  color: string;
};

const SESSIONS: Session[] = [
  { id: "sydney", name: "Sydney", open: 22 * 60, close: 7 * 60, color: "#38bdf8" },
  { id: "tokyo", name: "Tokyo / Asian", open: 0, close: 9 * 60, color: "#f59e0b" },
  { id: "london", name: "London", open: 8 * 60, close: 17 * 60, color: "#22c55e" },
  { id: "newyork", name: "New York", open: 13 * 60, close: 22 * 60, color: "#8b5cf6" },
];

function minutesOfDay(date: Date): number {
  return date.getUTCHours() * 60 + date.getUTCMinutes();
}

/** The FX week: closed from Friday 22:00 UTC to Sunday 22:00 UTC. */
function isWeekend(date: Date): boolean {
  const day = date.getUTCDay();
  const minutes = minutesOfDay(date);
  return day === 6 || (day === 5 && minutes >= 22 * 60) || (day === 0 && minutes < 22 * 60);
}

function isActive(session: Session, date: Date): boolean {
  const minutes = minutesOfDay(date);
  return session.open < session.close
    ? minutes >= session.open && minutes < session.close
    : minutes >= session.open || minutes < session.close;
}

function minutesUntil(target: number, date: Date): number {
  const now = minutesOfDay(date) + date.getUTCSeconds() / 60;
  let diff = target - now;
  if (diff <= 0) diff += 24 * 60;
  return diff;
}

function countdown(minutes: number): string {
  const whole = Math.max(0, Math.round(minutes));
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  return hours > 0 ? `${hours}h ${rest}m` : `${rest}m`;
}

/** A UTC time of day, shown in the visitor's own time zone. */
function localTime(utcMinutes: number, now: Date): string {
  const anchor = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, utcMinutes),
  );
  return anchor.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

export function SessionClocks() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  const zone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      return "your local time";
    }
  }, []);

  if (!now) {
    return (
      <div className="session-grid" aria-hidden>
        {SESSIONS.map((session) => (
          <div className="session-card" key={session.id}>
            <div className="session-top">
              <span className="session-name">{session.name}</span>
            </div>
            <div className="tiny">Loading…</div>
          </div>
        ))}
      </div>
    );
  }

  const weekend = isWeekend(now);

  return (
    <div className="session-block">
      <div className="session-head">
        <span className="row" style={{ gap: 7 }}>
          <Clock size={14} />
          <b>Session clocks</b>
        </span>
        <span className="tiny">Times in {zone}</span>
      </div>

      {weekend && (
        <div className="session-weekend">
          Market closed for the weekend. Trading resumes Sunday 22:00 UTC (
          {localTime(22 * 60, now)} your time).
        </div>
      )}

      <div className="session-grid">
        {SESSIONS.map((session) => {
          const open = !weekend && isActive(session, now);
          const next = open
            ? { text: "Closes", minutes: minutesUntil(session.close, now) }
            : { text: "Opens", minutes: minutesUntil(session.open, now) };

          return (
            <div className={`session-card${open ? " open" : ""}`} key={session.id}>
              <div className="session-top">
                <span className="session-name">
                  <i className="session-dot" style={{ background: session.color }} />
                  {session.name}
                </span>
                <span className={`session-state${open ? " open" : ""}`}>{open ? "Open" : "Closed"}</span>
              </div>
              <div className="session-times">
                <span>{localTime(session.open, now)}</span>
                <span className="muted">→</span>
                <span>{localTime(session.close, now)}</span>
              </div>
              <div className="session-next">
                {weekend
                  ? "Opens after the weekend"
                  : `${open ? "Closes" : "Opens"} in ${countdown(next.minutes)}`}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
