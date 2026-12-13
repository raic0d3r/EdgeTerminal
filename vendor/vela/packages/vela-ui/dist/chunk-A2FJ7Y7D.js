// src/lib/chart.ts
function niceStep(range, ticks) {
  const raw = range / Math.max(1, ticks);
  const mag = 10 ** Math.floor(Math.log10(raw || 1));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
}
function valueAxis(lo, hi, count) {
  const step = niceStep(hi - lo || 1, count);
  const min = Math.floor(lo / step) * step;
  const max = Math.ceil(hi / step) * step || step;
  const n = Math.round((max - min) / step);
  const digits = Math.max(0, -Math.floor(Math.log10(step)) + 2);
  const ticks = Array.from({ length: n + 1 }, (_, i) => Number((min + i * step).toFixed(digits)) || 0);
  return { min, max, step, ticks };
}
function compactNumber(v) {
  const a = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  if (a >= 1e6) return `${sign}${+(a / 1e6).toFixed(1)}M`;
  if (a >= 1e3) return `${sign}${+(a / 1e3).toFixed(1)}k`;
  return `${sign}${+a.toFixed(2)}`;
}
function escapeXml(s) {
  return s.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]);
}
function showTip(tip, content, box, x, y) {
  const wasHidden = tip.hidden;
  if (typeof content === "string") tip.textContent = content;
  else tip.replaceChildren(content);
  tip.hidden = false;
  tip.toggleAttribute("data-instant", wasHidden);
  const tw = tip.offsetWidth;
  const th = tip.offsetHeight;
  const GAP = 16;
  const left = x + GAP + tw <= box.w ? x + GAP : Math.max(0, x - GAP - tw);
  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(Math.max(0, Math.min(box.h - th, y - th / 2)))}px`;
}
var SVG_NS = "http://www.w3.org/2000/svg";
function chartFrame(rootSlot, tipSlot, className, draw) {
  const svg = document.createElementNS(SVG_NS, "svg");
  const tip = document.createElement("div");
  tip.dataset.slot = tipSlot;
  tip.hidden = true;
  const el = document.createElement("div");
  el.dataset.slot = rootSlot;
  if (className) el.className = className;
  el.append(svg, tip);
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(draw) : null;
  ro?.observe(el);
  return { el, svg, tip, disconnect: () => ro?.disconnect() };
}

export { chartFrame, compactNumber, escapeXml, niceStep, showTip, valueAxis };
