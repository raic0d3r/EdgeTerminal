import { DropdownMenu } from './chunk-AGYLACC7.js';
import './chunk-J2QJATCD.js';
import './chunk-S7USVSYP.js';
import './chunk-RSVT6IJV.js';
import './chunk-JQDXHHMA.js';
import './chunk-TNHN6RTC.js';
import './chunk-3Q32K4PE.js';
import './chunk-GUIYFQ27.js';
import './chunk-SVGQYBMP.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import './chunk-FN2BUFNM.js';
import { ownTeardown } from './chunk-A72NWYNP.js';
import './chunk-Q6WTDVH6.js';
import './chunk-6QCILIT2.js';
import './chunk-VMCR3S2A.js';
import './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/context-menu.ts
var LONG_PRESS_MS = 500;
var PRESS_SLOP_PX = 10;
var ContextMenu = class {
  constructor(props) {
    this.menu = null;
    this.press = null;
    /** A long press opened the menu: the click its release makes, and the native context menu
     *  some touch browsers send, are its own. */
    this.pressOpened = false;
    this.onContextMenu = (e) => {
      if (e.defaultPrevented) return;
      if (this.pressOpened) {
        e.preventDefault();
        return;
      }
      const pressing = this.press !== null;
      this.cancelPress();
      let x = e.clientX;
      let y = e.clientY;
      const focused = e.target;
      if (x === 0 && y === 0 && focused && typeof focused.getBoundingClientRect === "function") {
        const r = focused.getBoundingClientRect();
        x = r.left;
        y = r.bottom;
      }
      if (!this.openAt(x, y, e)) return;
      e.preventDefault();
      if (pressing) this.pressOpened = true;
    };
    this.onPointerDown = (e) => {
      this.pressOpened = false;
      if (e.pointerType === "mouse" || !e.isPrimary) return;
      this.cancelPress();
      const timer = setTimeout(() => {
        const press = this.press;
        this.press = null;
        if (press && this.openAt(press.x, press.y, press.event)) this.pressOpened = true;
      }, LONG_PRESS_MS);
      this.press = { x: e.clientX, y: e.clientY, pointer: e.pointerId, event: e, timer };
    };
    this.onPointerMove = (e) => {
      const press = this.press;
      if (press && e.pointerId === press.pointer && Math.hypot(e.clientX - press.x, e.clientY - press.y) > PRESS_SLOP_PX) this.cancelPress();
    };
    this.cancelPress = () => {
      if (this.press) clearTimeout(this.press.timer);
      this.press = null;
    };
    this.onClick = (e) => {
      if (!this.pressOpened) return;
      this.pressOpened = false;
      e.preventDefault();
      e.stopPropagation();
    };
    this.props = props;
    this.target = props.target;
    this.items = props.items;
    this.i18n = props.i18n ?? kitTranslator();
    this.longPress = props.longPress !== false;
    const target = this.target;
    target.addEventListener("contextmenu", this.onContextMenu);
    if (this.longPress) {
      target.addEventListener("pointerdown", this.onPointerDown);
      target.addEventListener("pointermove", this.onPointerMove);
      target.addEventListener("pointerup", this.cancelPress);
      target.addEventListener("pointercancel", this.cancelPress);
      target.addEventListener("click", this.onClick, true);
      target.style.setProperty("-webkit-touch-callout", "none");
    }
    this.release = ownTeardown(target, () => this.teardown());
  }
  /** Zag's menu api (the list is built if it was not yet). */
  get api() {
    return this.ensureMenu().api;
  }
  get open() {
    return this.menu?.api.open ?? false;
  }
  /** Open at a viewport point. A function `items` is asked with `event`, else with a
   *  synthetic `contextmenu` at that point. Returns whether a menu opened. */
  openAt(x, y, event) {
    const items = typeof this.items === "function" ? this.items(event ?? new MouseEvent("contextmenu", { clientX: x, clientY: y })) : this.items;
    if (!items || items.length === 0) return false;
    const menu = this.ensureMenu();
    menu.setItems(items);
    menu.openAt(x, y);
    return true;
  }
  close() {
    this.menu?.close();
  }
  /** Replace the rows (or the function that gives them). An open menu shows rows at once. */
  setItems(items) {
    this.items = items;
    if (this.menu && this.open && typeof items !== "function") this.menu.setItems(items);
  }
  destroy() {
    this.release();
  }
  ensureMenu() {
    if (this.menu) return this.menu;
    const p = this.props;
    this.menu = new DropdownMenu({
      host: p.host ?? this.target,
      items: [],
      side: "bottom",
      align: "start",
      checkmarks: p.checkmarks ?? true,
      i18n: this.i18n,
      onSelect: (id) => p.onSelect?.(id),
      ...p.onOpenChange ? { onOpenChange: p.onOpenChange } : {},
      ...p.iconBadges !== void 0 ? { iconBadges: p.iconBadges } : {},
      ...p.minWidth !== void 0 ? { minWidth: p.minWidth } : {},
      ...p.onFavorite ? { onFavorite: p.onFavorite } : {},
      ...p.collisionPadding !== void 0 ? { collisionPadding: p.collisionPadding } : {},
      ...p.collisionBoundary !== void 0 ? { collisionBoundary: p.collisionBoundary } : {}
    });
    return this.menu;
  }
  teardown() {
    this.cancelPress();
    const target = this.target;
    target.removeEventListener("contextmenu", this.onContextMenu);
    if (this.longPress) {
      target.removeEventListener("pointerdown", this.onPointerDown);
      target.removeEventListener("pointermove", this.onPointerMove);
      target.removeEventListener("pointerup", this.cancelPress);
      target.removeEventListener("pointercancel", this.cancelPress);
      target.removeEventListener("click", this.onClick, true);
      target.style.removeProperty("-webkit-touch-callout");
    }
    this.menu?.destroy();
    this.menu = null;
  }
};
function createContextMenu(props) {
  return new ContextMenu(props);
}

export { ContextMenu, createContextMenu };
