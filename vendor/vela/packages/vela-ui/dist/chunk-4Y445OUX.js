import { openPopoverTrigger, closeOpenPopovers, Popover } from './chunk-UOMXJYFV.js';
import { nextUid, runMachine, normalizeProps, spreadProps } from './chunk-GUIYFQ27.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import { variants } from './chunk-LZWZV2ZS.js';
import { ownTeardown } from './chunk-A72NWYNP.js';
import { addSlot, h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { css, defineStyles } from './chunk-XBEL4K33.js';
import * as zagListbox from '@zag-js/listbox';

function selectController(opts) {
  const options = opts.options;
  let value = opts.value ?? opts.defaultValue ?? (opts.placeholder !== void 0 ? "" : options[0]?.value ?? "");
  const size = opts.size ?? "md";
  return {
    options,
    get value() {
      return value;
    },
    size,
    fill: opts.fill ?? size !== "sm",
    disabled: opts.disabled ?? false,
    setValue(v) {
      value = v;
    },
    labelOf(v) {
      return options.find((o) => o.value === v)?.label ?? v;
    },
    pick(v) {
      value = v;
      const label = options.find((o) => o.value === v)?.label ?? v;
      opts.onValueChange?.(v, label);
      opts.onChange?.(v, label);
      return { value: v, label };
    }
  };
}
var selectDef = defineComponent({
  name: "select",
  parts: ["root", "trigger", "value", "icon", "sizer", "native", "content", "viewport", "item", "rail", "thumb"],
  settings: { radius: t.radius.md, "content-radius": t.radius.md, "thumb-radius": "2px", "focus-ring": `0 0 0 3px ${t.focus.soft}` }
});
var selectVariants = variants({ size: ["md", "sm"] });
var SELECT_STYLE_ID = "vela-ui-select-3";
var SELECT_CSS = css`@layer vela.ui{[data-slot=select-trigger]{box-sizing:border-box;border:1px solid ${t.border.strong};border-radius:${selectDef.vars.radius};width:100%;min-width:0;height:34px;color:${t.fg.bright};cursor:pointer;text-align:start;transition:border-color ${t.dur.fast} ease, box-shadow ${t.dur.fast} ease;background:0 0;outline:2px solid #0000;align-items:center;padding-block:0;padding-inline:8px 26px;font-family:inherit;font-size:14px;display:flex}[data-slot=select-trigger]:hover{border-color:${t.fg.muted}}[data-slot=select-trigger]:focus{border-color:${t.focus};box-shadow:${selectDef.vars["focus-ring"]}}[data-slot=select-value]{text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0;overflow:hidden}[data-slot=select-icon]{inset-inline-end:8px;pointer-events:none;opacity:.55;color:inherit;line-height:0;display:flex;position:absolute;top:50%;transform:translateY(-50%)}[data-slot=select-icon]>span,[data-slot=select-icon] svg{width:12px;height:12px;display:block}[data-slot=select-sizer]{visibility:hidden;height:0;font-size:13px;overflow:hidden}[data-slot=select-sizer] span{white-space:nowrap;border-inline:1px solid #0000;height:0;padding-block:0;padding-inline:8px 26px;display:block}[data-slot=select-viewport]{width:max-content;min-width:100%;max-height:none;overflow:hidden}[data-slot=select-rail]{pointer-events:none;flex:none;width:3px;margin-block:2px;margin-inline:0 1px;position:relative}[data-slot=select-thumb]{border-radius:${selectDef.vars["thumb-radius"]};background:${t.scroll};width:3px}[data-slot=select-item]{white-space:nowrap;text-align:start;border-radius:${t.radius.sm};width:auto;min-width:100%;color:inherit;cursor:pointer;font:inherit;background:0 0;border:none;padding:7px 10px;font-weight:400;display:block}[data-slot=select-item]:hover,[data-slot=select-item][data-highlighted]{background:${t.hover}}[data-slot=select-item][data-checked]{background:${t.hover.strong};color:${t.fg.bright}}[data-slot=select-item][data-checked]:hover,[data-slot=select-item][data-checked][data-highlighted]{background:${t.hover.strong}}[data-slot=select-item][data-disabled]{opacity:.4;cursor:default;background:0 0}[data-slot=select-viewport]:focus{outline:2px solid #0000}[data-slot=select-value][data-placeholder]{color:${t.fg.muted}}[data-slot=select-native]{clip-path:inset(50%);white-space:nowrap;pointer-events:none;border:0;width:1px;height:1px;margin:-1px;padding:0;position:absolute;overflow:hidden}[data-slot=select]{min-width:0;position:relative}[data-slot=select]:where(:not([hidden])){display:inline-block}[data-slot=select][data-fill]{width:100%}[data-slot=select]:not([data-fill]){flex:none;justify-self:start;width:100px}[data-slot=select][data-size=sm] [data-slot=select-trigger]{background:${t.surface.elev};border-radius:${t.radius.sm};height:28px;color:${t.fg};box-shadow:none;font-size:13px}[data-slot=select][data-size=sm] [data-slot=select-trigger]:focus{box-shadow:none;border-color:${t.fg.muted}}[data-slot=select][data-size=sm]:not([data-fill]){width:auto;max-width:200px}[data-slot~=select-content]{background:${t.bg};width:max-content;color:${t.fg};border-radius:${selectDef.vars["content-radius"]};box-shadow:${t.shadow};font:14px ${t.font};border:none;padding:4px;overflow:hidden}[data-slot~=select-content][data-size=sm]{background:${t.surface.overlay};font-size:13px}[data-slot~=select-content][data-scroll]{align-items:stretch;gap:2px;display:flex}[data-slot~=select-content][data-scroll] [data-slot=select-viewport]{scrollbar-width:none;flex:auto;min-width:min-content;max-height:240px;overflow-y:auto}[data-slot~=select-content][data-scroll] [data-slot=select-viewport]::-webkit-scrollbar{width:0;height:0;display:none}}`;
var injectStyles = defineStyles(SELECT_STYLE_ID, SELECT_CSS);
function syncThumb(list, thumb) {
  const view = list.clientHeight;
  const total = list.scrollHeight;
  if (total <= view) {
    thumb.style.height = "0";
    return;
  }
  const thumbH = Math.max(20, view / total * view);
  const top = list.scrollTop / (total - view) * (view - thumbH);
  thumb.style.height = `${Math.round(thumbH)}px`;
  thumb.style.transform = `translateY(${Math.round(top)}px`;
}
function fillSelectList(menu, options, current, onPick) {
  injectStyles(menu.ownerDocument);
  addSlot(menu, selectDef.slot("content"));
  let picked = false;
  const choose = (value) => {
    const option = options.find((o) => o.value === value);
    if (picked || !option || option.disabled) return;
    picked = true;
    onPick(option.value, option.label);
  };
  const items = options.map(
    (p) => h("button", {
      className: "vela-select-item",
      slot: selectDef.slot("item"),
      attrs: { type: "button", tabindex: -1, title: p.title },
      data: { checked: p.value === current ? "1" : null },
      text: p.label,
      on: {
        click: (e) => {
          e.stopPropagation();
          choose(p.value);
        }
      }
    })
  );
  const viewport = h("div", { className: "vela-select-items", slot: selectDef.slot("viewport") }, items);
  menu.replaceChildren(viewport);
  const mid = nextUid("vela-select-list");
  const known = options.some((o) => o.value === current);
  const machine2 = runMachine(
    zagListbox.machine,
    {
      id: mid,
      collection: zagListbox.collection({ items: options, itemToValue: (o) => o.value, itemToString: (o) => o.label, isItemDisabled: (o) => o.disabled === true }),
      selectionMode: "single",
      defaultValue: known ? [current] : [],
      defaultHighlightedValue: known ? current : null,
      // The keyboard's pick (Enter) arrives here, a beat after the key.
      onSelect: ({ value }) => choose(value)
    },
    (service) => {
      const api = zagListbox.connect(service, normalizeProps);
      spreadProps(viewport, api.getContentProps(), mid);
      options.forEach((item, i) => spreadProps(items[i], api.getItemProps({ item, highlightOnHover: true }), mid));
    }
  );
  viewport.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") e.preventDefault();
  });
  return () => machine2.stop();
}
function decorateSelectScroll(menu) {
  const list = menu.querySelector(`[data-slot='${selectDef.slot("viewport")}']`);
  if (!list) return;
  if (list.scrollHeight > 240) {
    menu.classList.add("is-scroll");
    menu.dataset.scroll = "";
    const thumb = h("div", { className: "vela-select-thumb", slot: selectDef.slot("thumb") });
    menu.appendChild(h("div", { className: "vela-select-rail", slot: selectDef.slot("rail") }, thumb));
    list.addEventListener("scroll", () => syncThumb(list, thumb));
    syncThumb(list, thumb);
  }
  menu.querySelector(`[data-slot='${selectDef.slot("item")}'][data-checked]`)?.scrollIntoView({ block: "nearest" });
  list.dispatchEvent(new Event("scroll"));
}
function toggleSelectList(trigger, options, current, onPick, opts = {}) {
  if (openPopoverTrigger() === trigger) {
    closeOpenPopovers();
    return null;
  }
  return openSelectList(trigger, options, current, onPick, opts);
}
function openSelectList(trigger, options, current, onPick, opts = {}) {
  injectStyles(trigger.ownerDocument);
  closeOpenPopovers();
  let dispose = null;
  const pop = new Popover({
    trigger,
    theme: opts.theme,
    matchWidth: opts.matchWidth ?? true,
    collisionBoundary: opts.collisionBoundary ?? opts.boundary,
    boundaryInset: opts.boundaryInset,
    side: opts.side,
    sideOffset: opts.sideOffset ?? opts.gap ?? 4,
    align: opts.align ?? "start",
    alignOffset: opts.alignOffset,
    avoidCollisions: opts.avoidCollisions,
    collisionPadding: opts.collisionPadding,
    host: opts.host,
    position: opts.position,
    zIndex: opts.zIndex,
    className: "vela-select-list",
    slot: selectDef.slot("content"),
    onClose: () => {
      dispose?.();
      dispose = null;
      const active = trigger.ownerDocument.activeElement;
      if (opts.focusList && (!active || active === trigger.ownerDocument.body || pop.el.contains(active))) trigger.focus({ preventScroll: true });
      opts.onClose?.();
    },
    content: (el) => {
      if (opts.size) el.dataset.size = opts.size;
      dispose = fillSelectList(el, options, current, (value, label) => {
        pop.hide();
        onPick(value, label);
      });
    }
  });
  pop.show();
  decorateSelectScroll(pop.el);
  pop.reposition();
  if (opts.focusList) pop.el.querySelector(`[data-slot='${selectDef.slot("viewport")}']`)?.focus({ preventScroll: true });
  return pop;
}
var Select = class {
  constructor(opts) {
    this.list = null;
    const doc = opts.list?.host?.ownerDocument ?? document;
    injectStyles(doc);
    this.ctrl = selectController(opts);
    const placed = Object.fromEntries(
      ["side", "align", "sideOffset", "alignOffset", "avoidCollisions", "collisionPadding", "collisionBoundary"].filter((k) => opts[k] !== void 0).map((k) => [k, opts[k]])
    );
    this.listOpts = { ...opts.list, ...placed, theme: opts.theme ?? opts.list?.theme, size: this.ctrl.size };
    this.placeholder = opts.placeholder;
    const label = h("span", { className: "vela-select-label", slot: selectDef.slot("value") });
    const btn = h(
      "button",
      {
        className: "vela-select-trigger",
        slot: selectDef.slot("trigger"),
        attrs: { type: "button", id: opts.id, "aria-haspopup": "listbox", "aria-expanded": "false", "aria-required": opts.required ? "true" : void 0 }
      },
      label,
      h("span", { className: "vela-select-chevron", slot: selectDef.slot("icon") }, iconEl("chevron-down", doc))
    );
    btn.disabled = this.ctrl.disabled;
    const sizer = this.ctrl.size === "sm" ? h(
      "div",
      { className: "vela-select-sizer", slot: selectDef.slot("sizer"), attrs: { "aria-hidden": "true" } },
      this.ctrl.options.map((o) => h("span", { text: o.label }))
    ) : null;
    this.native = opts.name !== void 0 ? h(
      "select",
      { slot: selectDef.slot("native"), attrs: { name: opts.name, "aria-hidden": "true", tabindex: -1 } },
      opts.placeholder !== void 0 ? h("option", { attrs: { value: "" } }) : null,
      this.ctrl.options.map((o) => h("option", { attrs: { value: o.value, disabled: o.disabled }, text: o.label }))
    ) : null;
    if (this.native) {
      this.native.required = opts.required === true;
      this.native.disabled = this.ctrl.disabled;
    }
    this.el = h("div", { className: "vela-select", slot: selectDef.slot("root"), attrs: selectVariants({ size: this.ctrl.size }), data: { fill: this.ctrl.fill } }, btn, sizer, this.native);
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      btn.focus({ preventScroll: true });
    });
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.toggle();
    });
    btn.addEventListener("keydown", (e) => {
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !this.list) {
        e.preventDefault();
        this.toggle();
      }
    });
    this.trigger = btn;
    this.labelEl = label;
    this.paint();
    this.release = ownTeardown(this.el, () => {
      this.list?.hide();
      this.list = null;
    });
  }
  get value() {
    return this.ctrl.value;
  }
  setValue(v) {
    this.ctrl.setValue(v);
    this.paint();
  }
  /** The trigger shows the picked option's label, or the placeholder while none is picked. */
  paint() {
    const v = this.ctrl.value;
    const empty = this.placeholder !== void 0 && !this.ctrl.options.some((o) => o.value === v);
    this.labelEl.textContent = empty ? this.placeholder ?? "" : this.ctrl.labelOf(v);
    this.labelEl.toggleAttribute("data-placeholder", empty);
    if (this.native) this.native.value = empty ? "" : v;
  }
  toggle() {
    this.list = toggleSelectList(
      this.trigger,
      this.ctrl.options,
      this.ctrl.value,
      (value) => {
        this.ctrl.pick(value);
        this.paint();
        this.list = null;
      },
      {
        ...this.listOpts,
        focusList: true,
        onClose: () => {
          this.list = null;
          this.trigger.setAttribute("aria-expanded", "false");
          this.listOpts.onClose?.();
        }
      }
    );
    this.trigger.setAttribute("aria-expanded", String(this.list !== null));
  }
  destroy() {
    this.release();
  }
};
function createSelect(props) {
  return new Select(props);
}

export { SELECT_CSS, SELECT_STYLE_ID, Select, createSelect, decorateSelectScroll, fillSelectList, openSelectList, selectController, selectDef, selectVariants, toggleSelectList };
