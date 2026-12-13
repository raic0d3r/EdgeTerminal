import { createButton } from './chunk-U3WBZ7Y7.js';
import './chunk-FYVQO5TN.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import { variants } from './chunk-LZWZV2ZS.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/input-group.ts
var inputGroupDef = defineComponent({
  name: "input-group",
  parts: ["root", "control", "addon", "text"],
  settings: { radius: t.radius.md, height: "34px", "height-sm": "28px", "focus-ring": `0 0 0 3px ${t.focus.soft}` }
});
var inputGroupVariants = variants({ size: ["md", "sm"] });
var injectStyles = defineStyles(
  "vela-ui-input-group",
  css`@layer vela.ui{[data-slot=input-group]{--_h:${inputGroupDef.vars.height};box-sizing:border-box;border:1px solid ${t.border.strong};border-radius:${inputGroupDef.vars.radius};width:100%;min-width:0;color:${t.fg.bright};transition:border-color ${t.dur.fast} ease, box-shadow ${t.dur.fast} ease;background:0 0;align-items:center;font-size:14px}[data-slot=input-group]:where(:not([hidden])){display:flex}[data-slot=input-group]:hover{border-color:${t.fg.muted}}[data-slot=input-group]:focus-within{border-color:${t.focus};box-shadow:${inputGroupDef.vars["focus-ring"]}}[data-slot=input-group][data-size=sm]{--_h:${inputGroupDef.vars["height-sm"]};background:${t.surface.elev};border-radius:${t.radius.sm};color:${t.fg};font-size:13px}[data-slot=input-group][data-block]{flex-wrap:wrap}[data-slot=input-group][data-disabled]{opacity:.5}[data-slot=input-group-control]{min-width:0;height:var(--_h);box-sizing:border-box;color:inherit;font:inherit;-webkit-user-select:text;user-select:text;background:0 0;border:0;outline:2px solid #0000;flex:auto;padding:0 8px}[data-slot=input-group-control]::placeholder{color:currentColor;opacity:.4}[data-slot=input-group][data-start] [data-slot=input-group-control]{padding-inline-start:6px}[data-slot=input-group][data-end] [data-slot=input-group-control]{padding-inline-end:4px}[data-slot=input-group-addon]{color:${t.fg.muted};flex:none;align-items:center;gap:4px;font-size:14px}[data-slot=input-group-addon]:where(:not([hidden])){display:inline-flex}[data-slot=input-group-addon][data-align=inline-start]{padding-inline-start:8px}[data-slot=input-group-addon][data-align=inline-end]{padding-inline-end:4px}[data-slot=input-group-addon][data-align=block-start]{flex-basis:100%;padding:6px 8px 0}[data-slot=input-group-addon][data-align=block-end]{flex-basis:100%;padding:0 8px 6px}[data-slot=input-group-text]{white-space:nowrap;font-size:12px}}`
);
var InputGroup = class {
  constructor(props = {}) {
    injectStyles(document);
    const addons = props.addons ?? [];
    const alignOf = (a) => a.align ?? "inline-start";
    const addon = (a) => {
      const el = h("div", { slot: inputGroupDef.slot("addon"), data: { align: alignOf(a) } });
      if (a.icon) el.append(iconEl(a.icon, document));
      if (a.text) el.append(h("span", { slot: inputGroupDef.slot("text"), text: a.text }));
      if (a.button) {
        const iconOnly = !!a.button.icon && !a.button.text;
        el.append(createButton({ variant: "ghost", size: iconOnly ? "icon-xs" : "xs", icon: a.button.icon, text: a.button.text, label: a.button.label, onClick: a.button.onClick }).el);
      }
      return el;
    };
    const at = (align) => addons.filter((a) => alignOf(a) === align).map(addon);
    this.input = h("input", { slot: inputGroupDef.slot("control"), attrs: { type: props.type ?? "text", size: 1, id: props.id, placeholder: props.placeholder, name: props.name, "aria-label": props.label } });
    this.input.value = props.value ?? props.defaultValue ?? "";
    this.input.required = props.required === true;
    this.input.disabled = props.disabled === true;
    this.input.addEventListener("input", () => props.onValueChange?.(this.input.value));
    this.el = h(
      "div",
      {
        className: "vela-input-group",
        slot: inputGroupDef.slot("root"),
        attrs: inputGroupVariants({ size: props.size ?? "md" }),
        data: {
          block: addons.some((a) => alignOf(a).startsWith("block")),
          start: addons.some((a) => alignOf(a) === "inline-start"),
          end: addons.some((a) => alignOf(a) === "inline-end"),
          disabled: props.disabled === true
        }
      },
      ...at("block-start"),
      ...at("inline-start"),
      this.input,
      ...at("inline-end"),
      ...at("block-end")
    );
    this.el.addEventListener("pointerdown", (e) => {
      const target = e.target;
      if (target === this.input || target.closest("button")) return;
      e.preventDefault();
      this.input.focus();
    });
  }
  get value() {
    return this.input.value;
  }
  setValue(v) {
    this.input.value = v;
  }
  focus() {
    this.input.focus();
  }
  destroy() {
  }
};
function createInputGroup(props = {}) {
  return new InputGroup(props);
}

export { InputGroup, createInputGroup, inputGroupDef, inputGroupVariants };
