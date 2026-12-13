import { announceSurface } from './chunk-J2QJATCD.js';
import { holdForExit } from './chunk-S7USVSYP.js';
import { floatingLayerHost } from './chunk-RSVT6IJV.js';
import { zagPositioning, splitPlacement } from './chunk-3Q32K4PE.js';
import { normalizeProps, nextUid, runMachine, spreadProps } from './chunk-GUIYFQ27.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { addSlot } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import * as zagMenu from '@zag-js/menu';

function dropdownMenuController(opts) {
  return {
    machine: zagMenu.machine,
    props: {
      id: opts.id ?? nextUid("vela-menu"),
      ids: opts.triggerId ? { trigger: opts.triggerId } : void 0,
      positioning: {
        ...zagPositioning(opts, opts.placement ? splitPlacement(opts.placement) : { side: "bottom", align: "start" }),
        ...opts.getAnchorRect ? { getAnchorRect: () => opts.getAnchorRect() } : {}
      },
      onSelect: (d) => opts.onSelect?.(d.value),
      onOpenChange: (d) => opts.onOpenChange?.(d.open)
    },
    connect: (service) => zagMenu.connect(service, normalizeProps)
  };
}
var dropdownMenuDef = defineComponent({
  name: "dropdown-menu",
  parts: ["content", "item", "icon", "label", "hint", "mark", "badge", "star", "switch", "arrow", "separator"],
  settings: { radius: t.radius.md, "switch-radius": "9px" }
});
var injectStyles = defineStyles(
  "vela-ui-menu",
  css`@layer vela.ui{[data-slot~=dropdown-menu-content]{background:${t.surface};color:${t.fg};border:1px solid ${t.border.strong};border-radius:${dropdownMenuDef.vars.radius};box-shadow:${t.shadow};min-width:180px;max-height:min(60vh, var(--available-height,60vh));z-index:${t.z.menu};outline:2px solid #0000;margin:0;padding:6px;font-size:13px;list-style:none;overflow-y:auto}[data-slot~=dropdown-menu-content][data-state=open]{animation:vela-menu-in ${t.dur.fast} ${t.ease}}@keyframes vela-menu-in{0%{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:translateY(0)}}[data-slot~=dropdown-menu-item]{border-radius:${t.radius.sm};cursor:pointer;-webkit-user-select:none;user-select:none;white-space:nowrap;align-items:center;gap:10px;padding:7px 10px;display:flex}[data-slot~=dropdown-menu-item][data-highlighted]{background:${t.hover}}[data-slot~=dropdown-menu-item][data-disabled]{opacity:.4;cursor:default}[data-slot~=dropdown-menu-item] [data-slot~=dropdown-menu-icon]{width:16px;height:16px;color:${t.fg.muted};justify-content:center;font-size:16px}[data-slot~=dropdown-menu-item] [data-slot~=dropdown-menu-label]{flex:auto}[data-slot~=dropdown-menu-item] [data-slot~=dropdown-menu-hint]{color:${t.fg.faint};font-size:${t.fontSize.sm}}[data-slot~=dropdown-menu-item][data-checked]{background:${t.hover.strong};color:${t.fg.bright}}[data-slot~=dropdown-menu-item] [data-slot~=dropdown-menu-mark]{flex:none;justify-content:center;align-items:center;width:14px;display:inline-flex}[data-slot~=dropdown-menu-item] [data-slot~=dropdown-menu-mark] [data-slot~=dropdown-menu-icon]{width:14px;height:14px;color:${t.fg.bright};font-size:14px}[data-slot~=dropdown-menu-item][data-checkmark]{color:${t.fg.bright}}[data-slot~=dropdown-menu-item] [data-slot~=dropdown-menu-badge]{box-sizing:border-box;border-radius:${t.radius.md};background:${t.hover};border:1px solid ${t.border};width:24px;height:24px;color:${t.fg.muted};transition:background ${t.dur.fast} ${t.ease}, border-color ${t.dur.fast} ${t.ease}, color ${t.dur.fast} ${t.ease};flex:none;justify-content:center;align-items:center;padding:3px;display:inline-flex}[data-slot~=dropdown-menu-item] [data-slot~=dropdown-menu-badge]:empty{background:0 0;border-color:#0000}[data-slot~=dropdown-menu-item] [data-slot~=dropdown-menu-badge] [data-slot~=dropdown-menu-icon]{color:inherit}[data-slot~=dropdown-menu-item][data-highlighted] [data-slot~=dropdown-menu-badge]:not(:empty){color:${t.fg.bright}}[data-slot~=dropdown-menu-item][data-checked] [data-slot~=dropdown-menu-badge]:not(:empty),[data-slot~=dropdown-menu-item][data-checkmark] [data-slot~=dropdown-menu-badge]:not(:empty){background:color-mix(in srgb, ${t.fg.bright} 83%, ${t.surface});border-color:color-mix(in srgb, ${t.fg.bright} 40%, transparent);color:${t.surface}}[data-slot~=dropdown-menu-item] [data-slot~=dropdown-menu-star]{border-radius:${t.radius.sm};opacity:0;width:26px;height:22px;transition:opacity ${t.dur.fast} ease, background ${t.dur.fast} ease;order:98;margin-block:-3px;margin-inline:0 -5px;padding:3px 5px}[data-slot~=dropdown-menu-item][data-highlighted] [data-slot~=dropdown-menu-star]{opacity:.55}[data-slot~=dropdown-menu-item] [data-slot~=dropdown-menu-star]:hover{opacity:1;background:${t.hover.strong}}[data-slot~=dropdown-menu-item] [data-slot~=dropdown-menu-star][data-fav]{opacity:.95;color:${t.highlight}}[data-slot~=dropdown-menu-item] [data-slot~=dropdown-menu-arrow]{width:12px;color:${t.fg.faint};flex:none;order:99;margin-inline-start:auto;font-size:11px}[data-slot~=dropdown-menu-item][data-state=open]{background:${t.hover}}[data-slot~=dropdown-menu-content][data-badges]>[data-slot~=dropdown-menu-item]{padding-block:5px;padding-inline:6px 10px}[data-slot~=dropdown-menu-switch]{border-radius:${dropdownMenuDef.vars["switch-radius"]};background:${t.surface.overlay};border:1px solid ${t.border.soft};width:34px;height:18px;transition:background ${t.dur.med} ease, border-color ${t.dur.med} ease;flex:none;order:99;margin-inline-start:auto;position:relative}[data-slot~=dropdown-menu-switch]:after{content:"";top:2px;background:${t.fg.muted};width:12px;height:12px;transition:transform ${t.dur.med} ease, background ${t.dur.med} ease;border-radius:50%;position:absolute;inset-inline-start:2px}[data-slot~=dropdown-menu-switch][data-on]{background:${t.selected.bg};border-color:${t.selected.bg}}[data-slot~=dropdown-menu-switch][data-on]:after{background:${t.selected.fg};transform:translate(16px)}[data-slot~=dropdown-menu-separator]{background:${t.border};height:1px;margin:4px 6px}}`
);
function menuIcon(id, doc) {
  const el = iconEl(id, doc);
  el.dataset.slot = dropdownMenuDef.slot("icon");
  return el;
}
var TEXT = {
  addFavorite: msg("ui.menu.addFavorite", "Add to favorites"),
  removeFavorite: msg("ui.menu.removeFavorite", "Remove from favorites")
};
var ROW_INSET_PX = 7;
var SUBMENU_GAP_PX = 4;
var Surface = class _Surface {
  constructor(doc, opts) {
    this.items = [];
    /** Branch item id → the surface it opens. */
    this.subs = /* @__PURE__ */ new Map();
    /** What this level opened against, as an offset inside the host: its trigger's rect, or
     *  the point or rectangle `openAt` was given. Held in the host's space, not the
     *  viewport's, so the list keeps its place in the host: a trigger that then moves leaves
     *  it still (favorite chips shifting the caret), and a page that scrolls the host carries
     *  it along. Null on a submenu, which follows its row. */
    this.pinnedAnchor = null;
    /** The open state last announced — see {@link announce}. */
    this.shown = false;
    /** The list's exit animation after a close; a reopen cancels it. */
    this.exit = null;
    this.doc = doc;
    this.host = opts.host;
    this.onSelect = opts.onSelect;
    this.onFavorite = opts.onFavorite;
    this.i18n = opts.i18n;
    this.checkmarks = opts.checkmarks === true;
    this.iconBadges = opts.iconBadges === true;
    this.positioner = doc.createElement("div");
    this.positioner.className = "vela-ui-layer";
    this.list = doc.createElement("ul");
    this.list.className = "vela-menu";
    this.list.dataset.slot = dropdownMenuDef.slot("content");
    if (opts.minWidth) this.list.style.minWidth = opts.minWidth;
    this.positioner.appendChild(this.list);
    this.host.appendChild(this.positioner);
    const trigger = opts.trigger;
    this.opener = trigger ?? opts.opener ?? null;
    this.ctrl = dropdownMenuController({
      items: [],
      id: opts.id,
      ...opts.placement,
      onSelect: (id) => this.onSelect(id),
      getAnchorRect: () => this.anchorRect(),
      onOpenChange: (open) => {
        if (!open) this.pinnedAnchor = null;
        else if (trigger && !this.pinnedAnchor) this.pin(trigger.getBoundingClientRect());
        opts.onOpenChange?.(open);
      },
      triggerId: opts.triggerId
    });
    if (opts.submenu) {
      this.ctrl.props.positioning = {
        ...this.ctrl.props.positioning,
        offset: { mainAxis: ROW_INSET_PX + SUBMENU_GAP_PX },
        shift: -ROW_INSET_PX
      };
    }
    this.mid = String(this.ctrl.props.id);
    if (opts.triggerId && trigger) trigger.id = opts.triggerId;
    this.handle = runMachine(this.ctrl.machine, this.ctrl.props, (service) => {
      const api = this.ctrl.connect(service);
      const closing = this.shown && !api.open;
      if (closing) this.announce(false);
      if (api.open && this.exit) {
        this.exit.cancel();
        this.exit = null;
      }
      if (trigger) spreadProps(trigger, api.getTriggerProps(), this.mid);
      spreadProps(this.positioner, api.getPositionerProps(), this.mid);
      spreadProps(this.list, api.getContentProps(), this.mid);
      this.project(api);
      if (closing) this.holdExit();
      if (api.open && !this.shown) this.announce(true);
    });
  }
  /** Keep the just-closed list up through its exit animation. `spreadProps` re-applies
   *  `hidden` only when the machine's value for it changes, so the list stays shown until
   *  the exit ends — or until a reopen, which projects `hidden: false` itself. */
  holdExit() {
    this.list.hidden = false;
    this.exit = holdForExit(this.list, () => {
      this.exit = null;
      if (!this.shown) this.list.hidden = true;
    });
  }
  get api() {
    return this.ctrl.connect(this.handle.service);
  }
  /** Anchor this level to `rect`, given in viewport coordinates. */
  pin(rect) {
    const origin = this.host.getBoundingClientRect();
    this.pinnedAnchor = { x: rect.x - origin.x, y: rect.y - origin.y, width: rect.width, height: rect.height };
  }
  /** The anchor in viewport coordinates, where the host stands now. */
  anchorRect() {
    const anchor = this.pinnedAnchor;
    if (!anchor) return null;
    const origin = this.host.getBoundingClientRect();
    return { x: origin.x + anchor.x, y: origin.y + anchor.y, width: anchor.width, height: anchor.height };
  }
  announce(open) {
    this.shown = open;
    announceSurface(this.list, open, "menu", this.opener);
  }
  setItems(items) {
    this.items = items;
    for (const sub of this.subs.values()) sub.destroy();
    this.subs.clear();
    this.build();
    const api = this.api;
    for (const sub of this.subs.values()) {
      api.setChild(sub.handle.service);
      sub.api.setParent(this.handle.service);
    }
    this.handle.flush();
    if (this.subs.size > 0) queueMicrotask(() => this.handle.flush());
  }
  destroy() {
    for (const sub of this.subs.values()) sub.destroy();
    this.subs.clear();
    this.exit?.finish();
    this.handle.stop();
    if (this.shown) this.announce(false);
    this.positioner.remove();
  }
  byId(id) {
    return this.items.find((i) => i.id === id);
  }
  /** Push the machine's item props onto the rendered rows. A branch takes the submenu
   *  trigger props, which carry the child's ids and hover handlers; a leaf takes plain ones. */
  project(api) {
    for (const li of this.list.children) {
      const id = li.dataset.veiId;
      if (!id) continue;
      const sub = this.subs.get(id);
      if (sub) {
        spreadProps(li, api.getTriggerItemProps(sub.api), this.mid);
        continue;
      }
      const item = this.byId(id);
      spreadProps(li, api.getItemProps({ value: id, disabled: item?.disabled, closeOnSelect: item?.toggle ? false : void 0 }), this.mid);
    }
  }
  build() {
    const doc = this.doc;
    this.list.replaceChildren();
    const markable = this.checkmarks && this.items.some((i) => !(i.submenu && i.submenu.length > 0) && !i.toggle && i.checked !== void 0);
    const iconic = this.items.some((i) => !!i.icon);
    const badged = this.iconBadges && iconic;
    if (badged) this.list.dataset.badges = "1";
    else delete this.list.dataset.badges;
    for (const item of this.items) {
      if (item.separatorBefore) {
        const sep = doc.createElement("li");
        sep.className = "vela-menu-sep";
        sep.dataset.slot = dropdownMenuDef.slot("separator");
        sep.setAttribute("role", "separator");
        this.list.appendChild(sep);
      }
      const branch = item.submenu !== void 0 && item.submenu.length > 0;
      const li = doc.createElement("li");
      li.className = "vela-menu-item";
      li.dataset.slot = dropdownMenuDef.slot("item");
      li.dataset.veiId = item.id;
      if (item.title) li.title = item.title;
      if (item.toggle) {
        li.dataset.toggle = "1";
      }
      if (markable) {
        const mark = doc.createElement("span");
        mark.className = "vela-menu-mark";
        mark.dataset.slot = dropdownMenuDef.slot("mark");
        if (!branch && !item.toggle && item.checked) {
          mark.appendChild(menuIcon("check", doc));
          li.dataset.checkmark = "1";
        }
        li.appendChild(mark);
      } else if (!branch && !item.toggle && item.checked) {
        li.dataset.checked = "1";
      }
      if (badged) {
        const badge = doc.createElement("span");
        badge.className = "vela-menu-badge";
        badge.dataset.slot = dropdownMenuDef.slot("badge");
        if (item.icon) badge.appendChild(menuIcon(item.icon, doc));
        li.appendChild(badge);
      } else if (item.icon) {
        li.appendChild(menuIcon(item.icon, doc));
      } else if (iconic) {
        li.appendChild(menuIcon("", doc));
      }
      const label = doc.createElement("span");
      label.className = "vela-menu-label";
      label.dataset.slot = dropdownMenuDef.slot("label");
      label.textContent = item.label;
      li.appendChild(label);
      if (item.hint) {
        const hint = doc.createElement("span");
        hint.className = "vela-menu-hint";
        hint.dataset.slot = dropdownMenuDef.slot("hint");
        hint.textContent = item.hint;
        li.appendChild(hint);
      }
      if (item.favorite !== void 0 && this.onFavorite) {
        const on = item.favorite;
        const star = menuIcon(on ? "star-filled" : "star", doc);
        star.classList.add("vela-menu-star");
        addSlot(star, dropdownMenuDef.slot("star"));
        if (on) {
          star.classList.add("vela-fav");
          star.dataset.fav = "";
        }
        star.removeAttribute("aria-hidden");
        star.setAttribute("role", "button");
        star.setAttribute("aria-label", textOf(this.i18n, on ? TEXT.removeFavorite : TEXT.addFavorite));
        star.setAttribute("aria-pressed", on ? "true" : "false");
        for (const ev of ["pointerdown", "pointerup", "mousedown", "mouseup"]) {
          star.addEventListener(ev, (e) => e.stopPropagation());
        }
        star.addEventListener("click", (e) => {
          e.stopPropagation();
          e.preventDefault();
          this.onFavorite?.(item.id, !on);
        });
        li.appendChild(star);
      }
      if (item.toggle) {
        const sw = doc.createElement("span");
        sw.className = "vela-menu-switch" + (item.checked ? " on" : "");
        sw.dataset.slot = dropdownMenuDef.slot("switch");
        if (item.checked) sw.dataset.on = "";
        sw.setAttribute("aria-hidden", "true");
        li.appendChild(sw);
      }
      if (branch) {
        li.dataset.branch = "1";
        const arrow = menuIcon("chevron-right", doc);
        arrow.classList.add("vela-menu-arrow");
        addSlot(arrow, dropdownMenuDef.slot("arrow"));
        li.appendChild(arrow);
        const sub = new _Surface(doc, {
          host: this.host,
          placement: { placement: "right-start" },
          submenu: true,
          opener: li,
          onSelect: this.onSelect,
          onFavorite: this.onFavorite,
          i18n: this.i18n,
          checkmarks: this.checkmarks,
          iconBadges: this.iconBadges,
          id: `${this.mid}--${item.id}`
        });
        sub.setItems(item.submenu ?? []);
        this.subs.set(item.id, sub);
      }
      this.list.appendChild(li);
    }
  }
};
var DropdownMenu = class {
  constructor(opts) {
    const anchor = opts.trigger ?? opts.host ?? document.body;
    const doc = anchor.ownerDocument;
    injectStyles(doc);
    const host = floatingLayerHost(opts.host ?? anchor, doc.body);
    this.root = new Surface(doc, {
      host,
      placement: {
        placement: opts.placement,
        side: opts.side,
        align: opts.align,
        sideOffset: opts.sideOffset,
        alignOffset: opts.alignOffset,
        avoidCollisions: opts.avoidCollisions,
        collisionPadding: opts.collisionPadding,
        collisionBoundary: opts.collisionBoundary
      },
      onSelect: (id) => opts.onSelect?.(id),
      onOpenChange: opts.onOpenChange,
      trigger: opts.trigger,
      triggerId: opts.triggerId,
      id: opts.id,
      minWidth: opts.minWidth,
      onFavorite: opts.onFavorite,
      i18n: opts.i18n ?? kitTranslator(),
      checkmarks: opts.checkmarks,
      iconBadges: opts.iconBadges
    });
    this.root.setItems(opts.items);
  }
  get api() {
    return this.root.api;
  }
  open() {
    this.api.setOpen(true);
  }
  openAt(at, clientY = 0) {
    const rect = typeof at === "number" ? { x: at, y: clientY, width: 0, height: 0 } : { x: at.x, y: at.y, width: at.width, height: at.height };
    const api = this.api;
    queueMicrotask(() => this.root.pin(rect));
    api.setOpen(true);
    api.reposition({ getAnchorRect: () => this.root.anchorRect() });
  }
  close() {
    this.api.setOpen(false);
  }
  /** Swap the item descriptors (e.g. checked states) and re-project. */
  setItems(items) {
    this.root.setItems(items);
  }
  destroy() {
    this.root.destroy();
  }
};
function createDropdownMenu(props) {
  return new DropdownMenu(props);
}

export { DropdownMenu, createDropdownMenu, dropdownMenuController, dropdownMenuDef };
