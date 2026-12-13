import { variants } from './chunk-LZWZV2ZS.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { css, defineStyles } from './chunk-XBEL4K33.js';

// src/components/input.ts
function inputController(opts = {}) {
  let value = opts.value ?? opts.defaultValue ?? "";
  const size = opts.size ?? "md";
  return {
    get value() {
      return value;
    },
    size,
    fill: opts.fill ?? size !== "sm",
    disabled: opts.disabled ?? false,
    commit(next) {
      if (next === value) return null;
      value = next;
      opts.onChange?.(next);
      return next;
    },
    sync(next) {
      value = next;
    }
  };
}
var inputDef = defineComponent({
  name: "input",
  parts: ["root", "control"],
  settings: { radius: t.radius.md, "focus-ring": `0 0 0 3px ${t.focus.soft}` }
});
var inputVariants = variants({ size: ["md", "sm"] });
var TEXT_STYLE_ID = "vela-ui-text-2";
var TEXT_CSS = css`@layer vela.ui{[data-slot=input-control]{box-sizing:border-box;border:1px solid ${t.border.strong};border-radius:${inputDef.vars.radius};width:100%;min-width:0;height:34px;color:${t.fg.bright};text-overflow:ellipsis;transition:border-color ${t.dur.fast} ease, box-shadow ${t.dur.fast} ease;-webkit-user-select:text;user-select:text;background:0 0;outline:2px solid #0000;padding:0 8px;font-family:inherit;font-size:14px;overflow:hidden}[data-slot=input-control]:hover{border-color:${t.fg.muted}}[data-slot=input-control]:focus{border-color:${t.focus};box-shadow:${inputDef.vars["focus-ring"]}}[data-slot=input-control]::placeholder{color:currentColor;opacity:.4}[data-slot=input]{min-width:0}[data-slot=input]:where(:not([hidden])){display:inline-block}[data-slot=input][data-fill]{width:100%}[data-slot=input]:not([data-fill]){flex:none;justify-self:start;width:100px}[data-slot=input][data-size=sm] [data-slot=input-control]{background:${t.surface.elev};border-radius:${t.radius.sm};height:28px;color:${t.fg};font-size:13px}}`;
var injectStyles = defineStyles(TEXT_STYLE_ID, TEXT_CSS);
var Input = class {
  constructor(opts = {}) {
    injectStyles(document);
    this.ctrl = inputController(opts);
    const ti = h("input", { className: "vela-text-field", slot: inputDef.slot("control"), attrs: { type: opts.type ?? "text", size: 1, id: opts.id, placeholder: opts.placeholder, name: opts.name } });
    ti.required = opts.required === true;
    ti.value = this.ctrl.value;
    ti.disabled = this.ctrl.disabled;
    ti.addEventListener("blur", () => {
      this.ctrl.commit(ti.value);
    });
    ti.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        ti.blur();
      }
    });
    this.el = h("div", { className: "vela-text", slot: inputDef.slot("root"), attrs: inputVariants({ size: this.ctrl.size }), data: { fill: this.ctrl.fill } }, ti);
    this.input = ti;
  }
  get value() {
    return this.ctrl.value;
  }
  setValue(v) {
    this.ctrl.sync(v);
    this.input.value = v;
  }
  destroy() {
  }
};
function createInput(props = {}) {
  return new Input(props);
}

export { Input, TEXT_CSS, TEXT_STYLE_ID, createInput, inputController, inputDef, inputVariants };
