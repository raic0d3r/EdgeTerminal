import { nextUid, runMachine, normalizeProps, spreadProps } from './chunk-GUIYFQ27.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import { variants } from './chunk-LZWZV2ZS.js';
import { ownTeardown } from './chunk-A72NWYNP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { css, defineStyles } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';
import * as tabs from '@zag-js/tabs';

var tabsDef = defineComponent({
  name: "tabs",
  parts: ["list", "trigger", "icon", "count", "label", "description", "content"],
  settings: { "track-radius": "8px", "trigger-radius": t.radius.md, "filled-radius": "5px", "soft-radius": "8px", "count-radius": "8px" }
});
var tabsVariants = variants({ variant: ["default", "line", "filled", "soft", "nav"] });
var tabAvailable = (item) => !item.disabled && !item.hidden;
var countEl = (count) => count == null ? null : h("span", { slot: tabsDef.slot("count"), text: String(count) });
var TABS_STYLE_ID = "vela-ui-tabs";
var TABS_CSS = css`@layer vela.ui{[data-slot=tabs-icon]{margin-inline-end:6px}[data-slot=tabs-count]{border-radius:${tabsDef.vars["count-radius"]};background:${t.hover};min-width:16px;height:16px;color:${t.fg.muted};font-variant-numeric:tabular-nums;margin-inline-start:6px;padding:0 5px;font-size:10px;font-weight:600}[data-slot=tabs-count]:where(:not([hidden])){justify-content:center;align-items:center;display:inline-flex}[data-slot=tabs-list]{display:flex}[data-slot=tabs-list][data-orientation=vertical]{flex-direction:column}[data-slot=tabs-list][data-variant=default]{box-sizing:border-box;border-radius:${tabsDef.vars["track-radius"]};background:color-mix(in srgb, ${t.fg.bright} 6%, transparent);gap:2px;padding:3px;display:inline-flex}[data-slot=tabs-list][data-variant=default][data-orientation=horizontal]{align-items:stretch;height:32px}[data-slot=tabs-list][data-variant=line]{border-bottom:1px solid ${t.border};gap:12px}[data-slot=tabs-list][data-variant=nav]{gap:2px}[data-slot=tabs-trigger]:where(:not([hidden])){all:unset;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent}[data-slot=tabs-trigger]:where(:not([hidden]))[data-disabled]{cursor:default;opacity:.45}[data-slot=tabs-trigger]:where(:not([hidden])):focus-visible{outline:2px solid ${t.focus};outline-offset:-2px}[data-slot=tabs-trigger]:where(:not([hidden]))[data-variant=default]{border-radius:${tabsDef.vars["trigger-radius"]};color:${t.fg.muted};transition:background ${t.dur.fast} ease, color ${t.dur.fast} ease;justify-content:center;align-items:center;padding:0 10px;font-size:13px;font-weight:500;display:inline-flex}[data-slot=tabs-trigger]:where(:not([hidden]))[data-variant=default][data-orientation=vertical]{justify-content:flex-start;padding:6px 10px}[data-slot=tabs-trigger]:where(:not([hidden]))[data-variant=default]:not([data-selected],[data-disabled]):hover{color:${t.fg.bright}}[data-slot=tabs-trigger]:where(:not([hidden]))[data-variant=default][data-selected]{background:color-mix(in srgb, ${t.fg.bright} 12%, transparent);color:${t.fg.bright}}[data-slot=tabs-trigger]:where(:not([hidden]))[data-variant=line]{color:${t.fg.muted};transition:color ${t.dur.fast} ease, border-color ${t.dur.fast} ease;border-bottom:2px solid #0000;margin-bottom:-1px;padding-bottom:8px;font-size:13px;font-weight:600;line-height:20px}[data-slot=tabs-trigger]:where(:not([hidden]))[data-variant=line]:not([data-selected],[data-disabled]):hover{color:${t.fg}}[data-slot=tabs-trigger]:where(:not([hidden]))[data-variant=line][data-selected]{color:${t.fg};border-bottom-color:${t.fg.bright}}[data-slot=tabs-trigger]:where(:not([hidden]))[data-variant=filled]{border-radius:${tabsDef.vars["filled-radius"]};color:${t.fg.muted};padding:3px 10px;font-size:13px;font-weight:600}[data-slot=tabs-trigger]:where(:not([hidden]))[data-variant=filled]:not([data-selected],[data-disabled]):hover{color:${t.fg}}[data-slot=tabs-trigger]:where(:not([hidden]))[data-variant=filled][data-selected]{background:${t.selected.bg};color:${t.selected.fg}}[data-slot=tabs-trigger]:where(:not([hidden]))[data-variant=soft]{border-radius:${tabsDef.vars["soft-radius"]};min-height:36px;color:${t.fg.muted};flex:none;align-items:center;padding:0 12px;font-size:13px;font-weight:600;display:inline-flex}[data-slot=tabs-trigger]:where(:not([hidden]))[data-variant=soft][data-selected]{color:${t.fg.bright};background:${t.hover}}[data-slot=tabs-trigger]:where(:not([hidden]))[data-variant=nav]{border-radius:${t.radius.md};color:${t.fg.muted};transition:background ${t.dur.fast} ease, color ${t.dur.fast} ease;padding:9px 12px;font-size:13px;font-weight:600}[data-slot=tabs-trigger]:where(:not([hidden]))[data-variant=nav]:not([data-selected],[data-disabled]):hover{background:${t.hover};color:${t.fg.bright}}[data-slot=tabs-trigger]:where(:not([hidden]))[data-variant=nav][data-selected]{background:${t.active};color:${t.fg.bright}}[data-slot=tabs-trigger]:where(:not([hidden]))[data-description]{flex-direction:column;justify-content:center;align-items:center;gap:2px;display:inline-flex}[data-slot=tabs-trigger]:where(:not([hidden]))[data-description]:not([data-variant=line]){padding-block:6px}[data-slot=tabs-list][data-variant=default]:has(>[data-description]){height:auto}[data-slot=tabs-label]{align-items:center;line-height:16px;display:inline-flex}[data-slot=tabs-description]{opacity:.85;font-size:11px;font-weight:400;line-height:14px}}`;
var injectStyles = defineStyles(TABS_STYLE_ID, TABS_CSS);
var TabsImpl = class {
  constructor(props) {
    this.triggers = /* @__PURE__ */ new Map();
    this.panels = /* @__PURE__ */ new Map();
    injectStyles(document);
    this.variant = tabsVariants.resolve(props).variant;
    this.triggerClassName = props.triggerClassName;
    this.items = [...props.items];
    this.current = props.defaultValue ?? this.items.find(tabAvailable)?.value ?? null;
    this.mid = nextUid("vela-tabs");
    this.el = h("div", {
      className: props.className ? `vela-tabs ${props.className}` : "vela-tabs",
      slot: tabsDef.slot("list"),
      data: { variant: this.variant }
    });
    this.build();
    this.machine = runMachine(
      tabs.machine,
      {
        id: this.mid,
        defaultValue: this.current,
        orientation: props.orientation ?? "horizontal",
        activationMode: props.activationMode ?? "automatic",
        dir: props.dir ?? "ltr",
        loopFocus: true,
        onValueChange: ({ value }) => {
          if (value == null) return;
          this.current = value;
          if (this.silentNext === value) {
            this.silentNext = void 0;
            return;
          }
          props.onValueChange?.(value);
        }
      },
      (service) => this.render(service)
    );
    this.release = ownTeardown(this.el, () => this.machine.stop());
  }
  get value() {
    return this.current;
  }
  setValue(value) {
    if (value === this.current) return;
    this.current = value;
    if (value === null) {
      this.api().clearValue();
      return;
    }
    this.silentNext = value;
    this.api().setValue(value);
  }
  setItems(items) {
    this.items = [...items];
    this.build();
    if (this.current === null || !this.items.some((i) => i.value === this.current)) this.setValue(this.items.find(tabAvailable)?.value ?? null);
    this.machine.flush();
  }
  setHidden(value, hidden) {
    this.items = this.items.map((i) => i.value === value ? { ...i, hidden } : i);
    if (hidden && this.current === value) {
      const next = this.items.find(tabAvailable)?.value;
      if (next !== void 0) {
        this.current = next;
        this.api().setValue(next);
      }
    }
    this.machine.flush();
  }
  setCount(value, count) {
    const b = this.triggers.get(value);
    if (!b) return;
    this.items = this.items.map((i) => i.value === value ? { ...i, count } : i);
    b.querySelector(`[data-slot="${tabsDef.slot("count")}"]`)?.remove();
    const el = countEl(count);
    if (el) (b.querySelector(`[data-slot="${tabsDef.slot("label")}"]`) ?? b).appendChild(el);
  }
  trigger(value) {
    return this.triggers.get(value) ?? null;
  }
  panel(value, el) {
    el.dataset.slot = tabsDef.slot("content");
    this.panels.set(value, el);
    this.machine.flush();
  }
  destroy() {
    this.release();
  }
  api() {
    return tabs.connect(this.machine.service, normalizeProps);
  }
  build() {
    this.triggers.clear();
    const className = this.triggerClassName ? `vela-tab ${this.triggerClassName}` : "vela-tab";
    this.el.replaceChildren(
      ...this.items.map((item) => {
        let icon = null;
        if (item.icon) {
          icon = iconEl(item.icon, document);
          icon.dataset.slot = tabsDef.slot("icon");
        }
        const b = item.description ? h(
          "button",
          { className, slot: tabsDef.slot("trigger"), data: { variant: this.variant, description: true } },
          h("span", { slot: tabsDef.slot("label") }, icon, item.label, countEl(item.count)),
          h("span", { slot: tabsDef.slot("description"), text: item.description })
        ) : h("button", { className, slot: tabsDef.slot("trigger"), data: { variant: this.variant } }, icon, item.label, countEl(item.count));
        this.triggers.set(item.value, b);
        return b;
      })
    );
  }
  render(service) {
    const api = tabs.connect(service, normalizeProps);
    spreadProps(this.el, api.getListProps(), this.mid);
    for (const item of this.items) {
      const b = this.triggers.get(item.value);
      if (!b) continue;
      const props = api.getTriggerProps({ value: item.value, disabled: !tabAvailable(item) });
      if (!this.panels.has(item.value)) delete props["aria-controls"];
      spreadProps(b, props, this.mid);
      b.hidden = item.hidden === true;
    }
    for (const [value, el] of this.panels) spreadProps(el, api.getContentProps({ value }), this.mid);
  }
};
function createTabs(props) {
  return new TabsImpl(props);
}

export { TABS_CSS, TABS_STYLE_ID, createTabs, tabAvailable, tabsDef, tabsVariants };
