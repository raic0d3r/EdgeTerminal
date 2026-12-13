import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/donut.ts
var donutDef = defineComponent({
  name: "donut",
  parts: ["root", "ring", "track", "segment", "figure", "caption", "legend", "item", "swatch", "label", "value"],
  settings: { "swatch-radius": "2px" }
});
var NS = "http://www.w3.org/2000/svg";
var R = 42;
var injectStyles = defineStyles(
  "vela-ui-donut",
  css`@layer vela.ui{[data-slot=donut]:where(:not([hidden])){align-items:center;gap:16px;display:flex}[data-slot=donut-ring]{flex:none}[data-slot=donut-track]{fill:none;stroke:${t.hover};stroke-width:12px}[data-slot=donut-segment]{fill:none;stroke-width:12px}[data-slot=donut-figure]{fill:${t.fg.bright};font-size:17px;font-weight:600}[data-slot=donut-caption]{fill:${t.fg.muted};font-size:10px}[data-slot=donut-legend]:where(:not([hidden])){flex-direction:column;gap:6px;min-width:140px;font-size:12px;display:flex}[data-slot=donut-item]:where(:not([hidden])){align-items:center;gap:8px;display:flex}[data-slot=donut-swatch]{border-radius:${donutDef.vars["swatch-radius"]};width:8px;height:8px}[data-slot=donut-label]{color:${t.fg.muted}}[data-slot=donut-value]{color:${t.fg.bright};font-variant-numeric:tabular-nums;margin-inline-start:auto;font-weight:600}}`
);
function svgPart(tag, part, attrs) {
  const el = document.createElementNS(NS, tag);
  el.setAttribute("data-slot", donutDef.slot(part));
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}
function createDonut(props) {
  injectStyles(document);
  const ring = svgPart("svg", "ring", { viewBox: "0 0 112 112", width: 112, height: 112, "aria-hidden": "true" });
  const legend = h("div", { slot: donutDef.slot("legend") });
  const el = h("div", { className: props.className, slot: donutDef.slot("root") }, ring, legend);
  const set = (segments, center, caption) => {
    const total = segments.reduce((a, s) => a + s.value, 0) || 1;
    const c = 2 * Math.PI * R;
    let offset = 0;
    const rings = [svgPart("circle", "track", { cx: 56, cy: 56, r: R })];
    for (const s of segments) {
      const len = s.value / total * c;
      if (len > 0) {
        const seg = svgPart("circle", "segment", { cx: 56, cy: 56, r: R, "stroke-dasharray": `${len} ${c - len}`, "stroke-dashoffset": -offset, transform: "rotate(-90 56 56)" });
        seg.style.stroke = s.color;
        rings.push(seg);
      }
      offset += len;
    }
    const figure = svgPart("text", "figure", { x: 56, y: caption ? 56 : 60, "text-anchor": "middle" });
    figure.textContent = center;
    rings.push(figure);
    if (caption) {
      const cap = svgPart("text", "caption", { x: 56, y: 73, "text-anchor": "middle" });
      cap.textContent = caption;
      rings.push(cap);
    }
    ring.replaceChildren(...rings);
    legend.replaceChildren(
      ...segments.map((s) => {
        const swatch = h("span", { slot: donutDef.slot("swatch") });
        swatch.style.background = s.color;
        return h("div", { slot: donutDef.slot("item") }, swatch, h("span", { slot: donutDef.slot("label"), text: s.label }), h("b", { slot: donutDef.slot("value"), text: String(s.value) }));
      })
    );
  };
  set(props.segments, props.center, props.caption);
  return { el, set, destroy: () => el.remove() };
}

export { createDonut, donutDef };
