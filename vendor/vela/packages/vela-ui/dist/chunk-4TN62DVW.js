import { nextUid, runMachine, normalizeProps, spreadProps } from './chunk-GUIYFQ27.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import { variants } from './chunk-LZWZV2ZS.js';
import { ownTeardown } from './chunk-A72NWYNP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import * as zagSwitch from '@zag-js/switch';

function checkboxController(opts = {}) {
  let checked = opts.checked ?? opts.defaultChecked ?? false;
  const disabled = opts.disabled ?? false;
  return {
    get checked() {
      return checked;
    },
    disabled,
    size: opts.size ?? "md",
    tone: opts.tone ?? "bright",
    setChecked(v) {
      checked = v;
    },
    toggle() {
      if (disabled) return checked;
      checked = !checked;
      opts.onCheckedChange?.(checked);
      opts.onChange?.(checked);
      return checked;
    }
  };
}
var checkboxDef = defineComponent({
  name: "checkbox",
  parts: ["root", "icon"],
  settings: { radius: "5px" }
});
var checkboxVariants = variants({ size: ["md", "sm"], tone: ["bright", "selected"] });
var injectStyles = defineStyles(
  "vela-ui-checkbox",
  css`@layer vela.ui{[data-slot=checkbox]{border:1px solid ${t.border};border-radius:${checkboxDef.vars.radius};color:#0000;cursor:pointer;width:20px;height:20px;transition:background ${t.dur.fast} ease, border-color ${t.dur.fast} ease, color ${t.dur.fast} ease;background:0 0;flex:none;justify-content:center;align-items:center;padding:0;line-height:0;position:relative}[data-slot=checkbox]:where(:not([hidden])){display:inline-flex}[data-slot=checkbox] [data-slot=checkbox-icon],[data-slot=checkbox] svg{width:12px;height:12px;display:block}[data-slot=checkbox][data-size=sm] [data-slot=checkbox-icon],[data-slot=checkbox][data-size=sm] svg{width:11px;height:11px}[data-slot=checkbox]:hover{border-color:${t.fg.muted}}[data-slot=checkbox][data-focus-visible]{outline:2px solid ${t.focus};outline-offset:1px}[data-slot=checkbox][data-state=checked]{background:${t.fg.bright};border-color:${t.fg.bright};color:${t.bg}}[data-slot=checkbox][data-size=sm]{border-color:${t.border.strong};width:18px;height:18px}[data-slot=checkbox][data-size=sm]:hover{border-color:${t.fg.muted}}[data-slot=checkbox][data-size=sm][data-state=checked]{background:${t.selected.bg};border-color:${t.selected.bg};color:${t.selected.fg}}[data-slot=checkbox][data-tone=selected][data-state=checked]{background:${t.selected.bg};border-color:${t.selected.bg};color:${t.selected.fg}}[data-slot=checkbox][data-disabled]{opacity:.4;cursor:default}}`
);
var Checkbox = class {
  constructor(opts = {}) {
    injectStyles(document);
    this.mid = nextUid("vela-checkbox");
    this.current = opts.checked ?? opts.defaultChecked ?? false;
    const icon = iconEl("check", document);
    icon.dataset.slot = checkboxDef.slot("icon");
    this.input = h("input", {});
    this.el = h("label", { className: "vela-switch", slot: checkboxDef.slot("root"), attrs: checkboxVariants({ size: opts.size ?? "md", tone: opts.tone ?? "bright" }) }, this.input, icon);
    this.machine = runMachine(
      zagSwitch.machine,
      {
        id: this.mid,
        // The host's id names the focusable control, so its own `<label for>` reaches it.
        ...opts.id ? { ids: { hiddenInput: opts.id } } : {},
        defaultChecked: this.current,
        disabled: opts.disabled ?? false,
        ...opts.name !== void 0 ? { name: opts.name } : {},
        ...opts.required !== void 0 ? { required: opts.required } : {}
      },
      (service) => this.render(service)
    );
    this.release = ownTeardown(this.el, () => this.machine.stop());
    this.input.addEventListener("change", () => {
      this.current = this.input.checked;
      opts.onCheckedChange?.(this.current);
      opts.onChange?.(this.current);
    });
    this.el.addEventListener("pointerdown", (e) => {
      if (opts.disabled) return;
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
  destroy() {
    this.release();
  }
  api() {
    return zagSwitch.connect(this.machine.service, normalizeProps);
  }
  render(service) {
    const api = zagSwitch.connect(service, normalizeProps);
    spreadProps(this.el, api.getRootProps(), this.mid);
    spreadProps(this.input, api.getHiddenInputProps(), this.mid);
  }
};
function createCheckbox(props = {}) {
  return new Checkbox(props);
}

export { Checkbox, checkboxController, checkboxDef, checkboxVariants, createCheckbox };
