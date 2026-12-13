"use client";

import { registerSidePanel, type SidePanelHandle } from "@luxalgo/vela/workspace";
import type { DepthLevel, DepthSnapshot } from "@/lib/market/depth";

const STYLE_ID = "et-depth-panel";

const CSS = `
.et-dom { display:flex; flex-direction:column; height:100%; font-size:12px; color:var(--vela-fg,#d3d6dd); }
.et-dom-head { display:flex; align-items:center; gap:8px; padding:10px 12px 6px; }
.et-dom-sym { font-weight:700; font-size:13px; letter-spacing:.02em; }
.et-dom-badge { margin-left:auto; font-size:9px; font-weight:700; letter-spacing:.08em; padding:2px 6px; border-radius:4px; border:1px solid var(--vela-border,#2a2f3a); color:var(--vela-fg-muted,#8b93a3); }
.et-dom-badge.live { color:#31c48d; border-color:#1f5c46; }
.et-dom-spread { display:flex; justify-content:space-between; padding:0 12px 8px; color:var(--vela-fg-muted,#8b93a3); font-size:11px; }
.et-dom-spread b { color:var(--vela-fg,#d3d6dd); font-variant-numeric:tabular-nums; }
.et-dom-book { flex:1; overflow:auto; padding:0 6px; }
.et-dom-side { display:flex; flex-direction:column; gap:1px; }
.et-dom-row { position:relative; display:flex; align-items:center; gap:8px; height:14px; padding:0 6px; border-radius:3px; font-size:11px; }
.et-dom-row i { position:absolute; right:0; top:1px; bottom:1px; border-radius:3px; opacity:.5; }
.et-dom-row.ask i { background:rgba(239,83,80,.35); }
.et-dom-row.bid i { background:rgba(38,166,154,.35); }
.et-dom-row .px { position:relative; font-variant-numeric:tabular-nums; font-weight:600; }
.et-dom-row.ask .px { color:#ef7070; }
.et-dom-row.bid .px { color:#3ec7a5; }
.et-dom-row .sz { position:relative; margin-left:auto; color:var(--vela-fg-muted,#8b93a3); font-variant-numeric:tabular-nums; font-size:11px; }
.et-dom-mid { display:flex; justify-content:space-between; padding:4px 6px; margin:3px 0; border-top:1px solid var(--vela-border,#2a2f3a); border-bottom:1px solid var(--vela-border,#2a2f3a); font-variant-numeric:tabular-nums; font-weight:600; }
.et-dom-note { padding:8px 12px 12px; color:var(--vela-fg-muted,#8b93a3); font-size:10px; line-height:1.4; }
.et-dom-note.error { color:#ef7070; }
`;

function digitsOf(values: (number | null)[]): number {
  for (const value of values) {
    if (value === null) continue;
    const text = String(value);
    const dot = text.indexOf(".");
    if (dot >= 0) return text.length - dot - 1;
  }
  return 2;
}

function sizeText(size: number): string {
  if (size >= 100) return size.toFixed(0);
  if (size >= 10) return size.toFixed(1);
  return size.toFixed(2);
}

function row(level: DepthLevel, side: "bid" | "ask", max: number, digits: number): string {
  const width = Math.max(3, Math.min(100, (level.size / max) * 100));
  return `<div class="et-dom-row ${side}"><i style="width:${width.toFixed(1)}%"></i><span class="px">${level.price.toFixed(digits)}</span><span class="sz">${sizeText(level.size)}</span></div>`;
}

