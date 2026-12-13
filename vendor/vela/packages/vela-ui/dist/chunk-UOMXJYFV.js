import { announceSurface } from './chunk-J2QJATCD.js';
import { holdForExit } from './chunk-S7USVSYP.js';
import { floatingLayerHost, ensureUIHost } from './chunk-RSVT6IJV.js';
import { viewportRect, insetRect, intersectRects, placePopover } from './chunk-3Q32K4PE.js';
import { disposeWithin } from './chunk-A72NWYNP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { css, defineStyles } from './chunk-XBEL4K33.js';
import { pageState } from './chunk-X66RJAIS.js';

// src/components/popover.ts
function popoverController(opts = {}) {
  return {
    side: opts.side ?? "bottom",
    gap: opts.sideOffset ?? opts.gap ?? 4,
    align: opts.align ?? "start",
    alignOffset: opts.alignOffset ?? 0,
    avoidCollisions: opts.avoidCollisions ?? true,
    matchWidth: opts.matchWidth ?? false,
    position: opts.position ?? "fixed",
    boundaryInset: opts.collisionPadding ?? opts.boundaryInset ?? 0,
    viewportInset: opts.collisionPadding ?? opts.viewportInset ?? 6,
    onClose: opts.onClose
  };
}
var popoverDef = defineComponent({ name: "popover", parts: ["content"] });
var POPOVER_STYLE_ID = "vela-ui-popover";
var POPOVER_CSS = css`@layer vela.ui{[data-slot~=popover-content]{z-index:${t.z.popover};box-sizing:border-box;overflow-anchor:none;position:fixed}[data-slot~=popover-content][data-position=absolute]{position:absolute}}`;
var injectStyles = defineStyles(POPOVER_STYLE_ID, POPOVER_CSS);
var showing = pageState("open-popover@1", () => ({ popover: null }));
var leaving = /* @__PURE__ */ new Set();
function closeOpenPopovers() {
  showing.popover?.hide();
}
function isPopoverOpen() {
  return showing.popover !== null;
}
function openPopoverTrigger() {
  return showing.popover?.trigger ?? null;
}
var POPOVER_DISMISS_FLAG = "__velaPopoverDismiss";
function markPopoverDismiss(e) {
  e[POPOVER_DISMISS_FLAG] = true;
}
function eventDismissedPopover(e) {
  return e[POPOVER_DISMISS_FLAG] === true;
}
function toRect(r) {
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
}
var Popover = class {
  constructor(opts) {
    this.onOutside = null;
    this.onKey = null;
    this.onReflow = null;
    this.shown = false;
    /** The pending removal of a fading-out shell; a show() that reuses the shell cancels it. */
    this.leaveTimer = null;
    /** The shell's exit animation before it leaves the DOM; a show() that reuses the shell cancels it. */
    this.exit = null;
    const doc = opts.trigger.ownerDocument;
    injectStyles(doc);
    this.trigger = opts.trigger;
    this.host = opts.host ?? floatingLayerHost(opts.trigger, doc.body);
    this.inheritsTokens = !opts.host && this.host !== doc.body;
    this.ctrl = popoverController(opts);
    this.boundary = opts.collisionBoundary ?? opts.boundary ?? "viewport";
    this.theme = opts.theme;
    this.fadeMs = Math.max(0, opts.fadeMs ?? 0);
    this.el = h("div", {
      className: "vela-popover vela-ui-layer" + (opts.className ? ` ${opts.className}` : ""),
      slot: opts.slot ? `${popoverDef.slot("content")} ${opts.slot}` : popoverDef.slot("content"),
      data: { position: this.ctrl.position }
    });
    if (opts.zIndex !== void 0) this.el.style.zIndex = String(opts.zIndex);
    this.el.addEventListener("pointerdown", (e) => e.stopPropagation());
    if (opts.content instanceof Node) this.el.appendChild(opts.content);
    else if (typeof opts.content === "function") opts.content(this.el);
  }
  get open() {
    return this.shown;
  }
  get position() {
    return this.ctrl.position;
  }
  get align() {
    return this.ctrl.align;
  }
  show() {
    if (this.shown) {
      this.place();
      return;
    }
    const previous = showing.popover;
    if (previous && previous !== this) previous.hide();
    if (this.leaveTimer !== null) {
      clearTimeout(this.leaveTimer);
      this.leaveTimer = null;
    }
    this.exit?.cancel();
    this.exit = null;
    leaving.delete(this);
    for (const p of [...leaving]) if (p.trigger === this.trigger) p.exit?.finish();
    ensureUIHost(this.el, this.inheritsTokens ? void 0 : this.theme);
    if (this.fadeMs > 0) {
      this.el.style.transition = `opacity ${this.fadeMs}ms ease`;
      this.el.style.opacity = "0";
      this.el.style.pointerEvents = "";
    }
    this.host.appendChild(this.el);
    this.shown = true;
    showing.popover = this;
    this.place();
    if (this.fadeMs > 0) this.el.style.opacity = "1";
    const onOutside = (ev) => {
      const target = ev.target;
      if (this.el.contains(target) || this.trigger.contains(target)) return;
      markPopoverDismiss(ev);
      this.hide();
    };
    const onKey = (ev) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      ev.stopPropagation();
      this.hide();
    };
    const onReflow = () => this.place();
    setTimeout(() => {
      if (this.onOutside === onOutside) document.addEventListener("pointerdown", onOutside, true);
    }, 0);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", onReflow, true);
    document.addEventListener("scroll", onReflow, true);
    this.onOutside = onOutside;
    this.onKey = onKey;
    this.onReflow = onReflow;
    announceSurface(this.el, true, "popover", this.trigger);
  }
  hide() {
    if (!this.shown) return;
    this.shown = false;
    announceSurface(this.el, false, "popover", this.trigger);
    if (this.onOutside) document.removeEventListener("pointerdown", this.onOutside, true);
    if (this.onKey) document.removeEventListener("keydown", this.onKey, true);
    if (this.onReflow) {
      window.removeEventListener("resize", this.onReflow, true);
      document.removeEventListener("scroll", this.onReflow, true);
    }
    this.onOutside = null;
    this.onKey = null;
    this.onReflow = null;
    if (this.fadeMs > 0) {
      this.el.style.opacity = "0";
      this.el.style.pointerEvents = "none";
      this.leaveTimer = setTimeout(() => {
        this.leaveTimer = null;
        this.el.remove();
      }, this.fadeMs);
    } else {
      this.exit = holdForExit(this.el, () => {
        this.exit = null;
        leaving.delete(this);
        this.el.remove();
      });
      if (this.exit) leaving.add(this);
    }
    if (showing.popover === this) showing.popover = null;
    this.ctrl.onClose?.();
  }
  /** Show if closed, hide if this instance is the open popover. */
  toggle() {
    if (this.shown) this.hide();
    else this.show();
  }
  /** Hide for good and release the kit controls in the content. A popover built per open
   *  is discarded on close instead: its owner releases the content through `onClose`. */
  destroy() {
    this.hide();
    this.exit?.finish();
    disposeWithin(this.el);
  }
  reposition() {
    if (this.shown) this.place();
  }
  clampRect() {
    const view = viewportRect(window.innerWidth, window.innerHeight, this.ctrl.viewportInset);
    const bound = this.readBoundary();
    if (!bound) return view;
    const inset = insetRect(bound, this.ctrl.boundaryInset);
    return intersectRects(view, inset);
  }
  readBoundary() {
    const b = this.boundary;
    if (b === "viewport") return null;
    const raw = typeof b === "function" ? b() : b.getBoundingClientRect();
    return raw ? toRect(raw) : null;
  }
  place() {
    const ar = this.trigger.getBoundingClientRect();
    if (this.ctrl.matchWidth) {
      this.el.style.minWidth = `${Math.round(Math.max(this.el.offsetWidth, ar.width))}px`;
    }
    const origin = this.ctrl.position === "absolute" ? this.host.getBoundingClientRect() : { left: 0, top: 0 };
    const pos = placePopover({
      trigger: toRect(ar),
      pop: { width: this.el.offsetWidth, height: this.el.offsetHeight },
      gap: this.ctrl.gap,
      align: this.ctrl.align,
      side: this.ctrl.side,
      alignOffset: this.ctrl.alignOffset,
      avoidCollisions: this.ctrl.avoidCollisions,
      clamp: this.clampRect(),
      originX: origin.left,
      originY: origin.top
    });
    this.el.style.left = `${pos.left}px`;
    this.el.style.top = `${pos.top}px`;
    this.el.dataset.side = pos.side;
    this.el.dataset.align = this.ctrl.align;
  }
};
function createPopover(props) {
  return new Popover(props);
}

export { POPOVER_CSS, POPOVER_STYLE_ID, Popover, closeOpenPopovers, createPopover, eventDismissedPopover, isPopoverOpen, openPopoverTrigger, popoverController, popoverDef };
