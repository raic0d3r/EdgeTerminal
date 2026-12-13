import { announceSurface } from './chunk-J2QJATCD.js';
import { holdForExit } from './chunk-S7USVSYP.js';
import { normalizeProps, nextUid, runMachine, spreadProps } from './chunk-GUIYFQ27.js';
import { disposeWithin } from './chunk-A72NWYNP.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';
import * as dialog from '@zag-js/dialog';

function drawerController(opts = {}) {
  return {
    machine: dialog.machine,
    props: {
      id: nextUid("vela-drawer"),
      modal: true,
      closeOnEscape: opts.closeOnEscape ?? true,
      closeOnInteractOutside: opts.closeOnInteractOutside ?? true,
      initialFocusEl: opts.initialFocusEl,
      onOpenChange: (d) => opts.onOpenChange?.(d.open)
    },
    connect: (service) => dialog.connect(service, normalizeProps)
  };
}
var drawerDef = defineComponent({
  name: "drawer",
  parts: ["backdrop", "positioner", "content", "grab", "title", "body"],
  settings: { radius: "14px 14px 0 0", "edge-radius": "14px", "side-width": "min(75%, 360px)", "grab-radius": "2px" }
});
var injectStyles = defineStyles(
  "vela-ui-drawer",
  css`@layer vela.ui{[data-slot=drawer-backdrop]{background:${t.backdrop};z-index:${t.z.dialog};position:fixed;inset:0}[data-slot=drawer-backdrop]:is([data-layout] *){position:absolute}[data-slot=drawer-positioner]{z-index:${t.z.dialog};justify-content:center;align-items:flex-end;display:flex;position:fixed;inset:0}[data-slot=drawer-positioner]:is([data-layout] *){position:absolute}[data-slot=drawer-content]{background:${t.surface};color:${t.fg};border:1px solid ${t.border.strong};border-radius:${drawerDef.vars.radius};box-shadow:${t.shadow.dialog};border-bottom:none;outline:2px solid #0000;flex-direction:column;width:100%;max-height:85%;font-size:13px;display:flex;overflow:hidden}[data-slot=drawer-content][data-state=open]{animation:vela-drawer-in ${t.dur.med} ${t.ease}}[data-slot=drawer-content][data-direction=top]{border:1px solid ${t.border.strong};border-radius:0;border-top:none;border-end-end-radius:${drawerDef.vars["edge-radius"]};border-end-start-radius:${drawerDef.vars["edge-radius"]}}[data-slot=drawer-content][data-direction=left],[data-slot=drawer-content][data-direction=right]{border:1px solid ${t.border.strong};width:${drawerDef.vars["side-width"]};border-radius:0;height:100%;max-height:none}[data-slot=drawer-content][data-direction=right]{border-inline-end:none;border-start-start-radius:${drawerDef.vars["edge-radius"]};border-end-start-radius:${drawerDef.vars["edge-radius"]}}[data-slot=drawer-content][data-direction=left]{border-inline-start:none;border-start-end-radius:${drawerDef.vars["edge-radius"]};border-end-end-radius:${drawerDef.vars["edge-radius"]}}[data-slot=drawer-content][data-direction=top][data-state=open]{animation-name:vela-drawer-in-top}[data-slot=drawer-content][data-direction=right][data-state=open]{animation-name:vela-drawer-in-right}[data-slot=drawer-content][data-direction=left][data-state=open],[data-slot=drawer-content][data-direction=right][data-state=open]:is(:lang(ae),:lang(ar),:lang(arc),:lang(bcc),:lang(bqi),:lang(ckb),:lang(dv),:lang(fa),:lang(glk),:lang(he),:lang(ku),:lang(mzn),:lang(nqo),:lang(pnb),:lang(ps),:lang(sd),:lang(ug),:lang(ur),:lang(yi)){animation-name:vela-drawer-in-left}[data-slot=drawer-content][data-direction=left][data-state=open]:is(:lang(ae),:lang(ar),:lang(arc),:lang(bcc),:lang(bqi),:lang(ckb),:lang(dv),:lang(fa),:lang(glk),:lang(he),:lang(ku),:lang(mzn),:lang(nqo),:lang(pnb),:lang(ps),:lang(sd),:lang(ug),:lang(ur),:lang(yi)){animation-name:vela-drawer-in-right}[data-slot=drawer-positioner][data-direction=top]{align-items:flex-start}[data-slot=drawer-positioner][data-direction=right]{justify-content:flex-end;align-items:stretch}[data-slot=drawer-positioner][data-direction=left]{justify-content:flex-start;align-items:stretch}@keyframes vela-drawer-in{0%{transform:translateY(100%)}to{transform:translateY(0)}}@keyframes vela-drawer-in-top{0%{transform:translateY(-100%)}to{transform:translateY(0)}}@keyframes vela-drawer-in-right{0%{transform:translate(100%)}to{transform:translate(0)}}@keyframes vela-drawer-in-left{0%{transform:translate(-100%)}to{transform:translate(0)}}[data-slot=drawer-grab]{cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none;flex:none;justify-content:center;align-items:center;padding:10px 0 6px;display:flex}[data-slot=drawer-grab]:before{content:"";border-radius:${drawerDef.vars["grab-radius"]};background:${t.border.strong};width:36px;height:4px}[data-slot=drawer-content][data-direction=top] [data-slot=drawer-grab]{order:1;padding:6px 0 10px}[data-slot=drawer-content]:is([data-direction=left],[data-direction=right]) [data-slot=drawer-grab]{display:none}[data-slot=drawer-title]{letter-spacing:.2px;color:${t.fg.bright};-webkit-user-select:none;user-select:none;flex:none;padding:0 16px 10px;font-size:15px;font-weight:600}[data-slot=drawer-title]:empty{display:none}[data-slot=drawer-body]{overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;min-height:0;padding:0 ${t.space[3]} calc(${t.space[3]} + env(safe-area-inset-bottom,0px));flex:auto;overflow-y:auto}}`
);
var DISMISS_FRACTION = 0.33;
var DISMISS_PX = 96;
var SLOP_PX = 8;
var HSWIPE_MIN_PX = 48;
function dismissAxis(dx, dy, direction, mirrored = false) {
  if (direction === "bottom") return { toward: dy, across: dx };
  if (direction === "top") return { toward: -dy, across: dx };
  const x = mirrored ? -dx : dx;
  return { toward: direction === "right" ? x : -x, across: dy };
}
function classifyGesture(dx, dy, ctx, direction = "bottom", mirrored = false) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP_PX) return "pending";
  const { toward, across } = dismissAxis(dx, dy, direction, mirrored);
  if (Math.abs(toward) > Math.abs(across)) return toward > 0 && !ctx.scrolled ? "drag" : "scroll";
  const vertical = direction === "top" || direction === "bottom";
  return vertical && ctx.canSwipe && !ctx.hScrollable ? "hswipe" : "scroll";
}
function dragDismisses(d, panelSizePx) {
  return d >= Math.min(DISMISS_PX, panelSizePx * DISMISS_FRACTION);
}
function swipeDirection(dx, dy) {
  if (Math.abs(dx) < HSWIPE_MIN_PX || Math.abs(dx) <= Math.abs(dy)) return null;
  return dx < 0 ? "left" : "right";
}
var Drawer = class {
  constructor(opts = {}) {
    this.opener = null;
    this.wasOpen = false;
    /** The sheet and scrim's exit animation after a close; a reopen cancels it. */
    this.exit = null;
    this.destroyed = false;
    const doc = (opts.host ?? document.body).ownerDocument;
    injectStyles(doc);
    const host = opts.host ?? doc.body;
    this.backdrop = doc.createElement("div");
    this.backdrop.className = "vela-drawer-backdrop vela-ui-layer";
    this.backdrop.dataset.slot = drawerDef.slot("backdrop");
    this.positioner = doc.createElement("div");
    this.positioner.className = "vela-drawer-positioner vela-ui-layer";
    this.positioner.dataset.slot = drawerDef.slot("positioner");
    this.panel = doc.createElement("div");
    this.panel.className = "vela-drawer";
    this.panel.dataset.slot = drawerDef.slot("content");
    this.panel.tabIndex = -1;
    const grab = doc.createElement("div");
    grab.className = "vela-drawer-grab";
    grab.dataset.slot = drawerDef.slot("grab");
    this.titleEl = doc.createElement("div");
    this.titleEl.className = "vela-drawer-title";
    this.titleEl.dataset.slot = drawerDef.slot("title");
    this.titleEl.textContent = opts.title ?? "";
    this.body = doc.createElement("div");
    this.body.className = "vela-drawer-body";
    this.body.dataset.slot = drawerDef.slot("body");
    if (opts.content instanceof Node) this.body.appendChild(opts.content);
    else if (typeof opts.content === "function") opts.content(this.body);
    this.direction = opts.direction ?? "bottom";
    if (this.direction !== "bottom") {
      this.positioner.dataset.direction = this.direction;
      this.panel.dataset.direction = this.direction;
    }
    this.panel.append(grab, this.titleEl, this.body);
    this.positioner.appendChild(this.panel);
    host.append(this.backdrop, this.positioner);
    this.wireGestures(grab, opts.onSwipe);
    this.ctrl = drawerController({ ...opts, initialFocusEl: () => this.panel });
    const mid = String(this.ctrl.props.id);
    this.handle = runMachine(this.ctrl.machine, this.ctrl.props, (service) => {
      const api = this.ctrl.connect(service);
      const closing = this.wasOpen && !api.open;
      if (closing) this.announce(false);
      spreadProps(this.backdrop, api.getBackdropProps(), mid);
      spreadProps(this.positioner, api.getPositionerProps(), mid);
      spreadProps(this.panel, api.getContentProps(), mid);
      spreadProps(this.titleEl, api.getTitleProps(), mid);
      if (api.open) {
        this.exit?.cancel();
        this.exit = null;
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
  /** Any element between `from` and the panel that has already been scrolled down —
   *  a downward pull there must scroll it back up, never drag the sheet. */
  scrolledAncestor(from) {
    let el = from instanceof Element ? from : null;
    while (el && el !== this.panel) {
      if (el.scrollTop > 0) return true;
      el = el.parentElement;
    }
    return false;
  }
  /** Any element between `from` and the panel that a pull toward this drawer's edge would
   *  scroll instead: scrolled down (bottom sheet), not at its end (top sheet), or scrolling
   *  sideways (side drawers). */
  scrollsTowardEdge(from) {
    if (this.direction === "bottom") return this.scrolledAncestor(from);
    if (this.direction !== "top") return this.hScrollableAncestor(from);
    let el = from instanceof Element ? from : null;
    while (el && el !== this.panel) {
      if (el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
      el = el.parentElement;
    }
    return false;
  }
  /** Any element between `from` and the panel that scrolls horizontally on its own
   *  (the tab strip, chip rows) — a sideways move there is ITS scroll, not a swipe. */
  hScrollableAncestor(from) {
    let el = from instanceof Element ? from : null;
    while (el && el !== this.panel) {
      if (el.scrollWidth > el.clientWidth + 1) return true;
      el = el.parentElement;
    }
    return false;
  }
  /**
   * One gesture recognizer for the whole sheet. A downward pull dismisses from
   * anywhere — the grab handle immediately, the content once it is decidedly vertical
   * and its scroller is at rest (a scrolled list keeps native scrolling). A decidedly
   * horizontal move becomes an `onSwipe` (tabbed drawers flip pages with it). The
   * non-passive touchmove hook is what keeps the browser from claiming the pull as a
   * scroll once the sheet is (or may become) the drag target.
   */
  wireGestures(grab, onSwipe) {
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let dy = 0;
    let d = 0;
    let mirrored = false;
    let mode = "idle";
    const dir = this.direction;
    const vertical = dir === "top" || dir === "bottom";
    const beginDrag = (e) => {
      mode = "drag";
      startX = e.clientX;
      startY = e.clientY;
      this.panel.style.transition = "none";
      try {
        this.panel.setPointerCapture(e.pointerId);
      } catch {
      }
    };
    this.panel.addEventListener("pointerdown", (e) => {
      if (e.isPrimary === false) return;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      dy = 0;
      d = 0;
      mirrored = !vertical && getComputedStyle(this.panel).direction === "rtl";
      if (grab.contains(e.target)) beginDrag(e);
      else mode = "pending";
    });
    this.panel.addEventListener("pointermove", (e) => {
      if (mode === "idle" || mode === "scroll") return;
      dx = e.clientX - startX;
      dy = e.clientY - startY;
      if (mode === "pending") {
        const intent = classifyGesture(
          dx,
          dy,
          {
            canSwipe: !!onSwipe,
            scrolled: this.scrollsTowardEdge(e.target),
            hScrollable: this.hScrollableAncestor(e.target)
          },
          dir,
          mirrored
        );
        if (intent === "pending") return;
        if (intent === "drag") beginDrag(e);
        else mode = intent;
      }
      if (mode === "drag") {
        d = Math.max(0, dismissAxis(e.clientX - startX, e.clientY - startY, dir, mirrored).toward);
        const shift = dir === "bottom" ? d : dir === "top" ? -d : dir === "right" !== mirrored ? d : -d;
        this.panel.style.transform = d > 0 ? vertical ? `translateY(${shift}px)` : `translateX(${shift}px)` : "";
      }
    });
    this.panel.addEventListener(
      "touchmove",
      (e) => {
        if (mode === "drag" || mode === "hswipe") {
          e.preventDefault();
          return;
        }
        if (mode !== "pending") return;
        const t2 = e.touches[0];
        if (!t2) return;
        const { toward, across } = dismissAxis(t2.clientX - startX, t2.clientY - startY, dir, mirrored);
        if (toward > Math.abs(across) && !this.scrollsTowardEdge(e.target)) e.preventDefault();
      },
      { passive: false }
    );
    const settle = () => {
      if (mode === "idle") return;
      const finished = mode;
      mode = "idle";
      if (finished === "drag") {
        this.panel.style.transition = "";
        this.panel.style.transform = "";
        const box = this.panel.getBoundingClientRect();
        if (dragDismisses(d, vertical ? box.height : box.width)) this.hide();
      } else if (finished === "hswipe") {
        const dir2 = swipeDirection(dx, dy);
        if (dir2) onSwipe?.(dir2);
      }
    };
    this.panel.addEventListener("pointerup", settle);
    this.panel.addEventListener("pointercancel", settle);
  }
  setTitle(title) {
    this.titleEl.textContent = title;
  }
  setShown(shown) {
    this.backdrop.style.display = shown ? "" : "none";
    this.positioner.style.display = shown ? "" : "none";
  }
  /** Keep the just-closed sheet up through its exit animation, then hide it — or
   *  remove it, when it was destroyed meanwhile. `spreadProps` re-applies the close
   *  props' `hidden` only when its value changes, so lifting it keeps the sheet and
   *  scrim up until the exit ends. The positioner spans the host: inert, it lets
   *  clicks through to the page while the sheet animates out. */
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
    announceSurface(this.panel, open, "drawer", opener);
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
  destroy() {
    if (this.wasOpen && !this.open) this.handle.flush();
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
function createDrawer(props = {}) {
  return new Drawer(props);
}

export { Drawer, classifyGesture, createDrawer, dismissAxis, dragDismisses, drawerController, drawerDef, swipeDirection };
