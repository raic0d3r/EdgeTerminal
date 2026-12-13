import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/sparkline.ts
var sparklineDef = defineComponent({
  name: "sparkline",
  parts: ["root", "area", "baseline", "line"],
  settings: { "stroke-width": "1.25" }
});
var NS = "http://www.w3.org/2000/svg";
var injectStyles = defineStyles(
  "vela-ui-sparkline",
  css`@layer vela.ui{[data-slot=sparkline]{--_ink:${t.profit};overflow:visible}[data-slot=sparkline][data-tone=loss]{--_ink:${t.loss}}[data-slot=sparkline-line]{fill:none;stroke:var(--_ink);stroke-width:${sparklineDef.vars["stroke-width"]};stroke-linejoin:round}[data-slot=sparkline-area]{fill:color-mix(in srgb, var(--_ink) 14%, transparent)}[data-slot=sparkline-baseline]{stroke:${t.fg.faint};stroke-dasharray:1.5 2}}`
);
function part(name) {
  const el = document.createElementNS(NS, name === "baseline" ? "line" : "path");
  el.setAttribute("data-slot", sparklineDef.slot(name));
  return el;
}
function createSparkline(props) {
  injectStyles(document);
  const w = props.width ?? 56;
  const ht = props.height ?? 20;
  const el = document.createElementNS(NS, "svg");
  el.setAttribute("viewBox", `0 0 ${w} ${ht}`);
  el.setAttribute("width", String(w));
  el.setAttribute("height", String(ht));
  el.setAttribute("data-slot", sparklineDef.slot("root"));
  el.setAttribute("aria-hidden", "true");
  const draw = (values, baseline) => {
    el.replaceChildren();
    const pts = values.filter((v) => Number.isFinite(v));
    if (pts.length < 2) return;
    const ref = baseline ?? pts[0];
    let lo = Math.min(...pts, baseline ?? Infinity);
    let hi = Math.max(...pts, baseline ?? -Infinity);
    if (hi === lo) {
      hi += 1;
      lo -= 1;
    }
    const y = (v) => 1.5 + (ht - 3) * (1 - (v - lo) / (hi - lo));
    const x = (i) => i / (pts.length - 1) * w;
    const d = pts.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
    el.setAttribute("data-tone", pts[pts.length - 1] >= ref ? "profit" : "loss");
    if (props.area) {
      const area = part("area");
      area.setAttribute("d", `${d}L${w} ${ht}L0 ${ht}Z`);
      el.appendChild(area);
    }
    if (baseline != null) {
      const base = part("baseline");
      const by = y(baseline).toFixed(1);
      for (const [k, v] of [["x1", "0"], ["x2", String(w)], ["y1", by], ["y2", by]]) base.setAttribute(k, v);
      el.appendChild(base);
    }
    const line = part("line");
    line.setAttribute("d", d);
    el.appendChild(line);
  };
  draw(props.values, props.baseline ?? null);
  return {
    el,
    setValues: (values, baseline = props.baseline ?? null) => draw(values, baseline),
    destroy: () => el.remove()
  };
}

export { createSparkline, sparklineDef };
