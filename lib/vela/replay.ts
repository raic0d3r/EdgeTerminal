"use client";

import {
  registerWidgetAction,
  unregisterWidgetAction,
  type WidgetContext,
} from "@luxalgo/vela/workspace";

/**
 * Bar replay for the chart: a topbar button that rewinds to an older bar, then a bar under
 * the chart with Play / Pause / Step / Stop. The replay itself is Vela's own `chart.replay`,
 * so indicators follow the revealed bars and live updates pause.
 */

const STYLE_ID = "et-replay-bar";

const CSS = `
.et-replay { display:flex; align-items:center; gap:8px; padding:6px 10px; font-size:12px; color:var(--vela-fg,#d3d6dd); border-top:1px solid var(--vela-border,#2a2f3a); background:var(--vela-bg,#0e1116); }
.et-replay-title { font-weight:700; letter-spacing:.06em; text-transform:uppercase; font-size:10px; color:#8b93a3; }
.et-replay-time { font-variant-numeric:tabular-nums; font-weight:600; }
.et-replay-left { color:#8b93a3; font-variant-numeric:tabular-nums; }
.et-replay button { appearance:none; border:1px solid var(--vela-border,#2a2f3a); background:transparent; color:var(--vela-fg,#d3d6dd); border-radius:6px; height:24px; min-width:26px; padding:0 8px; font:inherit; font-size:11px; cursor:pointer; }
.et-replay button:hover { border-color:#3ec7a5; color:#3ec7a5; }
.et-replay button.on { border-color:#3ec7a5; color:#3ec7a5; }
.et-replay .et-replay-spacer { flex:1; }
`;

type ReplayChart = {
  replay: {
    state: { active: boolean; playing: boolean; cursorTime: number | null; remaining: number; intervalMs: number };
    bounds: { first: number; last: number } | null;
    start: (opts: { from: number }) => Promise<void>;
    step: () => boolean;
    play: (ms?: number) => void;
    pause: () => void;
    stop: () => void;
  };
  on: (event: string, cb: (payload: unknown) => void) => () => void;
};

/** One strip per chart instance. */
const strips = new WeakMap<object, () => void>();

function pad(value: number): string {
  return value < 10 ? `0${value}` : `${value}`;
}

function stamp(ms: number | null): string {
  if (ms === null) return "—";
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(
    d.getUTCMinutes(),
  )}`;
}

function ensureStyle(doc: Document): void {
  if (doc.getElementById(STYLE_ID)) return;
  const el = doc.createElement("style");
  el.id = STYLE_ID;
  el.textContent = CSS;
  doc.head.appendChild(el);
}

function openReplay(ctx: WidgetContext): void {
  const chart = ctx.chart as unknown as ReplayChart;
  const docked = strips.get(chart);

  // A second press leaves replay mode.
  if (chart.replay.state.active) {
    chart.replay.stop();
    docked?.();
    strips.delete(chart);
    return;
  }

  const bounds = chart.replay.bounds;
  if (!bounds || bounds.last <= bounds.first) {
    ctx.toast("Not enough loaded bars to replay yet. Wait for the chart to finish loading.", "error");
    return;
  }

  // Start on a bar with history on both sides, like a replay session in other terminals.
  const span = bounds.last - bounds.first;
  const from = Math.round(bounds.first + span * 0.7);

  const mount = () => {
    if (!chart.replay.state.active) return;
    ensureStyle(ctx.host.ownerDocument);

    const bar = ctx.host.ownerDocument.createElement("div");
    bar.className = "et-replay";
    bar.innerHTML = `
      <span class="et-replay-title">Replay</span>
      <button type="button" data-act="play">Play</button>
      <button type="button" data-act="step">Step</button>
      <button type="button" data-act="stop">Stop</button>
      <span class="et-replay-time"></span>
      <span class="et-replay-left"></span>
      <span class="et-replay-spacer"></span>
    `;

    const timeEl = bar.querySelector(".et-replay-time") as HTMLElement;
    const leftEl = bar.querySelector(".et-replay-left") as HTMLElement;
    const playBtn = bar.querySelector('[data-act="play"]') as HTMLButtonElement;
    const paint = () => {
      const s = chart.replay.state;
      timeEl.textContent = stamp(s.cursorTime);
      leftEl.textContent = s.active ? `${s.remaining} bars left` : "";
      playBtn.textContent = s.playing ? "Pause" : "Play";
      playBtn.classList.toggle("on", s.playing);
    };

    const offs: (() => void)[] = [];
    for (const ev of ["replay:start", "replay:step", "replay:play", "replay:pause"]) {
      offs.push(chart.on(ev, paint));
    }
    offs.push(
      chart.on("replay:end", (payload: unknown) => {
        const reason = (payload as { reason?: string })?.reason;
        if (reason === "finished") ctx.toast("Replay finished: the last bar is on screen.", "info");
        cleanup();
      }),
    );

    const undock = ctx.dockStrip(bar);

    function cleanup() {
      for (const off of offs) off();
      offs.length = 0;
      undock();
      strips.delete(chart);
    }

    bar.addEventListener("click", (event) => {
      const act = (event.target as HTMLElement | null)?.closest("button")?.dataset.act;
      if (!act) return;
      if (act === "play") {
        if (chart.replay.state.playing) chart.replay.pause();
        else chart.replay.play(1000);
      } else if (act === "step") {
        if (!chart.replay.step()) ctx.toast("No more bars: the replay is at the end.", "info");
      } else if (act === "stop") {
        chart.replay.stop();
      }
      paint();
    });

    strips.set(chart, cleanup);
    paint();
  };

  void chart.replay
    .start({ from })
    .then(mount)
    .catch((error: unknown) => {
      ctx.toast(`Replay did not start: ${(error as Error).message}`, "error");
    });
}

let registered = false;

/** Register the Replay topbar button. Call before the workspace is built. */
export function registerReplayControl(): void {
  if (registered) return;
  registered = true;
  registerWidgetAction({
    id: "et-replay",
    target: "topbar",
    label: "Replay",
    icon: "replay",
    iconOnly: true,
    order: 5,
    run: openReplay,
  });
}

/** Remove the button (tests, hot reload). */
export function unregisterReplayControl(): void {
  unregisterWidgetAction("et-replay");
  registered = false;
}
