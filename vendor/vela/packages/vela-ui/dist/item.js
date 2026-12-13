import { iconEl } from './chunk-SVGQYBMP.js';
import { variants } from './chunk-LZWZV2ZS.js';
import { h, append } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/item.ts
var itemDef = defineComponent({
  name: "item",
  parts: ["root", "media", "content", "title", "description", "meta", "actions", "group"],
  settings: { radius: t.radius.md, gap: "10px" }
});
var itemVariants = variants({ variant: ["default", "outline", "muted"], size: ["default", "sm"] });
var CONTROL = 'button, a[href], input, select, textarea, label, summary, [role="button"], [role="checkbox"], [role="switch"], [role="menuitem"], [role="option"], [role="link"], [contenteditable]:not([contenteditable="false"])';
var injectStyles = defineStyles(
  "vela-ui-item",
  css`@layer vela.ui{[data-slot=item]{box-sizing:border-box;border-radius:${itemDef.vars.radius};min-width:0;color:${t.fg};text-align:start;transition:background ${t.dur.fast} ease, border-color ${t.dur.fast} ease;border:1px solid #0000;padding:8px 10px;font-size:13px;position:relative}[data-slot=item]:where(:not([hidden])){align-items:center;gap:${itemDef.vars.gap};display:flex}[data-slot=item][data-size=sm]{gap:8px;padding:4px 8px;font-size:12px}[data-slot=item][data-variant=outline]{border-color:${t.border}}[data-slot=item][data-variant=muted]{background:${t.surface.sunken}}[data-slot=item][data-clickable]{cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}[data-slot=item][data-clickable]:not([data-disabled]):hover{background:${t.hover}}[data-slot=item][data-selected],[data-slot=item][data-selected][data-clickable]:hover{background:${t.active}}[data-slot=item]:focus-visible{outline:2px solid ${t.focus};outline-offset:-2px}[data-slot=item][data-disabled]{cursor:default;opacity:.5}[data-slot=item-media]{color:${t.fg.muted};flex:none}[data-slot=item-media]:where(:not([hidden])){justify-content:center;align-items:center;display:inline-flex}[data-slot=item-media]>[data-icon]{width:1em;height:1em;font-size:16px;line-height:0}[data-slot=item-media]>[data-icon]>svg{width:100%;height:100%}[data-slot=item-content]{flex:auto;min-width:0}[data-slot=item-content]:where(:not([hidden])){flex-direction:column;gap:2px;display:flex}[data-slot=item-content][role=button]:focus-visible{outline:2px solid ${t.focus};outline-offset:2px;border-radius:${t.radius.sm}}[data-slot=item-title],[data-slot=item-description]{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}[data-slot=item-title]{color:${t.fg.bright};font-weight:500;line-height:18px}[data-slot=item-description]{color:${t.fg.muted};font-size:12px;line-height:16px}[data-slot=item-description]:is([data-size=sm] *){font-size:11px;line-height:14px}[data-slot=item-meta]{color:${t.fg};font-variant-numeric:tabular-nums;text-align:end;white-space:nowrap;flex:none;gap:8px}[data-slot=item-meta]:where(:not([hidden])){align-items:center;display:inline-flex}[data-slot=item-actions]{flex:none;gap:4px}[data-slot=item-actions]:where(:not([hidden])){align-items:center;display:inline-flex}[data-slot=item-actions]:is([data-reveal-actions]>*){opacity:0;transition:opacity ${t.dur.fast} ease}[data-slot=item-actions]:is([data-reveal-actions]:hover>*,[data-reveal-actions]:focus-within>*){opacity:1}@media (hover:none){[data-slot=item-actions]:is([data-reveal-actions]>*){opacity:1}}[data-slot=item-group]{min-width:0}[data-slot=item-group]:where(:not([hidden])){flex-direction:column;gap:2px;display:flex}[data-slot=item-group][data-separated]{gap:0}[data-slot=item-group][data-separated]>[data-slot=item]{border-bottom-color:${t.border.faint};border-radius:0}}`
);
var ItemImpl = class {
  constructor(props) {
    this.props = props;
    this.descriptionEl = null;
    this.disabled = false;
    this.onClick = (e) => {
      if (this.disabled) return;
      const control = e.target instanceof Element ? e.target.closest(CONTROL) : null;
      if (control && control !== this.control && control !== this.el && this.el.contains(control)) return;
      this.props.onSelect?.(e);
    };
    this.onKey = (e) => {
      if (this.disabled || e.target !== this.control || e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      this.props.onSelect?.(e);
    };
    injectStyles(document);
    const clickable = !!props.onSelect;
    const textControl = clickable && props.role === void 0 && props.actions !== void 0 && props.actions !== null;
    const role = props.role ?? (clickable ? "button" : null);
    this.option = role === "option";
    let media = null;
    if (props.media !== void 0) {
      media = h("div", { slot: itemDef.slot("media") });
      if (typeof props.media === "string") {
        const icon = iconEl(props.media, document);
        icon.dataset.icon = "";
        media.appendChild(icon);
      } else media.appendChild(props.media);
    }
    this.titleEl = h("div", { slot: itemDef.slot("title") }, props.title);
    this.content = h("div", { slot: itemDef.slot("content"), attrs: textControl ? { role, tabindex: "0" } : void 0 }, this.titleEl);
    const trailing = (part, children) => {
      if (children === void 0 || children === null) return null;
      const el = h("div", { slot: itemDef.slot(part) });
      append(el, [children]);
      return el;
    };
    this.el = h(
      "div",
      {
        className: props.className,
        slot: itemDef.slot("root"),
        attrs: { ...itemVariants(props), role: textControl ? null : role, tabindex: clickable && !textControl ? "0" : null },
        data: { clickable: clickable || null, "reveal-actions": props.revealActions || null }
      },
      media,
      this.content,
      trailing("meta", props.meta),
      trailing("actions", props.actions)
    );
    this.control = textControl ? this.content : this.el;
    if (props.description !== void 0) this.setDescription(props.description);
    if (clickable) {
      this.el.addEventListener("click", this.onClick);
      this.control.addEventListener("keydown", this.onKey);
    }
    this.setSelected(props.selected ?? false);
    this.setDisabled(props.disabled ?? false);
  }
  setSelected(selected) {
    this.el.toggleAttribute("data-selected", selected);
    if (this.option) this.control.setAttribute("aria-selected", String(selected));
    else if (selected) this.control.setAttribute("aria-current", "true");
    else this.control.removeAttribute("aria-current");
  }
  setDisabled(disabled) {
    this.disabled = disabled;
    this.el.toggleAttribute("data-disabled", disabled);
    if (disabled) this.control.setAttribute("aria-disabled", "true");
    else this.control.removeAttribute("aria-disabled");
    if (this.props.onSelect) this.control.tabIndex = disabled ? -1 : 0;
  }
  setTitle(title) {
    this.titleEl.replaceChildren(title);
  }
  setDescription(description) {
    if (description === null) {
      this.descriptionEl?.remove();
      this.descriptionEl = null;
      return;
    }
    this.descriptionEl ?? (this.descriptionEl = this.content.appendChild(h("div", { slot: itemDef.slot("description") })));
    this.descriptionEl.replaceChildren(description);
  }
  destroy() {
    this.el.removeEventListener("click", this.onClick);
    this.control.removeEventListener("keydown", this.onKey);
  }
};
function createItem(props) {
  return new ItemImpl(props);
}
function createItemGroup(props = {}) {
  injectStyles(document);
  const el = h("div", {
    className: props.className,
    slot: itemDef.slot("group"),
    attrs: { role: props.role ?? (props.label ? "group" : null), "aria-label": props.label ?? null },
    data: { separated: props.separated || null }
  });
  const setItems = (items) => {
    el.replaceChildren(...items.map((item) => item instanceof HTMLElement ? item : item.el));
  };
  setItems(props.items ?? []);
  return { el, setItems, destroy: () => el.remove() };
}

export { createItem, createItemGroup, itemDef, itemVariants };
