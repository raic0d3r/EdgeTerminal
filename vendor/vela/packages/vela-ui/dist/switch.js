import { nextUid, runMachine, normalizeProps, spreadProps } from './chunk-GUIYFQ27.js';
import { variants } from './chunk-LZWZV2ZS.js';
import { ownTeardown } from './chunk-A72NWYNP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';
import * as zagSwitch from '@zag-js/switch';

var switchDef = defineComponent({
  name: "switch",
  parts: ["root", "control", "thumb"],
  settings: { width: "32px", height: "18px", "thumb-size": "14px", "width-sm": "24px", "height-sm": "14px", "thumb-size-sm": "10px" }
});
var switchVariants = variants({ size: ["default", "sm"], variant: ["default", "destructive"] });
var injectStyles = defineStyles(
  "vela-ui-switch",
  css`@layer vela.ui{[data-slot=switch]{--_w:${switchDef.vars.width};--_h:${switchDef.vars.height};--_thumb:${switchDef.vars["thumb-size"]};cursor:pointer;flex:none;align-items:center;line-height:0;position:relative}[data-slot=switch]:where(:not([hidden])){display:inline-flex}[data-slot=switch][data-size=sm]{--_w:${switchDef.vars["width-sm"]};--_h:${switchDef.vars["height-sm"]};--_thumb:${switchDef.vars["thumb-size-sm"]}}[data-slot=switch][data-disabled]{opacity:.5;cursor:default}[data-slot=switch-control]{width:var(--_w);height:var(--_h);background:color-mix(in srgb, ${t.fg.bright} 15%, transparent);transition:background ${t.dur.med} ease;border-radius:999px;flex:none;position:relative}[data-slot=switch-thumb]{top:calc((var(--_h) - var(--_thumb)) / 2);width:var(--_thumb);height:var(--_thumb);background:${t.fg.onFill};transition:inset-inline-start ${t.dur.med} ease, background ${t.dur.med} ease;border-radius:50%;position:absolute;inset-inline-start:calc((var(--_h) - var(--_thumb)) / 2)}[data-slot=switch][data-focus-visible] [data-slot=switch-control]{outline:2px solid ${t.focus};outline-offset:2px}[data-slot=switch][data-state=checked] [data-slot=switch-control]{background:${t.selected.bg}}[data-slot=switch][data-state=checked] [data-slot=switch-thumb]{background:${t.selected.fg};inset-inline-start:calc(var(--_w) - var(--_thumb) - (var(--_h) - var(--_thumb)) / 2)}[data-slot=switch][data-variant=destructive][data-state=checked] [data-slot=switch-control]{background:${t.danger}}[data-slot=switch][data-variant=destructive][data-state=checked] [data-slot=switch-thumb]{background:${t.fg.onFill}}}`
);
var Switch = class {
  constructor(opts = {}) {
    injectStyles(document);
    this.mid = nextUid("vela-switch");
    this.current = opts.checked ?? opts.defaultChecked ?? false;
    this.disabled = opts.disabled ?? false;
    const controlled = opts.checked !== void 0;
    this.input = h("input", {});
    this.thumb = h("span", { slot: switchDef.slot("thumb") });
    this.control = h("span", { slot: switchDef.slot("control") }, this.thumb);
    this.el = h("label", { className: "vela-toggle-switch", slot: switchDef.slot("root"), attrs: switchVariants({ size: opts.size ?? "default", variant: opts.variant ?? "default" }) }, this.input, this.control);
    this.machine = runMachine(
      zagSwitch.machine,
      () => ({
        id: this.mid,
        ...opts.id ? { ids: { hiddenInput: opts.id } } : {},
        defaultChecked: this.current,
        disabled: this.disabled,
        ...opts.name !== void 0 ? { name: opts.name } : {},
        ...opts.value !== void 0 ? { value: opts.value } : {},
        ...opts.required !== void 0 ? { required: opts.required } : {}
      }),
      (service) => this.render(service, opts.label)
    );
    this.release = ownTeardown(this.el, () => this.machine.stop());
    this.input.addEventListener("change", () => {
      const asked = this.input.checked;
      if (controlled) this.api().setChecked(this.current);
      else this.current = asked;
      opts.onCheckedChange?.(asked);
    });
    this.el.addEventListener("pointerdown", (e) => {
      if (this.disabled) return;
      e.preventDefault();
      this.input.focus({ preventScroll: true });
    });
  }
  get checked() {
    return this.current;
  }
  setChecked(v) {
    if (v === this.current) return;
    this.current = v;
    this.api().setChecked(v);
  }
  setDisabled(disabled) {
    if (disabled === this.disabled) return;
    this.disabled = disabled;
    this.machine.flush();
  }
  destroy() {
    this.release();
  }
  api() {
    return zagSwitch.connect(this.machine.service, normalizeProps);
  }
  render(service, label) {
    const api = zagSwitch.connect(service, normalizeProps);
    spreadProps(this.el, api.getRootProps(), this.mid);
    spreadProps(this.control, api.getControlProps(), this.mid);
    spreadProps(this.thumb, api.getThumbProps(), this.mid);
    spreadProps(this.input, api.getHiddenInputProps(), this.mid);
    if (label) this.input.setAttribute("aria-label", label);
  }
};
function createSwitch(props = {}) {
  return new Switch(props);
}

export { Switch, createSwitch, switchDef, switchVariants };
