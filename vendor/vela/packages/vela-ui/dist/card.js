import { variants } from './chunk-LZWZV2ZS.js';
import { h, append } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/card.ts
var cardDef = defineComponent({
  name: "card",
  parts: ["root", "header", "heading", "eyebrow", "title", "trigger", "description", "action", "content", "footer"],
  settings: {
    radius: t.radius.lg,
    padding: "16px",
    "padding-sm": "10px 12px",
    gap: "12px",
    "gap-sm": "8px",
    background: t.surface,
    border: t.border,
    "inset-background": `color-mix(in srgb, ${t.fg.bright} 2.5%, ${t.surface})`
  }
});
var cardVariants = variants({ variant: ["default", "inset"], size: ["default", "sm"] });
var CONTROL = 'button, a[href], input, select, textarea, label, summary, [role="button"], [role="checkbox"], [role="switch"], [role="menuitem"], [role="option"], [role="link"], [role="tab"], [role="radio"], [contenteditable]:not([contenteditable="false"])';
var injectStyles = defineStyles(
  "vela-ui-card",
  css`@layer vela.ui{[data-slot=card]{box-sizing:border-box;min-width:0;padding:${cardDef.vars.padding};border:1px solid ${cardDef.vars.border};border-radius:${cardDef.vars.radius};background:${cardDef.vars.background};color:${t.fg};text-align:start;transition:background ${t.dur.fast} ease, border-color ${t.dur.fast} ease;font-size:13px;position:relative}[data-slot=card]:where(:not([hidden])){gap:${cardDef.vars.gap};flex-direction:column;display:flex}[data-slot=card][data-size=sm]{gap:${cardDef.vars["gap-sm"]};padding:${cardDef.vars["padding-sm"]};font-size:12px}[data-slot=card][data-variant=inset]{background:${cardDef.vars["inset-background"]}}[data-slot=card][data-clickable]{cursor:pointer;-webkit-tap-highlight-color:transparent}[data-slot=card][data-clickable]:not([data-disabled]):hover{border-color:${t.border.strong}}[data-slot=card][data-selected],[data-slot=card][data-selected][data-clickable]:hover{border-color:${t.fg.bright}}[data-slot=card]:focus-visible{outline:2px solid ${t.focus};outline-offset:2px}[data-slot=card][data-disabled]{cursor:default;opacity:.5}[data-slot=card-header]{gap:12px;min-width:0}[data-slot=card-header]:where(:not([hidden])){align-items:flex-start;display:flex}[data-slot=card-heading]{flex:auto;min-width:0}[data-slot=card-heading]:where(:not([hidden])){flex-direction:column;gap:2px;display:flex}[data-slot=card-eyebrow]{color:${t.fg.muted};letter-spacing:.08em;text-transform:uppercase;font-size:10px;font-weight:500;line-height:14px}[data-slot=card-title]{color:${t.fg.bright};overflow-wrap:anywhere;margin:0;font-size:15px;font-weight:600;line-height:1.3}[data-slot=card-title]:is([data-size=sm] *){font-size:13px}[data-slot=card-trigger]{all:unset;border-radius:${t.radius.sm};cursor:pointer}[data-slot=card-trigger]:focus-visible{outline:2px solid ${t.focus};outline-offset:2px}[data-slot=card-trigger]:disabled{cursor:default}[data-slot=card-description]{color:${t.fg.muted};margin:0;font-size:12px;line-height:1.45}[data-slot=card-action]{flex:none;gap:6px;margin-inline-start:auto}[data-slot=card-action]:where(:not([hidden])){align-items:center;display:inline-flex}[data-slot=card-content]{flex:auto;min-width:0}[data-slot=card-footer]{border-top:1px solid ${cardDef.vars.border};color:${t.fg.muted};flex-wrap:wrap;gap:8px 16px;padding-top:10px;font-size:11px;line-height:1.5}[data-slot=card-footer]:where(:not([hidden])){justify-content:space-between;align-items:center;display:flex}}`
);
var CardImpl = class {
  constructor(props) {
    this.props = props;
    this.header = null;
    this.heading = null;
    this.titleEl = null;
    this.trigger = null;
    this.descriptionEl = null;
    this.footerEl = null;
    this.disabled = false;
    this.selected = false;
    this.onClick = (e) => {
      if (this.disabled) return;
      const control = e.target instanceof Element ? e.target.closest(CONTROL) : null;
      if (control && control !== this.trigger && control !== this.el && this.el.contains(control)) return;
      this.props.onSelect?.(e);
    };
    this.onKey = (e) => {
      if (this.disabled || e.target !== this.el || e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      this.props.onSelect?.(e);
    };
    injectStyles(document);
    this.content = h("div", { slot: cardDef.slot("content") });
    append(this.content, [props.content]);
    this.el = h(
      "div",
      { className: props.className, slot: cardDef.slot("root"), attrs: cardVariants(props), data: { clickable: props.onSelect ? true : null } },
      this.content
    );
    if (props.eyebrow !== void 0) this.ensureHeading().prepend(h("div", { slot: cardDef.slot("eyebrow") }, props.eyebrow));
    if (props.title !== void 0) this.setTitle(props.title);
    if (props.description !== void 0) this.setDescription(props.description);
    if (props.action !== void 0 && props.action !== null) {
      const action = h("div", { slot: cardDef.slot("action") });
      append(action, [props.action]);
      this.ensureHeader().append(action);
    }
    if (props.footer !== void 0) this.setFooter(props.footer);
    if (props.onSelect) this.el.addEventListener("click", this.onClick);
    this.disabled = props.disabled ?? false;
    this.selected = props.selected ?? false;
    this.syncControl();
    this.setDisabled(this.disabled);
    this.setSelected(this.selected);
  }
  setTitle(title) {
    if (title === null) {
      this.titleEl?.remove();
      this.titleEl = null;
      this.trigger = null;
      this.syncControl();
      return;
    }
    if (!this.titleEl) {
      this.titleEl = h(`h${this.props.headingLevel ?? 3}`, { slot: cardDef.slot("title") });
      const heading = this.ensureHeading();
      const eyebrow = heading.querySelector(`:scope > [data-slot="${cardDef.slot("eyebrow")}"]`);
      if (eyebrow) eyebrow.after(this.titleEl);
      else heading.prepend(this.titleEl);
      if (this.props.onSelect) {
        this.trigger = h("button", { slot: cardDef.slot("trigger"), attrs: { type: "button" } });
        this.titleEl.append(this.trigger);
      }
      this.syncControl();
    }
    (this.trigger ?? this.titleEl).replaceChildren(title);
  }
  setDescription(description) {
    if (description === null) {
      this.descriptionEl?.remove();
      this.descriptionEl = null;
      return;
    }
    this.descriptionEl ?? (this.descriptionEl = this.ensureHeading().appendChild(h("p", { slot: cardDef.slot("description") })));
    this.descriptionEl.replaceChildren(description);
  }
  setFooter(footer) {
    if (footer === null) {
      this.footerEl?.remove();
      this.footerEl = null;
      return;
    }
    this.footerEl ?? (this.footerEl = this.el.appendChild(h("div", { slot: cardDef.slot("footer") })));
    this.footerEl.replaceChildren();
    append(this.footerEl, [footer]);
  }
  setSelected(selected) {
    this.selected = selected;
    this.el.toggleAttribute("data-selected", selected);
    this.el.removeAttribute("aria-current");
    this.trigger?.removeAttribute("aria-current");
    if (selected) this.control()?.setAttribute("aria-current", "true");
  }
  setDisabled(disabled) {
    this.disabled = disabled;
    this.el.toggleAttribute("data-disabled", disabled);
    if (this.trigger) this.trigger.disabled = disabled;
    else if (this.props.onSelect) {
      this.el.tabIndex = disabled ? -1 : 0;
      if (disabled) this.el.setAttribute("aria-disabled", "true");
      else this.el.removeAttribute("aria-disabled");
    }
  }
  destroy() {
    this.el.removeEventListener("click", this.onClick);
    this.el.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
  /** What the keyboard and screen readers press: the title's button, or the card itself without a title. */
  control() {
    if (!this.props.onSelect) return null;
    return this.trigger ?? this.el;
  }
  /** Give the card the button's role while it has no title to carry it, and take it back once it has one. */
  syncControl() {
    if (!this.props.onSelect) return;
    if (this.trigger === null) {
      this.el.setAttribute("role", "button");
      this.el.addEventListener("keydown", this.onKey);
    } else {
      this.el.removeAttribute("role");
      this.el.removeAttribute("tabindex");
      this.el.removeAttribute("aria-disabled");
      this.el.removeEventListener("keydown", this.onKey);
    }
    this.setDisabled(this.disabled);
    this.setSelected(this.selected);
  }
  ensureHeader() {
    if (!this.header) {
      this.header = h("div", { slot: cardDef.slot("header") });
      this.el.prepend(this.header);
    }
    return this.header;
  }
  ensureHeading() {
    if (!this.heading) {
      this.heading = h("div", { slot: cardDef.slot("heading") });
      this.ensureHeader().prepend(this.heading);
    }
    return this.heading;
  }
};
function createCard(props = {}) {
  return new CardImpl(props);
}

export { cardDef, cardVariants, createCard };