function bookHtml(snapshot: DepthSnapshot): string {
  const digits = digitsOf([snapshot.bid, snapshot.ask, ...snapshot.bids.map((b) => b.price)]);
  const max = Math.max(1, ...snapshot.bids.map((b) => b.size), ...snapshot.asks.map((a) => a.size));
  const asks = [...snapshot.asks].reverse();
  const spread =
    snapshot.bid !== null && snapshot.ask !== null ? (snapshot.ask - snapshot.bid).toFixed(digits) : "—";
  const mid =
    snapshot.bid !== null && snapshot.ask !== null ? ((snapshot.bid + snapshot.ask) / 2).toFixed(digits) : "—";

  return `
    <div class="et-dom-head">
      <span class="et-dom-sym">${snapshot.symbol}</span>
      <span class="et-dom-badge ${snapshot.source === "live" ? "live" : ""}">${snapshot.source === "live" ? "LIVE" : "DEMO"}</span>
    </div>
    <div class="et-dom-spread"><span>Spread</span><b>${spread}</b></div>
    <div class="et-dom-book">
      <div class="et-dom-side">${asks.map((a) => row(a, "ask", max, digits)).join("")}</div>
      <div class="et-dom-mid"><span>${snapshot.bid !== null ? snapshot.bid.toFixed(digits) : "—"}</span><span>${snapshot.ask !== null ? snapshot.ask.toFixed(digits) : "—"}</span></div>
      <div class="et-dom-side">${snapshot.bids.map((b) => row(b, "bid", max, digits)).join("")}</div>
    </div>
    <div class="et-dom-note">${snapshot.note ?? `Size in lots. Mid ${mid}.`}</div>
  `;
}

let registered = false;

/** Register the depth (DOM ladder) panel with Vela. Call before the workspace is built. */
export function registerDepthPanel(): void {
  if (registered) return;
  registered = true;

  registerSidePanel({
    id: "dom",
    title: "Depth",
    icon: "datawindow",
    order: 20,
    width: 250,
    minWidth: 200,
    maxWidth: 360,
    placement: "chart",
    mount(ctx, body) {
      const style = body.ownerDocument.getElementById(STYLE_ID);
      if (!style) {
        const el = body.ownerDocument.createElement("style");
        el.id = STYLE_ID;
        el.textContent = CSS;
        body.ownerDocument.head.appendChild(el);
      }

      const root = body.ownerDocument.createElement("div");
      root.className = "et-dom";
      root.innerHTML = `<div class="et-dom-note">Waiting for the chart…</div>`;
      body.appendChild(root);

      let source: EventSource | null = null;
      let offChart: (() => void) | null = null;
      let current = "";

      const close = () => {
        source?.close();
        source = null;
      };

      const subscribe = () => {
        const symbol = ctx.symbol;
        if (!symbol || symbol === current) return;
        current = symbol;
        close();
        root.innerHTML = `<div class="et-dom-note">Loading the book for ${symbol}…</div>`;
        const next = new EventSource(`/api/market/stream?symbol=${encodeURIComponent(symbol)}`);
        source = next;
        next.onmessage = (event) => {
          if (source !== next) return;
          try {
            const snapshot = JSON.parse(event.data) as DepthSnapshot;
            root.innerHTML = bookHtml(snapshot);
          } catch {
            /* keep the last good book */
          }
        };
        next.onerror = () => {
          if (source !== next) return;
          root.innerHTML = `<div class="et-dom-note error">The depth stream stopped. Retrying…</div>`;
        };
      };

      const onChart = (chart: { on?: (event: string, cb: () => void) => () => void }) => {
        offChart?.();
        offChart = null;
        if (!chart?.on) return;
        const off = chart.on("market:changed", () => {
          current = "";
          subscribe();
        });
        offChart = typeof off === "function" ? off : null;
      };

      // Open once so the ladder is visible with the chart.
      window.setTimeout(() => ctx.togglePanel("dom", true), 0);
      subscribe();

      const handle: SidePanelHandle = {
        onChart(chart) {
          onChart(chart as { on?: (event: string, cb: () => void) => () => void });
          current = "";
          subscribe();
        },
        onOpen() {
          subscribe();
        },
        destroy() {
          close();
          offChart?.();
        },
      };
      return handle;
    },
  });
}
