import { createKbd } from './chunk-FYVQO5TN.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import { variants } from './chunk-LZWZV2ZS.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { css, defineStyles } from './chunk-XBEL4K33.js';

// src/components/button.ts
var buttonDef = defineComponent({
  name: "button",
  parts: ["root", "icon", "keys"],
  settings: {
    radius: t.radius.md,
    height: "34px",
    "height-xs": "26px",
    "height-sm": "30px",
    "height-lg": "40px",
    "font-size": "14px",
    "font-size-xs": "12px",
    "font-size-sm": "13px"
  }
});
var buttonVariants = variants({
  variant: ["default", "outline", "secondary", "ghost", "destructive", "link", "up", "down", "favorite"],
  size: ["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"]
});
var BUTTON_STYLE_ID = "vela-ui-button";
var BUTTON_CSS = css`@layer vela.ui{[data-slot=button]{cursor:pointer;height:${buttonDef.vars.height};border-radius:${buttonDef.vars.radius};border:1px solid ${t.border.strong};color:${t.fg};font-weight:400;font-size:${buttonDef.vars["font-size"]};white-space:nowrap;transition:background ${t.dur.fast} ease, color ${t.dur.fast} ease, opacity ${t.dur.fast} ease, border-color ${t.dur.fast} ease;background:0 0;padding:0 11px;font-family:inherit}[data-slot=button]:where(:not([hidden])){justify-content:center;align-items:center;gap:6px;display:inline-flex}[data-slot=button]>[data-icon]{flex:none;width:1em;height:1em;font-size:16px}[data-slot=button]>[data-icon]>svg{width:100%;height:100%}[data-slot=button][data-size=xs]>[data-icon],[data-slot=button][data-size=icon-xs]>[data-icon]{font-size:12px}[data-slot=button]>[data-keys]{flex:none;gap:2px}[data-slot=button]>[data-keys]:where(:not([hidden])){display:inline-flex}[data-slot=button]>[data-keys]>[data-slot=kbd]{border-color:${t.border};color:inherit;box-shadow:none;background:0 0}[data-slot=button][data-size=sm],[data-slot=button][data-size=icon-sm]{height:${buttonDef.vars["height-sm"]};font-size:${buttonDef.vars["font-size-sm"]}}[data-slot=button][data-size=xs],[data-slot=button][data-size=icon-xs]{height:${buttonDef.vars["height-xs"]};font-size:${buttonDef.vars["font-size-xs"]};border-radius:${t.radius.sm};padding:0 8px}[data-slot=button][data-size=lg],[data-slot=button][data-size=icon-lg]{height:${buttonDef.vars["height-lg"]};padding:0 14px}[data-slot=button][data-size=icon]{width:${buttonDef.vars.height};padding:0}[data-slot=button][data-size=icon-sm]{width:${buttonDef.vars["height-sm"]};padding:0}[data-slot=button][data-size=icon-xs]{width:${buttonDef.vars["height-xs"]};padding:0}[data-slot=button][data-size=icon-lg]{width:${buttonDef.vars["height-lg"]};padding:0}[data-slot=button]:disabled{cursor:default;opacity:.5}[data-slot=button]:focus-visible{outline:2px solid ${t.focus};outline-offset:1px}[data-slot=button]:not(:disabled):hover,[data-slot=button][aria-expanded=true]{background:${t.hover};color:${t.fg.bright};border-color:${t.fg.muted}}[data-slot=button][data-variant=default]{border-color:${t.selected.bg};background:${t.selected.bg};color:${t.selected.fg}}[data-slot=button][data-variant=default]:not(:disabled):hover,[data-slot=button][data-variant=default][aria-expanded=true]{background:${t.selected.bg};color:${t.selected.fg};opacity:.85;border-color:${t.selected.bg}}[data-slot=button][data-variant=secondary]{background:${t.surface.sunken};border-color:${t.border}}[data-slot=button][data-variant=secondary]:not(:disabled):hover,[data-slot=button][data-variant=secondary][aria-expanded=true]{border-color:${t.border.strong}}[data-slot=button][data-variant=ghost]{color:${t.fg.muted};border-color:#0000}[data-slot=button][data-variant=ghost]:not(:disabled):hover,[data-slot=button][data-variant=ghost][aria-expanded=true]{border-color:#0000}[data-slot=button][data-variant=destructive]{background:color-mix(in srgb, ${t.danger} 14%, transparent);color:${t.danger};border-color:#0000}[data-slot=button][data-variant=destructive]:not(:disabled):hover{background:color-mix(in srgb, ${t.danger} 24%, transparent);color:${t.danger};border-color:#0000}[data-slot=button][data-variant=link]{color:${t.accent};text-underline-offset:4px;background:0 0;border-color:#0000;padding-inline:0}[data-slot=button][data-variant=link]:not(:disabled):hover{color:${t.accent};background:0 0;border-color:#0000;text-decoration:underline}[data-slot=button][data-variant=up],[data-slot=button][data-variant=up]:not(:disabled):hover{background:${t.up};color:${t.fg.onFill};border-color:#0000}[data-slot=button][data-variant=down],[data-slot=button][data-variant=down]:not(:disabled):hover{background:${t.down};color:${t.fg.onFill};border-color:#0000}[data-slot=button][data-variant=up]:not(:disabled):hover,[data-slot=button][data-variant=down]:not(:disabled):hover{opacity:.88}[data-slot=button][data-pressed]{background:${t.active};color:${t.fg.bright}}[data-slot=button][data-variant=favorite]{color:${t.fg.muted};border-color:#0000}[data-slot=button][data-variant=favorite]:not(:disabled):hover{border-color:#0000}[data-slot=button][data-variant=favorite][data-pressed]{color:${t.highlight};background:0 0}[data-slot=button][data-variant=favorite][data-pressed]:where(:not(:disabled)):hover{background:${t.hover};color:${t.highlight}}}`;
var injectStyles = defineStyles(BUTTON_STYLE_ID, BUTTON_CSS);
var iconPart = (id, side) => {
  const el = iconEl(id, document);
  el.dataset.slot = buttonDef.slot("icon");
  el.dataset.icon = side;
  return el;
};
var keysPart = (keys, side) => keys?.length ? h("span", { slot: buttonDef.slot("keys"), data: { keys: side } }, ...keys.map((key) => createKbd({ text: key }).el)) : null;
var ButtonImpl = class {
  constructor(props) {
    injectStyles(document);
    const { variant, size } = buttonVariants.resolve(props);
    const favorite = variant === "favorite";
    this.iconOnly = size.startsWith("icon");
    this.label = props.label ?? props.text;
    this.controlled = props.pressed !== void 0;
    this.toggle = this.controlled || props.defaultPressed !== void 0 || props.onPressedChange !== void 0;
    this.pressedState = props.pressed ?? props.defaultPressed ?? (this.toggle ? false : void 0);
    this.icon = props.icon ?? (favorite ? "star" : void 0);
    this.iconPressed = props.iconPressed ?? (favorite ? "star-filled" : void 0);
    this.iconStart = this.icon ? iconPart(this.icon, "inline-start") : null;
    this.shownIcon = this.icon;
    this.textNode = !this.iconOnly && props.text !== void 0 ? document.createTextNode(props.text) : null;
    const onClick = (e) => {
      if (this.toggle) {
        const next = !this.pressedState;
        if (!this.controlled) this.setPressed(next);
        props.onPressedChange?.(next);
      }
      props.onClick?.(e);
    };
    this.el = h(
      "button",
      {
        className: props.className ? `vela-btn ${props.className}` : "vela-btn",
        slot: buttonDef.slot("root"),
        attrs: { type: "button", ...buttonVariants({ variant, size }) },
        on: this.toggle || props.onClick ? { click: onClick } : void 0
      },
      this.iconStart,
      this.iconOnly ? null : keysPart(props.keys, "inline-start"),
      this.textNode,
      this.iconOnly ? null : keysPart(props.keysEnd, "inline-end"),
      props.iconEnd && !this.iconOnly ? iconPart(props.iconEnd, "inline-end") : null
    );
    this.el.disabled = props.disabled ?? false;
    this.paint();
  }
  get pressed() {
    return this.pressedState;
  }
  setPressed(pressed) {
    this.pressedState = pressed;
    this.paint();
  }
  setDisabled(disabled) {
    this.el.disabled = disabled;
  }
  setText(text) {
    this.label = text;
    if (this.textNode) this.textNode.data = text;
    this.paint();
  }
  destroy() {
  }
  paint() {
    const el = this.el;
    if (this.iconStart && this.iconPressed) {
      const icon = this.pressedState ? this.iconPressed : this.icon;
      if (icon !== this.shownIcon) {
        const next = iconPart(icon, "inline-start");
        this.iconStart.replaceWith(next);
        this.iconStart = next;
        this.shownIcon = icon;
      }
    }
    el.toggleAttribute("data-pressed", this.pressedState === true);
    if (this.pressedState === void 0) el.removeAttribute("aria-pressed");
    else el.setAttribute("aria-pressed", String(this.pressedState));
    if (this.iconOnly && this.label !== void 0) el.setAttribute("aria-label", this.label);
    else el.removeAttribute("aria-label");
  }
};
function createButton(props = {}) {
  return new ButtonImpl(props);
}

export { BUTTON_CSS, BUTTON_STYLE_ID, buttonDef, buttonVariants, createButton };
