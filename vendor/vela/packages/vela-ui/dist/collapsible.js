import { nextUid } from './chunk-GUIYFQ27.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import { variants } from './chunk-LZWZV2ZS.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/collapsible.ts
var collapsibleDef = defineComponent({
  name: "collapsible",
  parts: ["root", "trigger", "icon", "title", "count", "chevron", "content"],
  settings: { "trigger-height": "36px", radius: t.radius.md }
});
var collapsibleVariants = variants({ variant: ["default", "label"] });
var injectStyles = defineStyles(
  "vela-ui-collapsible",
  css`@layer vela.ui{[data-slot=collapsible]{min-width:0}[data-slot=collapsible-trigger]:where(:not([hidden])){all:unset;box-sizing:border-box;cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;align-items:center;gap:8px;width:100%;display:flex}[data-slot=collapsible-trigger]:where(:not([hidden])):focus-visible{outline:2px solid ${t.focus};outline-offset:-2px}[data-slot=collapsible-trigger]:where(:not([hidden]))[data-disabled]{cursor:default;opacity:.5}[data-slot=collapsible-trigger]:where(:not([hidden]))[data-variant=default]{min-height:${collapsibleDef.vars["trigger-height"]};border-radius:${collapsibleDef.vars.radius};color:${t.fg.bright};transition:background ${t.dur.fast} ease;padding:0 12px;font-size:13px;font-weight:600}[data-slot=collapsible-trigger]:where(:not([hidden]))[data-variant=default]:not([data-disabled]):hover{background:${t.hover}}[data-slot=collapsible-trigger]:where(:not([hidden]))[data-variant=label]{color:${t.fg.muted};letter-spacing:.08em;text-transform:uppercase;transition:color ${t.dur.fast} ease;gap:6px;padding:10px 4px 4px;font-size:10px;font-weight:700}[data-slot=collapsible-trigger]:where(:not([hidden]))[data-variant=label]:not([data-disabled]):hover{color:${t.fg}}[data-slot=collapsible-title]{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}[data-slot=collapsible-count]{color:${t.fg.muted};font-variant-numeric:tabular-nums;flex:none;font-size:12px;font-weight:400}[data-slot=collapsible-count]:is([data-variant=label]>*){color:${t.fg.faint};font-size:inherit;letter-spacing:0;font-weight:600}[data-slot~=collapsible-icon],[data-slot~=collapsible-chevron]{flex:none;width:1em;height:1em;font-size:16px;line-height:0}:is([data-slot~=collapsible-icon],[data-slot~=collapsible-chevron])>svg{width:100%;height:100%}[data-slot=collapsible-chevron]{color:${t.fg.muted};transition:transform ${t.dur.med} ease;font-size:14px}[data-slot=collapsible-chevron]:is([data-variant=default]>*){margin-inline-start:auto}[data-slot=collapsible-chevron]:is([data-variant=label]>*){color:inherit;font-size:12px}[data-slot=collapsible-chevron]:is([data-variant=default][data-state=open]>*){transform:rotate(180deg)}[data-slot=collapsible-chevron]:is([data-variant=label][data-state=closed]>*){transform:rotate(-90deg)}[data-slot=collapsible-chevron]:is([data-variant=label][data-state=closed]>*):is(:lang(ae),:lang(ar),:lang(arc),:lang(bcc),:lang(bqi),:lang(ckb),:lang(dv),:lang(fa),:lang(glk),:lang(he),:lang(ku),:lang(mzn),:lang(nqo),:lang(pnb),:lang(ps),:lang(sd),:lang(ug),:lang(ur),:lang(yi)){transform:rotate(90deg)}}`
);
var CollapsibleImpl = class {
  constructor(props) {
    this.props = props;
    this.countEl = null;
    this.onClick = () => {
      if (this.disabled) return;
      this.paint(!this.isOpen);
      this.props.onOpenChange?.(this.isOpen);
    };
    injectStyles(document);
    const variant = collapsibleVariants.resolve(props).variant;
    this.isOpen = props.defaultOpen ?? false;
    this.disabled = props.disabled ?? false;
    const id = nextUid("vela-collapsible");
    this.content = h("div", { slot: collapsibleDef.slot("content"), attrs: { id } });
    if (props.content instanceof Node) this.content.appendChild(props.content);
    else props.content?.(this.content);
    this.own = !props.trigger;
    if (props.trigger) {
      this.trigger = props.trigger;
      this.titleEl = null;
    } else {
      let icon = null;
      if (props.icon) {
        icon = iconEl(props.icon, document);
        icon.dataset.slot = collapsibleDef.slot("icon");
      }
      const chevron = iconEl("chevron-down", document);
      chevron.dataset.slot = collapsibleDef.slot("chevron");
      this.titleEl = h("span", { slot: collapsibleDef.slot("title"), text: props.title ?? "" });
      this.trigger = h(
        "button",
        { slot: collapsibleDef.slot("trigger"), data: { variant }, attrs: { type: "button" } },
        variant === "label" ? chevron : null,
        icon,
        this.titleEl,
        variant === "label" ? null : chevron
      );
      this.setCount(props.count ?? null);
    }
    this.trigger.setAttribute("aria-controls", id);
    this.trigger.addEventListener("click", this.onClick);
    this.el = h("div", { className: props.className, slot: collapsibleDef.slot("root"), data: { variant } }, this.own ? this.trigger : null, this.content);
    this.paint(this.isOpen);
    this.setDisabled(this.disabled);
  }
  get open() {
    return this.isOpen;
  }
  setOpen(open) {
    this.paint(open);
  }
  setTitle(title) {
    if (this.titleEl) this.titleEl.textContent = title;
  }
  setCount(count) {
    if (!this.own) return;
    this.countEl?.remove();
    this.countEl = count === null || count === "" ? null : h("span", { slot: collapsibleDef.slot("count"), text: String(count) });
    if (this.countEl) this.titleEl.after(this.countEl);
  }
  setDisabled(disabled) {
    this.disabled = disabled;
    this.trigger.toggleAttribute("data-disabled", disabled);
    if (this.trigger instanceof HTMLButtonElement) this.trigger.disabled = disabled;
    else if (disabled) this.trigger.setAttribute("aria-disabled", "true");
    else this.trigger.removeAttribute("aria-disabled");
  }
  destroy() {
    this.trigger.removeEventListener("click", this.onClick);
  }
  paint(open) {
    this.isOpen = open;
    const state = open ? "open" : "closed";
    this.trigger.setAttribute("aria-expanded", String(open));
    for (const el of [this.trigger, this.content, this.el]) el?.setAttribute("data-state", state);
    this.content.hidden = !open;
  }
};
function createCollapsible(props = {}) {
  return new CollapsibleImpl(props);
}

export { collapsibleDef, collapsibleVariants, createCollapsible };
