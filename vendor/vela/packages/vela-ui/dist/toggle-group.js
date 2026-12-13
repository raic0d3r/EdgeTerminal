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
import * as toggleGroup from '@zag-js/toggle-group';

var toggleGroupDef = defineComponent({
  name: "toggle-group",
  parts: ["root", "item", "icon"],
  settings: { radius: "8px", "radius-sm": "7px", "item-radius": t.radius.md, "item-radius-sm": "5px" }
});
var toggleGroupVariants = variants({ size: ["default", "sm"] });
var TOGGLE_GROUP_STYLE_ID = "vela-ui-toggle-group";
var TOGGLE_GROUP_CSS = css`@layer vela.ui{[data-slot=toggle-group-item]{all:unset;box-sizing:border-box;border-radius:${toggleGroupDef.vars["item-radius"]};min-width:0;color:${t.fg.muted};white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background ${t.dur.fast} ease, color ${t.dur.fast} ease;justify-content:center;align-items:center;gap:6px;padding:0 10px;font-size:13px;font-weight:500;display:inline-flex}[data-slot=toggle-group-item]>[data-slot=toggle-group-icon]{flex:none;width:16px;height:16px}[data-slot=toggle-group-item][data-icon-only]{padding:0 8px}[data-slot=toggle-group-item][data-state=off]:not([data-disabled]):hover{color:${t.fg.bright}}[data-slot=toggle-group-item][data-state=on]{background:color-mix(in srgb, ${t.fg.bright} 12%, transparent);color:${t.fg.bright}}[data-slot=toggle-group-item][data-state=on][data-tone=up]{background:${t.up};color:${t.fg.onFill}}[data-slot=toggle-group-item][data-state=on][data-tone=down]{background:${t.down};color:${t.fg.onFill}}[data-slot=toggle-group-item][data-disabled]{cursor:default;opacity:.45}[data-slot=toggle-group-item]:focus-visible{outline:2px solid ${t.focus};outline-offset:-2px}[data-slot=toggle-group]{box-sizing:border-box;border-radius:${toggleGroupDef.vars.radius};background:color-mix(in srgb, ${t.fg.bright} 6%, transparent);align-items:stretch;gap:2px;height:32px;padding:3px}[data-slot=toggle-group]:where(:not([hidden])){display:inline-flex}[data-slot=toggle-group][data-size=sm]{border-radius:${toggleGroupDef.vars["radius-sm"]};height:28px;padding:2px}[data-slot=toggle-group][data-fill]{width:100%}[data-slot=toggle-group][data-fill]:where(:not([hidden])){display:flex}[data-slot=toggle-group][data-fill]>[data-slot=toggle-group-item]{flex:1 1 0}[data-slot=toggle-group][data-size=sm]>[data-slot=toggle-group-item]{border-radius:${toggleGroupDef.vars["item-radius-sm"]};padding:0 8px;font-size:12px}}`;
var injectStyles = defineStyles(TOGGLE_GROUP_STYLE_ID, TOGGLE_GROUP_CSS);
var keyOf = (values) => values.join("\0");
var ToggleGroupImpl = class {
  constructor(props) {
    this.buttons = /* @__PURE__ */ new Map();
    injectStyles(document);
    this.iconOnly = props.iconOnly ?? false;
    this.label = props.label;
    this.items = [...props.items];
    const multiple = props.type === "multiple";
    this.current = props.type === "multiple" ? [...props.defaultValue ?? []] : [props.defaultValue ?? props.items.find((i) => !i.disabled)?.value].filter((v) => v !== void 0);
    this.mid = nextUid("vela-toggle-group");
    this.el = h("div", {
      className: props.className ? `vela-toggle-group ${props.className}` : "vela-toggle-group",
      slot: toggleGroupDef.slot("root"),
      attrs: toggleGroupVariants(props),
      data: { fill: props.fill === true }
    });
    this.build();
    const onValueChange = props.onValueChange;
    this.machine = runMachine(
      toggleGroup.machine,
      {
        id: this.mid,
        multiple,
        // A single group never empties: pressing the chosen option keeps it chosen.
        deselectable: false,
        defaultValue: [...this.current],
        dir: props.dir ?? "ltr",
        loopFocus: true,
        rovingFocus: true,
        onValueChange: ({ value }) => {
          if (!multiple && value[0] === void 0) return;
          const next = multiple ? [...value] : [value[0]];
          const key = keyOf(next);
          if (key === keyOf(this.current)) {
            if (this.silentNext === key) this.silentNext = void 0;
            return;
          }
          this.current = next;
          if (this.silentNext === key) {
            this.silentNext = void 0;
            return;
          }
          onValueChange?.(multiple ? [...next] : next[0]);
        }
      },
      (service) => this.render(service)
    );
    this.release = ownTeardown(this.el, () => this.machine.stop());
  }
  get values() {
    return this.current;
  }
  setValue(value) {
    const next = value === null ? [] : typeof value === "string" ? [value] : [...value];
    const key = keyOf(next);
    if (key === keyOf(this.current)) return;
    this.current = next;
    this.silentNext = key;
    this.api().setValue(next);
  }
  setItems(items) {
    this.items = [...items];
    this.build();
    const kept = this.current.filter((v) => this.items.some((i) => i.value === v));
    if (kept.length !== this.current.length) this.setValue(kept);
    this.machine.flush();
  }
  destroy() {
    this.release();
  }
  api() {
    return toggleGroup.connect(this.machine.service, normalizeProps);
  }
  build() {
    this.buttons.clear();
    const doc = this.el.ownerDocument;
    this.el.replaceChildren(
      ...this.items.map((item) => {
        const icon = item.icon ? iconEl(item.icon, doc) : null;
        if (icon) icon.dataset.slot = toggleGroupDef.slot("icon");
        const iconOnly = this.iconOnly && icon !== null;
        const b = h(
          "button",
          { className: "vela-toggle-group-item", slot: toggleGroupDef.slot("item"), data: { "icon-only": iconOnly, tone: item.tone ?? null }, attrs: { "aria-label": iconOnly ? item.label : null } },
          icon,
          iconOnly ? null : item.label
        );
        this.buttons.set(item.value, b);
        return b;
      })
    );
  }
  render(service) {
    const api = toggleGroup.connect(service, normalizeProps);
    spreadProps(this.el, api.getRootProps(), this.mid);
    if (this.label) this.el.setAttribute("aria-label", this.label);
    for (const item of this.items) {
      const b = this.buttons.get(item.value);
      if (b) spreadProps(b, api.getItemProps({ value: item.value, disabled: item.disabled }), this.mid);
    }
  }
};
function createToggleGroup(props) {
  return new ToggleGroupImpl(props);
}

export { TOGGLE_GROUP_CSS, TOGGLE_GROUP_STYLE_ID, createToggleGroup, toggleGroupDef, toggleGroupVariants };
