import { ensureUIHost } from './chunk-RSVT6IJV.js';
import './chunk-JQDXHHMA.js';
import './chunk-TNHN6RTC.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import { pageState } from './chunk-X66RJAIS.js';

// src/components/toast.ts
var toastDef = defineComponent({
  name: "toast",
  parts: ["root", "list", "item", "close", "icon", "content", "title", "description", "cancel", "action"],
  settings: {
    width: "356px",
    radius: t.radius.lg,
    background: t.surface.elev,
    border: t.border,
    foreground: t.fg.bright,
    "description-color": t.fg.muted,
    shadow: t.shadow,
    success: t.profit,
    info: t.accent,
    warning: t.highlight,
    error: t.danger
  }
});
var QUEUE_CAP = 50;
var queue = pageState("toasts@1", () => ({ toasts: [], listeners: /* @__PURE__ */ new Set(), n: 0 }));
function emit(e) {
  for (const fn of [...queue.listeners]) fn(e);
}
function raise(title, type, data = {}) {
  const id = data.id ?? ++queue.n;
  const at = queue.toasts.findIndex((x) => x.id === id);
  const next = { ...at >= 0 ? queue.toasts[at] : {}, ...data, id, type, title };
  if (at >= 0) queue.toasts[at] = next;
  else {
    queue.toasts.push(next);
    if (queue.toasts.length > QUEUE_CAP) queue.toasts.shift();
  }
  emit({ kind: "show", toast: next });
  return id;
}
function settle(id, reason) {
  const at = queue.toasts.findIndex((x) => x.id === id);
  if (at >= 0) {
    const [gone] = queue.toasts.splice(at, 1);
    if (reason === "auto") gone.onAutoClose?.(gone);
    else gone.onDismiss?.(gone);
  }
  emit({ kind: "dismiss", id });
}
var resolve = (v, arg) => typeof v === "function" && v.length > 0 ? v(arg) : v;
function promiseToast(source, data = {}) {
  const { loading, success, error, description, finally: done, ...rest } = data;
  let id = rest.id;
  if (loading !== void 0) id = raise(loading, "loading", { ...rest, description: resolve(description, void 0) });
  const p = typeof source === "function" ? source() : source;
  p.then(
    (value) => {
      const title = resolve(success, value);
      if (title !== void 0) raise(title, "success", { ...rest, id, description: resolve(description, value) });
      else if (id !== void 0) settle(id, "dismiss");
    },
    (err) => {
      const title = resolve(error, err);
      if (title !== void 0) raise(title, "error", { ...rest, id, description: resolve(description, err) });
      else if (id !== void 0) settle(id, "dismiss");
    }
  ).finally(() => done?.());
  return { id, unwrap: () => p };
}
var kind = (type) => (message, data) => raise(message, type, data);
var toast = Object.assign(kind("default"), {
  message: kind("default"),
  success: kind("success"),
  info: kind("info"),
  warning: kind("warning"),
  error: kind("error"),
  loading: kind("loading"),
  promise: promiseToast,
  dismiss(id) {
    if (id === void 0) for (const x of [...queue.toasts]) settle(x.id, "dismiss");
    else settle(id, "dismiss");
    return id;
  },
  getToasts: () => queue.toasts.slice()
});
var TEXT = {
  region: msg("ui.toast.region", "Notifications"),
  close: msg("ui.toast.close", "Close toast")
};
var DEFAULT_ICONS = {
  success: "circle-check",
  info: "circle-info",
  warning: "triangle-alert",
  error: "circle-x",
  loading: "loader",
  close: "close"
};
var KEY_NAMES = { altKey: "Alt", ctrlKey: "Control", metaKey: "Meta", shiftKey: "Shift" };
var SWIPE_THRESHOLD = 45;
var VELOCITY_THRESHOLD = 0.11;
var EXIT_MS = 400;
var injectStyles = defineStyles(
  "vela-ui-toast",
  css`@layer vela.ui{[data-slot=toast]{display:contents}[data-slot=toast-list]{--_offset-top:24px;--_offset-bottom:24px;--_offset-start:24px;--_offset-end:24px;--_gap:14px;z-index:${t.z.popover};box-sizing:border-box;width:min(${toastDef.vars.width}, calc(100% - var(--_offset-start) - var(--_offset-end)));font-family:${t.font};transition:height calc(${t.dur.med} * 2.5) ${t.ease};margin:0;padding:0;list-style:none;position:fixed}[data-slot=toast-list][data-contained]{position:absolute}[data-slot=toast-list][data-y=top]{top:var(--_offset-top)}[data-slot=toast-list][data-y=bottom]{bottom:var(--_offset-bottom)}[data-slot=toast-list][data-x=left]{inset-inline-start:var(--_offset-start)}[data-slot=toast-list][data-x=right]{inset-inline-end:var(--_offset-end)}[data-slot=toast-list][data-x=center]{margin-inline:auto;inset-inline:0}[data-slot=toast-list]:focus-visible{outline:2px solid ${t.focus};outline-offset:4px;border-radius:${toastDef.vars.radius}}[data-slot=toast-item]{--_y:0px;--_scale:1;--_swipe-x:0px;--_swipe-y:0px;--_tint:${toastDef.vars.foreground};box-sizing:border-box;border:1px solid ${toastDef.vars.border};border-radius:${toastDef.vars.radius};background:${toastDef.vars.background};box-shadow:${toastDef.vars.shadow};color:${toastDef.vars.foreground};opacity:0;overflow-wrap:anywhere;touch-action:none;-webkit-user-select:none;user-select:none;transition:transform calc(${t.dur.med} * 2.5) ${t.ease}, opacity calc(${t.dur.med} * 2.5) ${t.ease}, height calc(${t.dur.med} * 2.5) ${t.ease};gap:6px;padding:16px;font-size:13px;line-height:1.4;position:absolute;inset-inline:0}[data-slot=toast-item]:where(:not([hidden])){align-items:center;display:flex}[data-slot=toast-item][data-y=bottom]{transform-origin:bottom;bottom:0;transform:translateY(100%)}[data-slot=toast-item][data-y=top]{transform-origin:top;top:0;transform:translateY(-100%)}[data-slot=toast-item][data-mounted]{opacity:1;transform:translate(var(--_swipe-x), calc(var(--_y) + var(--_swipe-y))) scale(var(--_scale))}[data-slot=toast-item][data-mounted][data-visible=false]{opacity:0;pointer-events:none}[data-slot=toast-item][data-expanded=false][data-front=false]{overflow:hidden}[data-slot=toast-item][data-expanded=false][data-front=false]>*{opacity:0}[data-slot=toast-item][data-removed]{opacity:0;pointer-events:none}[data-slot=toast-item][data-removed=front][data-y=bottom]{transform:translateY(100%)}[data-slot=toast-item][data-removed=front][data-y=top]{transform:translateY(-100%)}[data-slot=toast-item][data-swiping]{transition:none}[data-slot=toast-item]:after{height:var(--_gap);content:"";position:absolute;inset-inline:0}[data-slot=toast-item][data-y=bottom]:after{top:100%}[data-slot=toast-item][data-y=top]:after{bottom:100%}[data-slot=toast-item]:focus-visible{outline:2px solid ${t.focus};outline-offset:2px}[data-slot=toast-item][data-invert]{--_tint:${toastDef.vars.background};border-color:${toastDef.vars.foreground};background:${toastDef.vars.foreground};color:${toastDef.vars.background}}[data-slot=toast-item][data-rich-colors][data-type=success]{--_tint:${toastDef.vars.success}}[data-slot=toast-item][data-rich-colors][data-type=info]{--_tint:${toastDef.vars.info}}[data-slot=toast-item][data-rich-colors][data-type=warning]{--_tint:${toastDef.vars.warning}}[data-slot=toast-item][data-rich-colors][data-type=error]{--_tint:${toastDef.vars.error}}[data-slot=toast-item][data-rich-colors]:is([data-type=success],[data-type=info],[data-type=warning],[data-type=error]){border-color:color-mix(in srgb, var(--_tint) 40%, ${toastDef.vars.background});background:color-mix(in srgb, var(--_tint) 14%, ${toastDef.vars.background});color:color-mix(in srgb, var(--_tint) 80%, ${toastDef.vars.foreground})}[data-slot=toast-icon]{flex:none;width:16px;height:16px;margin-inline:-3px 4px;font-size:16px;line-height:0}[data-slot=toast-icon]:where(:not([hidden])){justify-content:center;align-items:center;display:flex}[data-slot=toast-icon]:is([data-type=loading] *){animation:vela-toast-spin calc(${t.dur.med} * 5) linear infinite}[data-slot=toast-content]{flex:auto;gap:2px;min-width:0}[data-slot=toast-content]:where(:not([hidden])){flex-direction:column;display:flex}[data-slot=toast-title]{font-weight:500;line-height:1.5}[data-slot=toast-description]{color:${toastDef.vars["description-color"]};font-weight:400;line-height:1.4}[data-slot=toast-description]:is([data-rich-colors] *),[data-slot=toast-description]:is([data-invert] *){color:inherit;opacity:.85}[data-slot=toast-action],[data-slot=toast-cancel]{border-radius:${t.radius.sm};height:24px;font:inherit;cursor:pointer;transition:opacity ${t.dur.fast} ease;border:0;flex:none;padding:0 8px;font-size:12px;font-weight:500}:is([data-slot=toast-action],[data-slot=toast-cancel]):hover{opacity:.88}:is([data-slot=toast-action],[data-slot=toast-cancel]):focus-visible{outline:2px solid ${t.focus};outline-offset:2px}[data-slot=toast-action]{background:var(--_tint);color:${toastDef.vars.background}}[data-slot=toast-cancel]{background:color-mix(in srgb, currentcolor 12%, transparent);color:inherit}[data-slot=toast-close]{top:0;border:1px solid ${toastDef.vars.border};background:${toastDef.vars.background};width:20px;height:20px;color:${toastDef.vars.foreground};cursor:pointer;transition:opacity ${t.dur.fast} ease, background ${t.dur.fast} ease;border-radius:50%;padding:0;font-size:12px;line-height:0;position:absolute;inset-inline-start:0;translate:-35% -35%}[data-slot=toast-close]:where(:not([hidden])){justify-content:center;align-items:center;display:flex}[data-slot=toast-close]:is([dir=rtl] *){translate:35% -35%}[data-slot=toast-close]:hover{background:${t.surface.overlay}}[data-slot=toast-close]:focus-visible{outline:2px solid ${t.focus};outline-offset:1px}@keyframes vela-toast-spin{to{transform:rotate(360deg)}}}`
);
var px = (v) => typeof v === "number" ? `${v}px` : v;
var ToasterImpl = class {
  constructor(props) {
    this.props = props;
    this.stacks = /* @__PURE__ */ new Map();
    this.views = /* @__PURE__ */ new Map();
    this.byLi = /* @__PURE__ */ new WeakMap();
    this.paused = false;
    this.hotkeyOpen = false;
    this.onQueue = (e) => {
      if (e.kind === "show") {
        if ((e.toast.toasterId ?? null) !== (this.props.id ?? null)) return;
        this.show(e.toast);
      } else if (e.id === void 0) for (const v of [...this.views.values()]) this.remove(v);
      else {
        const v = this.views.get(e.id);
        if (v) this.remove(v);
      }
    };
    this.onKey = (e) => {
      const keys = this.props.hotkey ?? ["altKey", "KeyT"];
      const pressed = keys.length > 0 && keys.every((k) => e[k] === true || e.code === k);
      if (pressed) {
        const first = [...this.stacks.values()].find((s) => s.ol.childElementCount > 0);
        if (!first) return;
        this.hotkeyOpen = true;
        first.ol.focus();
        this.relayoutAll();
        return;
      }
      if (e.key === "Escape" && this.hotkeyOpen && this.el.contains(document.activeElement)) {
        this.hotkeyOpen = false;
        document.activeElement?.blur();
        this.relayoutAll();
      }
    };
    this.onVisibility = () => this.syncTimers();
    const host = props.host ?? document.body;
    const root = host.getRootNode();
    injectStyles(root instanceof ShadowRoot ? root : host.ownerDocument);
    this.i18n = props.i18n ?? kitTranslator();
    this.position = props.position ?? "bottom-right";
    this.gap = props.gap ?? 14;
    this.visible = props.visibleToasts ?? 3;
    const keys = (props.hotkey ?? ["altKey", "KeyT"]).map((k) => KEY_NAMES[k] ?? k.replace(/^(Key|Digit)/, "")).join("+");
    this.el = h("section", {
      className: props.className,
      slot: toastDef.slot("root"),
      attrs: {
        "aria-keyshortcuts": keys || null,
        tabindex: -1,
        "aria-live": "polite",
        "aria-relevant": "additions text",
        "aria-atomic": "false",
        dir: props.dir && props.dir !== "auto" ? props.dir : null
      }
    });
    this.relabel();
    host.append(this.el);
    if (props.theme || !this.el.parentElement?.closest(".vela-ui")) ensureUIHost(this.el, props.theme);
    queue.listeners.add(this.onQueue);
    document.addEventListener("keydown", this.onKey);
    document.addEventListener("visibilitychange", this.onVisibility);
  }
  relabel() {
    this.el.setAttribute("aria-label", this.props.containerAriaLabel ?? textOf(this.i18n, TEXT.region));
    const close = textOf(this.i18n, TEXT.close);
    for (const b of this.el.querySelectorAll(`[data-slot='${toastDef.slot("close")}']`)) b.setAttribute("aria-label", close);
  }
  destroy() {
    queue.listeners.delete(this.onQueue);
    document.removeEventListener("keydown", this.onKey);
    document.removeEventListener("visibilitychange", this.onVisibility);
    for (const v of this.views.values()) if (v.timer) clearTimeout(v.timer);
    this.views.clear();
    this.stacks.clear();
    this.el.remove();
  }
  stack(position) {
    let s = this.stacks.get(position);
    if (s) return s;
    const [y, x] = position.split("-");
    const ol = h("ol", { slot: toastDef.slot("list"), data: { y, x, contained: this.props.contained ?? false }, attrs: { tabindex: -1 } });
    this.applyOffset(ol);
    const stack = { ol, y, x, hovered: false, interacting: false };
    ol.addEventListener("mouseenter", () => this.setHover(stack, true));
    ol.addEventListener("mousemove", () => this.setHover(stack, true));
    ol.addEventListener("mouseleave", () => {
      if (!stack.interacting) this.setHover(stack, false);
    });
    ol.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      stack.interacting = true;
      this.relayout(position);
    });
    ol.addEventListener("pointerup", () => {
      stack.interacting = false;
      this.relayout(position);
    });
    ol.addEventListener("focusout", (e) => {
      if (e.relatedTarget instanceof Node && ol.contains(e.relatedTarget)) return;
      this.hotkeyOpen = false;
      this.relayout(position);
    });
    this.el.append(ol);
    this.stacks.set(position, stack);
    return stack;
  }
  applyOffset(ol) {
    const fallback = this.props.contained ? "16px" : "24px";
    const offset = this.props.offset ?? fallback;
    const sides = typeof offset === "object" ? offset : { top: offset, right: offset, bottom: offset, left: offset };
    const rtl = this.props.dir === "rtl";
    ol.style.setProperty("--_offset-top", px(sides.top ?? fallback));
    ol.style.setProperty("--_offset-bottom", px(sides.bottom ?? fallback));
    ol.style.setProperty("--_offset-start", px((rtl ? sides.right : sides.left) ?? fallback));
    ol.style.setProperty("--_offset-end", px((rtl ? sides.left : sides.right) ?? fallback));
    ol.style.setProperty("--_gap", `${this.gap}px`);
  }
  setHover(stack, hovered) {
    if (stack.hovered === hovered) return;
    stack.hovered = hovered;
    this.relayoutAll();
  }
  show(toast2) {
    const existing = this.views.get(toast2.id);
    if (existing && !existing.removed) {
      existing.toast = toast2;
      this.render(existing);
      existing.height = this.measure(existing.li);
      this.restartTimer(existing);
      this.relayout(existing.position);
      return;
    }
    const position = toast2.position ?? this.position;
    const stack = this.stack(position);
    const li = h("li", { slot: toastDef.slot("item"), data: { y: stack.y, x: stack.x }, attrs: { tabindex: 0 } });
    const view = { toast: toast2, li, position, height: 0, removed: false, duration: 0, remaining: 0, started: 0, timer: null };
    this.views.set(toast2.id, view);
    this.byLi.set(li, view);
    this.render(view);
    stack.ol.prepend(li);
    view.height = this.measure(li);
    this.bindSwipe(view, stack);
    this.restartTimer(view);
    this.relayout(position);
    requestAnimationFrame(() => li.setAttribute("data-mounted", ""));
  }
  render(view) {
    const { toast: x, li } = view;
    const opts = this.props.toastOptions ?? {};
    const dismissible = x.dismissible ?? opts.dismissible ?? true;
    li.className = [opts.className, x.className].filter(Boolean).join(" ");
    li.setAttribute("data-type", x.type);
    li.setAttribute("data-dismissible", String(dismissible));
    li.toggleAttribute("data-rich-colors", x.richColors ?? opts.richColors ?? this.props.richColors ?? false);
    li.toggleAttribute("data-invert", x.invert ?? opts.invert ?? this.props.invert ?? false);
    li.replaceChildren();
    if (dismissible && x.type !== "loading" && (x.closeButton ?? opts.closeButton ?? this.props.closeButton ?? false)) {
      const close = h("button", {
        slot: toastDef.slot("close"),
        attrs: { type: "button", "aria-label": textOf(this.i18n, TEXT.close) },
        on: { click: () => settle(x.id, "dismiss") }
      });
      close.append(this.icon(this.props.icons?.close ?? DEFAULT_ICONS.close));
      li.append(close);
    }
    const icon = x.icon === null ? null : x.icon ?? (x.type === "default" ? null : this.props.icons?.[x.type] ?? DEFAULT_ICONS[x.type]);
    if (icon !== null) li.append(h("div", { slot: toastDef.slot("icon"), data: { type: x.type } }, this.icon(icon)));
    const content = h("div", { slot: toastDef.slot("content") });
    const title = read(x.title);
    if (title !== void 0) content.append(h("div", { slot: toastDef.slot("title") }, title));
    const description = read(x.description);
    if (description !== void 0) content.append(h("div", { slot: toastDef.slot("description") }, description));
    li.append(content);
    if (x.cancel) li.append(this.button(x, x.cancel, "cancel"));
    if (x.action) li.append(this.button(x, x.action, "action"));
  }
  icon(icon) {
    return typeof icon === "string" ? iconEl(icon, this.el.ownerDocument) : icon.cloneNode(true);
  }
  button(x, action, part) {
    if (action instanceof Node) return action;
    return h("button", {
      slot: toastDef.slot(part),
      attrs: { type: "button" },
      text: action.label,
      on: {
        click: (e) => {
          action.onClick(e);
          if (part === "cancel" || !e.defaultPrevented) settle(x.id, "dismiss");
        }
      }
    });
  }
  /** The toast's natural height, whatever height the stack gives it. */
  measure(li) {
    const height = li.style.height;
    li.style.height = "auto";
    const natural = li.offsetHeight;
    li.style.height = height;
    return natural;
  }
  remove(view) {
    if (view.removed) return;
    view.removed = true;
    if (view.timer) clearTimeout(view.timer);
    view.timer = null;
    const front = view.li.getAttribute("data-front") === "true" && !view.li.hasAttribute("data-swiped");
    view.li.setAttribute("data-removed", front ? "front" : "");
    this.views.delete(view.toast.id);
    this.relayout(view.position);
    setTimeout(() => view.li.remove(), EXIT_MS);
  }
  expanded(stack) {
    return (this.props.expand ?? false) || stack.hovered || stack.interacting || this.hotkeyOpen;
  }
  relayoutAll() {
    for (const position of this.stacks.keys()) this.relayout(position);
  }
  relayout(position) {
    const stack = this.stacks.get(position);
    if (!stack) return;
    const items = [...stack.ol.children].flatMap((li) => {
      const v = this.byLi.get(li);
      return v && !v.removed ? [v] : [];
    });
    const expanded = this.expanded(stack);
    const lift = stack.y === "bottom" ? -1 : 1;
    const front = items[0]?.height ?? 0;
    let offset = 0;
    let extent = 0;
    items.forEach((v, i) => {
      const visible = i < this.visible;
      const y = expanded ? lift * offset : lift * this.gap * i;
      const scale = expanded ? 1 : 1 - i * 0.05;
      const li = v.li;
      li.style.setProperty("--_y", `${y}px`);
      li.style.setProperty("--_scale", String(scale));
      li.style.height = `${expanded || i === 0 ? v.height : front}px`;
      li.style.zIndex = String(items.length - i);
      li.setAttribute("data-index", String(i));
      li.setAttribute("data-front", String(i === 0));
      li.setAttribute("data-expanded", String(expanded));
      li.setAttribute("data-visible", String(visible));
      if (visible) extent = expanded ? offset + v.height : front + this.gap * i;
      offset += v.height + this.gap;
    });
    stack.ol.style.height = `${extent}px`;
    stack.ol.toggleAttribute("data-expanded", expanded);
    this.syncTimers();
  }
  restartTimer(view) {
    if (view.timer) clearTimeout(view.timer);
    view.timer = null;
    const opts = this.props.toastOptions ?? {};
    view.duration = view.toast.type === "loading" ? Infinity : view.toast.duration ?? opts.duration ?? this.props.duration ?? 4e3;
    view.remaining = view.duration;
    view.started = 0;
    if (!this.paused) this.runTimer(view);
  }
  runTimer(view) {
    if (view.timer || view.removed || !Number.isFinite(view.remaining)) return;
    view.started = Date.now();
    view.timer = setTimeout(() => {
      view.timer = null;
      settle(view.toast.id, "auto");
    }, view.remaining);
  }
  /** Timers stand still while a stack is spread out or held, and while the page is hidden. */
  syncTimers() {
    const paused = document.hidden || [...this.stacks.values()].some((s) => s.hovered || s.interacting) || this.hotkeyOpen;
    if (paused === this.paused) return;
    this.paused = paused;
    for (const v of this.views.values()) {
      if (paused) {
        if (!v.timer) continue;
        clearTimeout(v.timer);
        v.timer = null;
        v.remaining = Math.max(0, v.remaining - (Date.now() - v.started));
      } else this.runTimer(v);
    }
  }
  bindSwipe(view, stack) {
    const li = view.li;
    const allowed = new Set(this.props.swipeDirections ?? [stack.y, ...stack.x === "center" ? [] : [this.physicalX(stack.x)]]);
    let start = null;
    let axis = null;
    let amount = 0;
    const reset = () => {
      start = null;
      axis = null;
      amount = 0;
      li.removeAttribute("data-swiping");
      li.style.setProperty("--_swipe-x", "0px");
      li.style.setProperty("--_swipe-y", "0px");
    };
    li.addEventListener("pointerdown", (e) => {
      if (view.removed || li.getAttribute("data-dismissible") === "false" || view.toast.type === "loading") return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.target instanceof Element && e.target.closest("button, a, input, select, textarea")) return;
      start = { x: e.clientX, y: e.clientY, time: Date.now() };
      li.setPointerCapture(e.pointerId);
    });
    li.addEventListener("pointermove", (e) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!axis) {
        if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;
        axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        li.setAttribute("data-swiping", "");
      }
      const delta = axis === "x" ? dx : dy;
      const dir = axis === "x" ? delta > 0 ? "right" : "left" : delta > 0 ? "bottom" : "top";
      amount = allowed.has(dir) ? delta : delta / (1.5 + Math.abs(delta) / 20);
      li.style.setProperty(axis === "x" ? "--_swipe-x" : "--_swipe-y", `${amount}px`);
    });
    const end = () => {
      if (!start) return;
      const elapsed = Math.max(1, Date.now() - start.time);
      const dir = axis === "x" ? amount > 0 ? "right" : "left" : axis === "y" ? amount > 0 ? "bottom" : "top" : null;
      if (dir && allowed.has(dir) && (Math.abs(amount) >= SWIPE_THRESHOLD || Math.abs(amount) / elapsed > VELOCITY_THRESHOLD)) {
        const out = (axis === "x" ? li.offsetWidth : li.offsetHeight) * Math.sign(amount);
        li.removeAttribute("data-swiping");
        li.setAttribute("data-swiped", "");
        li.style.setProperty(axis === "x" ? "--_swipe-x" : "--_swipe-y", `${out}px`);
        start = null;
        settle(view.toast.id, "dismiss");
        return;
      }
      reset();
    };
    li.addEventListener("pointerup", end);
    li.addEventListener("pointercancel", reset);
  }
  physicalX(x) {
    const rtl = (this.props.dir === "rtl" || getComputedStyle(this.el.parentElement ?? document.documentElement).direction === "rtl") && this.props.dir !== "ltr";
    return rtl ? x === "left" ? "right" : "left" : x;
  }
};
function read(content) {
  return typeof content === "function" ? content() : content;
}
function createToaster(props = {}) {
  return new ToasterImpl(props);
}

export { createToaster, toast, toastDef };
