import { openPopoverTrigger, closeOpenPopovers, Popover } from './chunk-UOMXJYFV.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';

// src/components/glyph-select.ts
function glyphSelectController(opts) {
  let value = opts.value;
  return {
    options: opts.options,
    get value() {
      return value;
    },
    setValue(v) {
      value = v;
    },
    optionOf(v) {
      return opts.options.find((o) => o.value === v);
    },
    pick(v) {
      value = v;
      opts.onChange?.(v);
      return v;
    }
  };
}
var WIDTH_FIELD_OPTIONS = [1, 2, 3, 4, 5];
function lineWidthGlyph(width) {
  return `<svg width="22" height="14" viewBox="0 0 22 14" fill="none"><line x1="2" y1="7" x2="20" y2="7" stroke="currentColor" stroke-width="${width}" stroke-linecap="round"/></svg>`;
}
function widthFieldOptions() {
  return WIDTH_FIELD_OPTIONS.map((w) => ({ value: w, label: `${w}px`, glyph: lineWidthGlyph(w) }));
}
var glyphSelectDef = defineComponent({
  name: "glyph-select",
  parts: ["root", "value", "icon", "content", "item"],
  settings: { radius: t.radius.md, "content-radius": t.radius.md, "focus-ring": `0 0 0 3px ${t.focus.soft}` }
});
var injectStyles = defineStyles(
  "vela-ui-glyph-select",
  css`@layer vela.ui{[data-slot=glyph-select]{border:1px solid ${t.border.strong};border-radius:${glyphSelectDef.vars.radius};cursor:pointer;height:34px;color:${t.fg.bright};transition:border-color ${t.dur.fast} ease, box-shadow ${t.dur.fast} ease;background:0 0;outline:2px solid #0000;flex:none;justify-self:start;align-items:center;gap:8px;padding-block:0;padding-inline:8px 26px;font-family:inherit;font-size:14px;position:relative}[data-slot=glyph-select]:where(:not([hidden])){display:inline-flex}[data-slot=glyph-select]:hover{border-color:${t.fg.muted}}[data-slot=glyph-select]:focus{border-color:${t.focus};box-shadow:${glyphSelectDef.vars["focus-ring"]}}[data-slot=glyph-select-icon]{inset-inline-end:8px;opacity:.55;color:inherit;pointer-events:none;line-height:0;display:flex;position:absolute;top:50%;transform:translateY(-50%)}[data-slot~=glyph-select-content]{background:${t.bg};border-radius:${glyphSelectDef.vars["content-radius"]};box-shadow:${t.shadow};color:${t.fg};font:14px ${t.font};border:none;flex-direction:column;gap:1px;padding:4px;display:flex}[data-slot=glyph-select-item]{border-radius:${t.radius.sm};min-width:96px;color:inherit;cursor:pointer;text-align:start;font:inherit;background:0 0;border:none;align-items:center;gap:8px;padding:7px 10px;display:flex}[data-slot=glyph-select-item]:hover{background:${t.hover}}[data-slot=glyph-select-item][data-active="1"]{background:${t.hover.strong};color:${t.fg.bright}}}`
);
var GlyphSelect = class {
  constructor(opts) {
    injectStyles(document);
    this.placement = opts;
    this.ctrl = glyphSelectController(opts);
    this.theme = opts.theme;
    this.get = opts.get ?? (() => this.ctrl.value);
    const trigger = h("button", { className: "vela-glyph-select", slot: glyphSelectDef.slot("root"), attrs: { type: "button", title: opts.title } });
    this.el = trigger;
    this.paint();
    trigger.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      trigger.focus({ preventScroll: true });
    });
    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      this.toggle();
    });
    trigger.addEventListener("vela-sync", () => {
      this.ctrl.setValue(this.get());
      this.paint();
    });
  }
  setValue(v) {
    this.ctrl.setValue(v);
    this.paint();
  }
  destroy() {
  }
  paint() {
    const opt = this.ctrl.optionOf(this.get());
    const glyph = h("span", { slot: glyphSelectDef.slot("value"), style: "display:flex" });
    glyph.innerHTML = opt?.glyph ?? "";
    const caret = h("span", { className: "vela-glyph-select-caret", slot: glyphSelectDef.slot("icon") }, iconEl("chevron-down", this.el.ownerDocument));
    this.el.replaceChildren(glyph, caret);
  }
  toggle() {
    if (openPopoverTrigger() === this.el) {
      closeOpenPopovers();
      return;
    }
    const current = this.get();
    const pop = new Popover({
      trigger: this.el,
      theme: this.theme,
      side: this.placement.side,
      align: this.placement.align ?? "end",
      sideOffset: this.placement.sideOffset ?? 6,
      alignOffset: this.placement.alignOffset,
      avoidCollisions: this.placement.avoidCollisions,
      collisionPadding: this.placement.collisionPadding,
      collisionBoundary: this.placement.collisionBoundary,
      className: "vela-glyph-select-pop",
      slot: glyphSelectDef.slot("content"),
      content: (el) => {
        el.style.font = `var(--vela-font-size-md) ${this.theme.fontFamily}`;
        for (const o of this.ctrl.options) {
          const item = h("button", { className: "vela-glyph-select-item", slot: glyphSelectDef.slot("item"), attrs: { type: "button" }, data: { active: o.value === current ? "1" : "0" } });
          item.innerHTML = `<span style="display:flex;flex:none;">${o.glyph}</span><span style="flex:1;font-variant-numeric:tabular-nums;">${o.label}</span>`;
          item.addEventListener("click", (ev) => {
            ev.stopPropagation();
            pop.hide();
            this.ctrl.pick(o.value);
            this.paint();
          });
          el.appendChild(item);
        }
      }
    });
    pop.show();
  }
};
function createGlyphSelect(props) {
  return new GlyphSelect(props);
}
function widthField(theme, getVal, onVal) {
  return new GlyphSelect({
    theme,
    options: widthFieldOptions(),
    value: getVal(),
    get: getVal,
    onChange: onVal
  }).el;
}
function closeWidthPopover() {
  closeOpenPopovers();
}

export { GlyphSelect, WIDTH_FIELD_OPTIONS, closeWidthPopover, createGlyphSelect, glyphSelectController, glyphSelectDef, lineWidthGlyph, widthField, widthFieldOptions };
