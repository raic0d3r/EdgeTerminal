import { variants } from './chunk-LZWZV2ZS.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/figure.ts
var figureDef = defineComponent({
  name: "figure",
  parts: ["root", "label", "value", "sub"]
});
var figureVariants = variants({ tone: ["neutral", "profit", "loss"] });
function toneOf(n) {
  return n > 0 ? "profit" : n < 0 ? "loss" : "neutral";
}
var injectStyles = defineStyles(
  "vela-ui-figure",
  css`@layer vela.ui{[data-slot=figure]:where(:not([hidden])){flex-direction:column;gap:3px;min-width:0;display:flex}[data-slot=figure-label]{color:${t.fg.muted};white-space:nowrap;text-overflow:ellipsis;font-size:11px;overflow:hidden}[data-slot=figure-value]{color:${t.fg.bright};font-variant-numeric:tabular-nums;white-space:nowrap;font-size:14px;font-weight:600}[data-slot=figure-value]:is([data-tone=profit]>*){color:${t.profit}}[data-slot=figure-value]:is([data-tone=loss]>*){color:${t.loss}}[data-slot=figure-sub]{color:${t.fg.muted};font-variant-numeric:tabular-nums;font-size:11px}}`
);
function createFigure(props) {
  injectStyles(document);
  const value = h("span", { slot: figureDef.slot("value"), text: props.value ?? "\u2014" });
  const sub = h("span", { slot: figureDef.slot("sub"), text: props.sub ?? "" });
  sub.hidden = !props.sub;
  const el = h("div", { className: props.className, slot: figureDef.slot("root"), attrs: figureVariants(props) }, h("span", { slot: figureDef.slot("label"), text: props.label }), value, sub);
  return {
    el,
    set(next, tone = "neutral", line = null) {
      value.textContent = next;
      el.setAttribute("data-tone", tone);
      sub.textContent = line ?? "";
      sub.hidden = !line;
    },
    destroy: () => el.remove()
  };
}

export { createFigure, figureDef, figureVariants, toneOf };
