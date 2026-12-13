import { variants } from './chunk-LZWZV2ZS.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { css, defineStyles } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/badge.ts
var badgeDef = defineComponent({
  name: "badge",
  parts: ["root"],
  settings: { radius: "5px" }
});
var badgeVariants = variants({ variant: ["default", "secondary", "outline", "destructive", "up", "down"] });
var BADGE_STYLE_ID = "vela-ui-badge";
var BADGE_CSS = css`@layer vela.ui{[data-slot=badge]{box-sizing:border-box;border-radius:${badgeDef.vars.radius};white-space:nowrap;font-variant-numeric:tabular-nums;background:${t.selected.bg};height:20px;color:${t.selected.fg};border:1px solid #0000;align-items:center;gap:4px;padding:0 6px;font-size:12px;font-weight:500;line-height:1}[data-slot=badge]:where(:not([hidden])){display:inline-flex}[data-slot=badge][data-count]{border-radius:999px;justify-content:center;min-width:18px;height:18px;padding:0 5px;font-size:11px}[data-slot=badge][data-variant=secondary]{background:${t.hover};color:${t.fg.muted}}[data-slot=badge][data-variant=outline]{border-color:${t.border.strong};color:${t.fg};background:0 0}[data-slot=badge][data-variant=destructive]{background:color-mix(in srgb, ${t.danger} 18%, transparent);color:${t.danger}}[data-slot=badge][data-variant=up]{background:color-mix(in srgb, ${t.up} 18%, transparent);color:${t.up}}[data-slot=badge][data-variant=down]{background:color-mix(in srgb, ${t.down} 18%, transparent);color:${t.down}}}`;
var injectStyles = defineStyles(BADGE_STYLE_ID, BADGE_CSS);
var BadgeImpl = class {
  constructor(props) {
    injectStyles(document);
    this.el = h("span", {
      className: props.className ? `vela-badge ${props.className}` : "vela-badge",
      slot: badgeDef.slot("root"),
      attrs: badgeVariants(props),
      data: { count: props.count === true },
      text: props.text
    });
  }
  setText(text) {
    this.el.textContent = text;
  }
  setVariant(variant) {
    this.el.setAttribute("data-variant", variant);
  }
  destroy() {
  }
};
function createBadge(props) {
  return new BadgeImpl(props);
}

export { BADGE_CSS, BADGE_STYLE_ID, badgeDef, badgeVariants, createBadge };
