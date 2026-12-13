"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, CircleHelp, Sparkles, Trash2, X } from "lucide-react";
import type { SymbolInfo } from "@/lib/types";

const OPEN_KEY = "et.journal.open";
const TRADES_KEY = "et.trades.v1";

type Side = "long" | "short";
type Emotion = "Neutral" | "Confident" | "Fearful" | "Greedy" | "Frustrated";
type Session = "Asia" | "London" | "New York" | "Overlap";

type Trade = {
  id: string;
  symbol: string;
  side: Side;
  entry: number;
  size: number;
  stop: number | null;
  target: number | null;
  emotion: Emotion;
  session: Session;
  notes: string;
  createdAt: number;
  closedAt?: number;
  exit?: number;
};

const EMOTIONS: Emotion[] = ["Neutral", "Confident", "Fearful", "Greedy", "Frustrated"];
const SESSIONS: Session[] = ["Asia", "London", "New York", "Overlap"];

function points(trade: Trade): number | null {
  if (trade.exit === undefined) return null;
  return (trade.exit - trade.entry) * (trade.side === "long" ? 1 : -1);
}

function readTrades(): Trade[] {
  try {
    const raw = window.localStorage.getItem(TRADES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Trade[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** A local trade journal with simple analytics from the saved trades. */
export function TradeJournal({
  symbols,
  symbol,
  digits,
  price,
}: {
  symbols: SymbolInfo[];
  symbol: string;
  digits: number;
  price: number | null;
}) {
  const [open, setOpen] = useState(true);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [side, setSide] = useState<Side>("long");
  const [asset, setAsset] = useState(symbol);
  const [entry, setEntry] = useState("");
  const [size, setSize] = useState("1");
  const [stop, setStop] = useState("");
  const [target, setTarget] = useState("");
  const [emotion, setEmotion] = useState<Emotion>("Neutral");
  const [session, setSession] = useState<Session>("New York");
  const [notes, setNotes] = useState("");
  const [insights, setInsights] = useState(false);
  const [guide, setGuide] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(OPEN_KEY) === "closed") setOpen(false);
    } catch {
      /* storage can be off; the section then opens by default */
    }
    setTrades(readTrades());
  }, []);

  useEffect(() => {
    if (!entry && price !== null) setEntry(price.toFixed(digits));
  }, [digits, entry, price]);

  useEffect(() => {
    setAsset(symbol);
  }, [symbol]);

  function persist(next: Trade[]) {
    setTrades(next);
    try {
      window.localStorage.setItem(TRADES_KEY, JSON.stringify(next));
    } catch {
      /* a full or blocked storage keeps the list in memory only */
    }
  }

  function toggle() {
    setOpen((value) => {
      const next = !value;
      try {
        window.localStorage.setItem(OPEN_KEY, next ? "open" : "closed");
      } catch {
        /* ignore a blocked storage */
      }
      return next;
    });
  }

  function save() {
    const entryValue = Number(entry);
    const sizeValue = Number(size);
    if (!Number.isFinite(entryValue) || entryValue <= 0 || !Number.isFinite(sizeValue) || sizeValue <= 0) return;
    const trade: Trade = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      symbol: asset,
      side,
      entry: entryValue,
      size: sizeValue,
      stop: Number(stop) > 0 ? Number(stop) : null,
      target: Number(target) > 0 ? Number(target) : null,
      emotion,
      session,
      notes: notes.trim(),
      createdAt: Date.now(),
    };
    persist([trade, ...trades]);
    setNotes("");
    setStop("");
    setTarget("");
  }

  function closeTrade(id: string) {
    if (price === null) return;
    persist(
      trades.map((trade) =>
        trade.id === id ? { ...trade, exit: Number(price.toFixed(digits)), closedAt: Date.now() } : trade,
      ),
    );
  }

  function remove(id: string) {
    persist(trades.filter((trade) => trade.id !== id));
  }

  const stats = useMemo(() => {
    const closed = trades.filter((trade) => trade.exit !== undefined);
    const wins = closed.filter((trade) => (points(trade) ?? 0) > 0).length;
    const losses = closed.filter((trade) => (points(trade) ?? 0) < 0).length;
    const decided = wins + losses;
    const rValues = closed
      .map((trade) => {
        if (!trade.stop) return null;
        const risk = Math.abs(trade.entry - trade.stop);
        return risk > 0 ? (points(trade) ?? 0) / risk : null;
      })
      .filter((value): value is number => value !== null);
    return {
      total: trades.length,
      open: trades.length - closed.length,
      wins,
      losses,
      winRate: decided ? Math.round((wins / decided) * 100) : null,
      avgR: rValues.length ? rValues.reduce((sum, value) => sum + value, 0) / rValues.length : null,
    };
  }, [trades]);

  const analysis = useMemo(() => {
    const closed = trades.filter((trade) => trade.exit !== undefined);
    if (closed.length === 0) {
      return ["Close at least one trade to see patterns in your results."];
    }
    const lines: string[] = [];
    const longs = closed.filter((trade) => trade.side === "long");
    const shorts = closed.filter((trade) => trade.side === "short");
    const winRate = (list: Trade[]) =>
      list.length ? Math.round((list.filter((trade) => (points(trade) ?? 0) > 0).length / list.length) * 100) : 0;

    if (longs.length && shorts.length) {
      lines.push(
        `Long trades won ${winRate(longs)}% of the time. Short trades won ${winRate(shorts)}%.`,
      );
    }
    const bySession = SESSIONS.map((name) => ({
      name,
      trades: closed.filter((trade) => trade.session === name),
    }))
      .filter((row) => row.trades.length > 0)
      .map((row) => ({ name: row.name, rate: winRate(row.trades), count: row.trades.length }))
      .sort((a, b) => b.rate - a.rate);
    if (bySession.length) {
      lines.push(
        `Your best session is ${bySession[0].name} at ${bySession[0].rate}% win rate (${bySession[0].count} trade${bySession[0].count === 1 ? "" : "s"}).`,
      );
    }
    if (stats.avgR !== null) {
      lines.push(`Average result is ${stats.avgR >= 0 ? "+" : ""}${stats.avgR.toFixed(2)}R across ${closed.length} closed trades.`);
    }
    const worstEmotion = EMOTIONS.map((name) => ({
      name,
      losses: closed.filter((trade) => trade.emotion === name && (points(trade) ?? 0) < 0).length,
    })).sort((a, b) => b.losses - a.losses)[0];
    if (worstEmotion && worstEmotion.losses > 0) {
      lines.push(`${worstEmotion.losses} losing trade${worstEmotion.losses === 1 ? "" : "s"} were logged with "${worstEmotion.name}" emotion.`);
    }
    return lines;
  }, [stats.avgR, trades]);

  return (
    <section className="jnl-section">
      <button
        type="button"
        className="liq-toggle"
        onClick={toggle}
        aria-expanded={open}
        title={open ? "Hide this section" : "Show this section"}
      >
        <span className="liq-toggle-title">
          Trade Journal &amp; Analytics <span className="vp-mark">JNL</span>
        </span>
        <span className="liq-toggle-icon">
          <ChevronDown size={16} />
        </span>
      </button>

      {open && (
        <div className="card jnl-card">
          <div className="jnl-form">
            <div className="jnl-title">New Trade Entry</div>
            <div className="jnl-grid">
              <label>
                <span className="tiny">Asset</span>
                <select className="select" value={asset} onChange={(event) => setAsset(event.target.value)}>
                  {symbols.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="tiny">Side</span>
                <select className="select" value={side} onChange={(event) => setSide(event.target.value as Side)}>
                  <option value="long">Long</option>
                  <option value="short">Short</option>
                </select>
              </label>
              <label>
                <span className="tiny">Entry price</span>
                <input className="jnl-input" inputMode="decimal" value={entry} onChange={(event) => setEntry(event.target.value)} />
              </label>
              <label>
                <span className="tiny">Size (lots)</span>
                <input className="jnl-input" inputMode="decimal" value={size} onChange={(event) => setSize(event.target.value)} />
              </label>
              <label>
                <span className="tiny">Stop</span>
                <input className="jnl-input" inputMode="decimal" value={stop} onChange={(event) => setStop(event.target.value)} placeholder="Optional" />
              </label>
              <label>
                <span className="tiny">Target</span>
                <input className="jnl-input" inputMode="decimal" value={target} onChange={(event) => setTarget(event.target.value)} placeholder="Optional" />
              </label>
              <label>
                <span className="tiny">Emotion</span>
                <select className="select" value={emotion} onChange={(event) => setEmotion(event.target.value as Emotion)}>
                  {EMOTIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="tiny">Session</span>
                <select className="select" value={session} onChange={(event) => setSession(event.target.value as Session)}>
                  {SESSIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label className="jnl-notes">
                <span className="tiny">Notes</span>
                <input
                  className="jnl-input"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="e.g. confluence at 15m order block"
                />
              </label>
            </div>
            <button className="btn primary jnl-save" onClick={save}>
              Log trade &amp; capture chart context
            </button>
            <p className="liq-text">
              Records the selected symbol, price and your notes. Browser security stops a screenshot of the chart.
            </p>
          </div>

          <div className="jnl-block">
            <div className="jnl-block-head">
              <b>
                <Sparkles size={13} /> Trading insights
              </b>
              <button className="btn sm" onClick={() => setInsights((value) => !value)}>
                {insights ? <ChevronUp size={13} /> : <Sparkles size={13} />} {insights ? "Hide analysis" : "Generate analysis"}
              </button>
            </div>
            {insights && (
              <ul className="jnl-insights">
                {analysis.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
            <p className="liq-text">
              Insights use simple rules on your saved trades. They are not AI predictions and not trading advice.
            </p>
          </div>

          <div className="jnl-stats">
            <div className="jnl-stat">
              <span className="tiny">Total trades</span>
              <b>{stats.total}</b>
            </div>
            <div className="jnl-stat">
              <span className="tiny">Open</span>
              <b>{stats.open}</b>
            </div>
            <div className="jnl-stat">
              <span className="tiny">Win rate</span>
              <b>{stats.winRate === null ? "—" : `${stats.winRate}%`}</b>
            </div>
            <div className="jnl-stat">
              <span className="tiny">Wins / Losses</span>
              <b>
                <span className="bull">{stats.wins}</span> / <span className="bear">{stats.losses}</span>
              </b>
            </div>
          </div>

          <div className="jnl-recent-head">
            <button type="button" className="jnl-guide" onClick={() => setGuide((value) => !value)}>
              <CircleHelp size={13} /> Recent trades {guide ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
            <span className="tiny">{trades.length} saved locally</span>
          </div>

          {guide && (
            <p className="liq-text">
              A trade stays open until you close it. The close button uses the latest chart price for that symbol. You
              can delete any row.
            </p>
          )}

          {trades.length === 0 ? (
            <p className="liq-text jnl-empty">No trades logged yet.</p>
          ) : (
            <div className="jnl-table">
              <div className="jnl-row head">
                <span>Symbol</span>
                <span>Side</span>
                <span>Entry</span>
                <span>Exit</span>
                <span>Size</span>
                <span>Points</span>
                <span>Date</span>
                <span />
              </div>
              {trades.slice(0, 12).map((trade) => {
                const result = points(trade);
                return (
                  <Fragment key={trade.id}>
                    <div className="jnl-row">
                      <span>{trade.symbol}</span>
                      <span className={trade.side === "long" ? "bull" : "bear"}>{trade.side === "long" ? "Long" : "Short"}</span>
                      <span>{trade.entry.toFixed(digits)}</span>
                      <span>{trade.exit === undefined ? "—" : trade.exit.toFixed(digits)}</span>
                      <span>{trade.size}</span>
                      <span className={result === null ? "" : result >= 0 ? "bull" : "bear"}>
                        {result === null ? "Open" : `${result >= 0 ? "+" : ""}${result.toFixed(2)}`}
                      </span>
                      <span className="tiny">
                        {new Date(trade.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}
                      </span>
                      <span className="jnl-actions">
                        {trade.exit === undefined && (
                          <button className="btn sm ghost" onClick={() => closeTrade(trade.id)} disabled={price === null}>
                            <X size={12} /> Close
                          </button>
                        )}
                        <button className="jnl-del" onClick={() => remove(trade.id)} title="Delete this trade" aria-label="Delete this trade">
                          <Trash2 size={12} />
                        </button>
                      </span>
                    </div>
                  </Fragment>
                );
              })}
            </div>
          )}

          <div className="jnl-foot">
            <span>Saved in this browser</span>
            <span>Journal records are local to this device and browser.</span>
          </div>
        </div>
      )}
    </section>
  );
}
