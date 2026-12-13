import { variants } from './chunk-LZWZV2ZS.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';

// src/components/text-area.ts
function textAreaController(opts = {}) {
  let value = opts.value ?? opts.defaultValue ?? "";
  return {
    get value() {
      return value;
    },
    size: opts.size ?? "md",
    rows: opts.rows ?? 3,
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
var textAreaDef = defineComponent({
  name: "text-area",
  parts: ["root", "input"],
  settings: { radius: t.radius.md, "focus-ring": `0 0 0 3px ${t.focus.soft}` }
});
var textAreaVariants = variants({ size: ["md", "sm"] });
var injectStyles = defineStyles(
  "vela-ui-textarea",
  css`@layer vela.ui{[data-slot=text-area-input]{box-sizing:border-box;border:1px solid ${t.border.strong};border-radius:${textAreaDef.vars.radius};width:100%;min-height:64px;color:${t.fg.bright};resize:vertical;transition:border-color ${t.dur.fast} ease, box-shadow ${t.dur.fast} ease;-webkit-user-select:text;user-select:text;background:0 0;outline:2px solid #0000;padding:8px;font-family:inherit;font-size:14px;line-height:1.4;display:block}[data-slot=text-area-input]:hover{border-color:${t.fg.muted}}[data-slot=text-area-input]:focus{border-color:${t.focus};box-shadow:${textAreaDef.vars["focus-ring"]}}[data-slot=text-area-input]::placeholder{color:currentColor;opacity:.4}[data-slot=text-area]{width:100%;min-width:0}[data-slot=text-area]:where(:not([hidden])){display:block}[data-slot=text-area][data-autogrow] [data-slot=text-area-input]{resize:none;min-height:46px;overflow-y:hidden}[data-slot=text-area][data-size=sm] [data-slot=text-area-input]{min-height:46px;padding:6px 9px;font-size:13px;line-height:18px}}`
);
var TextArea = class {
  constructor(opts = {}) {
    injectStyles(document);
    this.ctrl = textAreaController(opts);
    this.autoGrow = opts.autoGrow === true;
    this.maxLines = opts.maxLines ?? 4;
    const ta = h("textarea", { className: "vela-textarea-field", slot: textAreaDef.slot("input"), attrs: { id: opts.id, placeholder: opts.placeholder, name: opts.name } });
    ta.required = opts.required === true;
    ta.rows = this.ctrl.rows;
    ta.value = this.ctrl.value;
    ta.disabled = this.ctrl.disabled;
    ta.addEventListener("blur", () => {
      this.ctrl.commit(ta.value);
    });
    if (this.autoGrow) ta.addEventListener("input", () => this.grow());
    this.el = h("div", { className: "vela-textarea", slot: textAreaDef.slot("root"), attrs: textAreaVariants({ size: this.ctrl.size }), data: { autogrow: this.autoGrow } }, ta);
    this.input = ta;
    if (this.autoGrow) this.grow();
  }
  get value() {
    return this.ctrl.value;
  }
  setValue(v) {
    this.ctrl.sync(v);
    this.input.value = v;
    if (this.autoGrow) this.grow();
  }
  destroy() {
  }
  grow() {
    const ta = this.input;
    const lh = parseFloat(getComputedStyle(ta).lineHeight) || 18;
    const pad = ta.clientHeight - (ta.offsetHeight ? lh * (ta.rows || 1) : 0);
    const max = lh * this.maxLines + (Number.isFinite(pad) && pad > 0 ? pad : 12);
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, max)}px`;
    ta.style.overflowY = ta.scrollHeight > max ? "auto" : "hidden";
  }
};
function createTextArea(props = {}) {
  return new TextArea(props);
}

export { TextArea, createTextArea, textAreaController, textAreaDef, textAreaVariants };
