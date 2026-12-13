import { isPopoverOpen, eventDismissedPopover, closeOpenPopovers } from './chunk-UOMXJYFV.js';
import { announceSurface } from './chunk-J2QJATCD.js';
import { holdForExit } from './chunk-S7USVSYP.js';
import { normalizeProps, nextUid, runMachine, spreadProps } from './chunk-GUIYFQ27.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { disposeWithin } from './chunk-A72NWYNP.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import { injectStyles } from './chunk-2GQIZM5Z.js';
import * as dialog from '@zag-js/dialog';

function dialogController(opts = {}) {
  return {
    machine: dialog.machine,
    props: {
      id: nextUid("vela-dialog"),
      modal: opts.modal ?? true,
      closeOnEscape: opts.closeOnEscape ?? true,
      closeOnInteractOutside: opts.closeOnInteractOutside ?? false,
      initialFocusEl: opts.initialFocusEl,
      onOpenChange: (d) => opts.onOpenChange?.(d.open)
    },
    connect: (service) => dialog.connect(service, normalizeProps)
  };
}
var dialogDef = defineComponent({
  name: "dialog",
  parts: ["backdrop", "positioner", "content", "header", "title", "close", "body", "footer"],
  settings: { radius: t.radius.lg }
});
var CLOSE = msg("ui.dialog.close", "Close");
var injectStyles2 = defineStyles(
  "vela-ui-dialog-5",
  css`@layer vela.ui{[data-slot=dialog-backdrop]{background:${t.backdrop};z-index:${t.z.dialog};position:fixed;inset:0}[data-slot=dialog-backdrop][data-clear]{background:0 0}[data-slot=dialog-backdrop][data-contained],[data-slot=dialog-backdrop]:is([data-layout=mobile] *){position:absolute}[data-slot=dialog-positioner]{z-index:${t.z.dialog};justify-content:center;align-items:flex-start;padding-top:10vh;display:flex;position:fixed;inset:0}[data-slot=dialog-positioner][data-contained]{position:absolute}[data-slot=dialog-positioner][data-align=center]{align-items:center;padding-top:0}[data-slot=dialog-positioner]:is([data-layout=mobile] *){align-items:stretch;padding:0;position:absolute}[data-slot=dialog-header]{border-bottom:1px solid ${t.border};-webkit-user-select:none;user-select:none;align-items:center;padding-block:9px;padding-inline:16px 9px;display:flex}[data-slot=dialog-title]{letter-spacing:.2px;color:${t.fg.bright};flex:1;font-size:17px;font-weight:600}[data-slot=dialog-close]{all:unset;cursor:pointer;border-radius:${t.radius.sm};width:30px;height:30px;color:${t.fg.muted};justify-content:center;align-items:center;font-size:15px;line-height:1;display:flex}[data-slot=dialog-close]:hover{background:${t.hover};color:${t.fg.bright}}[data-slot=dialog-close]:is([data-layout=mobile] *){width:40px;height:40px}[data-slot=dialog-body]{padding:${t.space[4]};flex:auto;min-height:0;overflow:auto}[data-slot=dialog-body][data-flush]{flex-direction:column;padding:0;display:flex;overflow:hidden}[data-slot=dialog-body]:is([data-layout=mobile] *){padding-bottom:calc(${t.space[4]} + env(safe-area-inset-bottom,0px))}[data-slot=dialog-footer]{flex:none}[data-slot=dialog-content]{background:${t.surface};color:${t.fg};border:1px solid ${t.border.strong};border-radius:${dialogDef.vars.radius};box-shadow:${t.shadow.dialog};outline:2px solid #0000;flex-direction:column;min-width:300px;max-width:min(92vw,560px);max-height:70vh;font-size:13px;display:flex;overflow:hidden}[data-slot=dialog-content][data-state=open]{animation:vela-dialog-in ${t.dur.med} ${t.ease}}[data-slot=dialog-content][data-variant=default] [data-slot=dialog-footer]{justify-content:flex-end;gap:${t.space[2]};padding:0 ${t.space[4]} ${t.space[4]};display:flex}[data-slot=dialog-content][data-variant=settings]{cursor:default;width:fit-content;min-width:min(560px,94vw);max-width:min(720px,94vw);max-height:70vh;font-size:13px}[data-slot=dialog-content][data-variant=form]{width:fit-content;min-width:min(380px,90%);max-width:min(640px,94%);max-height:82%;font-size:14px}[data-slot=dialog-content][data-variant=form] [data-slot=dialog-header]{border-bottom:none;align-items:flex-start;padding:16px 20px 20px}[data-slot=dialog-content][data-variant=form] [data-slot=dialog-title]{font-size:20px;line-height:28px}[data-slot=dialog-content][data-variant=form] [data-slot=dialog-footer]{border-top:1px solid ${t.border};justify-content:flex-end;gap:12px;padding:16px 20px;display:flex}[data-slot=dialog-content]:is([data-layout=mobile] *){border:none;border-radius:0;flex:auto;width:100%;min-width:0;max-width:none;max-height:none}@keyframes vela-dialog-in{0%{opacity:0;transform:translateY(6px)scale(.98)}to{opacity:1;transform:translateY(0)scale(1)}}}`
);
var MOBILE_DRAG_CSS = "[data-layout='mobile'] .vela-dialog { transform: none !important; }";
var VARIANT_CLASSES = { "vela-dialog--settings": "settings", "vela-dialog--form": "form" };
var Dialog = class {
  constructor(opts = {}) {
    this.opener = null;
    this.wasOpen = false;
    /** The panel and scrim's exit animation after a close; a reopen cancels it. */
    this.exit = null;
    this.destroyed = false;
    const doc = (opts.host ?? document.body).ownerDocument;
    injectStyles2(doc);
    injectStyles("vela-ui-dialog-mobile", MOBILE_DRAG_CSS, doc);
    const host = opts.host ?? doc.body;
    const part = (el, name) => {
      el.dataset.slot = dialogDef.slot(name);
      return el;
    };
    this.backdrop = part(doc.createElement("div"), "backdrop");
    this.backdrop.className = "vela-dialog-backdrop vela-ui-layer";
    if (opts.dimBackdrop !== true) {
      this.backdrop.classList.add("vela-dialog-backdrop--clear");
      this.backdrop.dataset.clear = "";
    }
    this.positioner = part(doc.createElement("div"), "positioner");
    this.positioner.className = "vela-dialog-positioner vela-ui-layer";
    if (opts.contained) {
      this.backdrop.dataset.contained = "";
      this.positioner.dataset.contained = "";
    }
    this.positioner.dataset.align = opts.align ?? "top";
    this.panel = part(doc.createElement("div"), "content");
    this.panel.className = "vela-dialog";
    const classes = (opts.className ?? "").split(/\s+/).filter(Boolean);
    const variant = opts.variant ?? classes.map((c) => VARIANT_CLASSES[c]).find((v) => v !== void 0) ?? "default";
    this.panel.dataset.variant = variant;
    if (variant !== "default") this.panel.classList.add(`vela-dialog--${variant}`);
    for (const c of classes) this.panel.classList.add(c);
    this.panel.tabIndex = -1;
    this.panel.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") e.stopPropagation();
    });
    const header = part(doc.createElement("div"), "header");
    header.className = "vela-dialog-header";
    if (opts.draggable) {
      header.style.cursor = "move";
      let sx = 0;
      let sy = 0;
      let ox = 0;
      let oy = 0;
      let dragging = false;
      header.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".vela-dialog-close")) return;
        dragging = true;
        sx = e.clientX - ox;
        sy = e.clientY - oy;
        header.setPointerCapture(e.pointerId);
      });
      header.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        ox = e.clientX - sx;
        oy = e.clientY - sy;
        this.panel.style.transform = `translate(${ox}px, ${oy}px)`;
      });
      header.addEventListener("pointerup", () => dragging = false);
    }
    if (opts.headerStart) header.appendChild(opts.headerStart);
    const title = part(doc.createElement("div"), "title");
    title.className = "vela-dialog-title";
    title.textContent = opts.title ?? "";
    this.titleEl = title;
    const close = part(doc.createElement("button"), "close");
    close.className = "vela-dialog-close";
    this.closeButton = close;
    this.setI18n(opts.i18n ?? kitTranslator());
    close.appendChild(iconEl("close", doc));
    header.append(title, close);
    this.body = part(doc.createElement("div"), "body");
    this.body.className = "vela-dialog-body";
    if (opts.flush) this.body.dataset.flush = "";
    if (opts.content instanceof Node) this.body.appendChild(opts.content);
    else if (typeof opts.content === "function") opts.content(this.body);
    this.panel.append(header, this.body);
    if (opts.footer) {
      const foot = part(doc.createElement("div"), "footer");
      foot.className = "vela-dialog-footer";
      if (opts.footer instanceof Node) foot.appendChild(opts.footer);
      else opts.footer(foot);
      this.panel.appendChild(foot);
      this.footer = foot;
    } else {
      this.footer = null;
    }
    this.positioner.appendChild(this.panel);
    host.append(this.backdrop, this.positioner);
    if (opts.closeOnBackdrop) {
      const closeOn = (e) => {
        if (e.target !== this.backdrop && e.target !== this.positioner) return;
        if (isPopoverOpen() || eventDismissedPopover(e)) {
          closeOpenPopovers();
          return;
        }
        this.hide();
      };
      this.backdrop.addEventListener("pointerdown", closeOn);
      this.positioner.addEventListener("pointerdown", closeOn);
    }
    this.ctrl = dialogController({
      ...opts,
      // Mobile chrome (fullscreen presentation): opening must never land focus on
      // an input — that pops the on-screen keyboard over the just-opened dialog.
      // Focus goes to the panel; a caller that WANTS the keyboard focuses its
      // input explicitly. Desktop keeps the caller's pick, else the machine's
      // first-tabbable default.
      initialFocusEl: () => {
        if (this.positioner.closest('[data-layout="mobile"]')) return this.panel;
        return opts.initialFocusEl?.() ?? null;
      }
    });
    const mid = String(this.ctrl.props.id);
    this.handle = runMachine(this.ctrl.machine, this.ctrl.props, (service) => {
      const api = this.ctrl.connect(service);
      const closing = this.wasOpen && !api.open;
      if (closing) this.announce(false);
      spreadProps(this.backdrop, api.getBackdropProps(), mid);
      spreadProps(this.positioner, api.getPositionerProps(), mid);
      spreadProps(this.panel, api.getContentProps(), mid);
      spreadProps(title, api.getTitleProps(), mid);
      spreadProps(close, api.getCloseTriggerProps(), mid);
      if (api.open) {
        this.exit?.cancel();
        this.exit = null;
        if (!this.wasOpen && this.positioner.parentNode === host && host.lastElementChild !== this.positioner) {
          host.append(this.backdrop, this.positioner);
        }
        this.setShown(true);
      } else if (closing) {
        this.holdExit();
      } else if (!this.exit) {
        this.setShown(false);
      }
      if (api.open && !this.wasOpen) this.announce(true);
      if (this.wasOpen && !api.open) this.restoreOpener();
      this.wasOpen = api.open;
    });
  }
  setShown(shown) {
    this.backdrop.style.display = shown ? "" : "none";
    this.positioner.style.display = shown ? "" : "none";
  }
  /** Keep the just-closed dialog up through its exit animation, then hide it — or
   *  remove it, when it was destroyed meanwhile. `spreadProps` re-applies the close
   *  props' `hidden` only when its value changes, so lifting it keeps the panel and
   *  scrim up until the exit ends. The positioner spans the viewport: inert, it lets
   *  clicks through to the page while the panel animates out. */
  holdExit() {
    const held = [this.panel, this.backdrop];
    for (const el of held) el.hidden = false;
    this.exit = holdForExit(
      held,
      () => {
        this.exit = null;
        if (this.destroyed) {
          this.detach();
        } else if (!this.open) {
          for (const el of held) el.hidden = true;
          this.setShown(false);
        }
      },
      { inert: [this.positioner] }
    );
  }
  detach() {
    this.backdrop.remove();
    this.positioner.remove();
  }
  /** Closing hands focus back to whatever opened it (Escape, the ✕, hide(), or a
   *  teardown that outruns the machine's close notification). */
  restoreOpener() {
    const opener = this.opener;
    this.opener = null;
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }
  announce(open) {
    const opener = this.opener === this.panel.ownerDocument.body ? null : this.opener;
    announceSurface(this.panel, open, "dialog", opener);
  }
  /** Speak the dialog's own words (the close button's name) through `i18n`, for a language
   *  that changes while the dialog lives; null is English. */
  setI18n(i18n) {
    this.closeButton.setAttribute("aria-label", textOf(i18n, CLOSE));
  }
  get open() {
    return this.ctrl.connect(this.handle.service).open;
  }
  show() {
    this.opener = this.panel.ownerDocument.activeElement;
    this.ctrl.connect(this.handle.service).setOpen(true);
  }
  hide() {
    this.ctrl.connect(this.handle.service).setOpen(false);
  }
  contains(node) {
    if (node == null) return false;
    if (this.panel.contains(node) || this.backdrop.contains(node) || this.positioner.contains(node)) return true;
    const el = node instanceof Element ? node : node.parentElement;
    return el?.closest(".vela-popover, .vela-menu") != null;
  }
  destroy() {
    if (this.wasOpen && !this.open) this.handle.flush();
    if (this.open) this.hide();
    this.handle.stop();
    this.destroyed = true;
    if (this.wasOpen) {
      this.wasOpen = false;
      this.announce(false);
    }
    this.restoreOpener();
    disposeWithin(this.panel);
    if (!this.exit) this.detach();
  }
};
function createDialog(props = {}) {
  return new Dialog(props);
}

export { Dialog, createDialog, dialogController, dialogDef };
