import { iconEl } from './chunk-SVGQYBMP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';

// src/components/empty.ts
var emptyDef = defineComponent({
  name: "empty",
  parts: ["root", "icon", "title", "description"],
  settings: { "icon-radius": "9px" }
});
var injectStyles = defineStyles(
  "vela-ui-empty-state",
  css`@layer vela.ui{[data-slot=empty]{text-align:center;color:${t.fg.muted};padding:28px 16px}[data-slot=empty]:where(:not([hidden])){flex-direction:column;justify-content:center;align-items:center;gap:8px;display:flex}[data-slot=empty-icon]{border-radius:${emptyDef.vars["icon-radius"]};background:${t.hover};width:32px;height:32px;color:${t.fg};padding:7px}[data-slot=empty-icon]>svg{width:18px;height:18px}[data-slot=empty-title]{color:${t.fg.bright};font-size:12.5px;font-weight:600}[data-slot=empty-description]{max-width:260px;font-size:11.5px;line-height:1.45}}`
);
function createEmpty(props) {
  injectStyles(document);
  let icon = null;
  if (props.icon) {
    icon = iconEl(props.icon, document);
    icon.dataset.slot = emptyDef.slot("icon");
  }
  const el = h(
    "div",
    { className: props.className, slot: emptyDef.slot("root") },
    icon,
    h("div", { slot: emptyDef.slot("title"), text: props.title }),
    props.description ? h("div", { slot: emptyDef.slot("description"), text: props.description }) : null,
    props.action ?? null
  );
  return { el, destroy: () => el.remove() };
}

export { createEmpty, emptyDef };
