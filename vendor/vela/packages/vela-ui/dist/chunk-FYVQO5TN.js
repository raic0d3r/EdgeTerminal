import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';

// src/components/kbd.ts
var kbdDef = defineComponent({
  name: "kbd",
  parts: ["root"],
  settings: { radius: "5px", shadow: `inset 0 -1px 0 ${t.border}` }
});
var injectStyles = defineStyles(
  "vela-ui-kbd",
  css`@layer vela.ui{[data-slot=kbd]{border-radius:${kbdDef.vars.radius};border:1px solid ${t.border};border-bottom-color:color-mix(in srgb, ${t.fg.muted} 35%, transparent);background:${t.hover};min-width:18px;height:18px;color:${t.fg.bright};font:inherit;box-shadow:${kbdDef.vars.shadow};padding:0 4px;font-size:10px;font-weight:500;line-height:1}[data-slot=kbd]:where(:not([hidden])){justify-content:center;align-items:center;display:inline-flex}}`
);
function createKbd(props) {
  injectStyles(document);
  const el = h("kbd", { className: props.className, slot: kbdDef.slot("root"), text: props.text });
  return { el, destroy: () => el.remove() };
}
function shortcutKeys(shortcut) {
  return shortcut.split("+").map((key) => createKbd({ text: key }).el);
}

export { createKbd, kbdDef, shortcutKeys };
