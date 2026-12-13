import { viewportRect, placePopover, intersectRects } from './chunk-3Q32K4PE.js';
import { shortcutKeys } from './chunk-FYVQO5TN.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';

// src/components/hover-card.ts
var hoverCardDef = defineComponent({
  name: "hover-card",
  parts: ["root", "heading", "icon", "title", "description", "body", "hint"],
  settings: { radius: t.radius.md, width: "240px", "wide-width": "280px", "icon-radius": "5px", shadow: t.shadow.toString() }
});
var injectStyles = defineStyles(
  "vela-ui-hover-card",
  css`@layer vela.ui{[data-slot=hover-card]{z-index:${t.z.tooltip};width:max-content;max-width:${hoverCardDef.vars.width};border-radius:${hoverCardDef.vars.radius};border:1px solid ${t.border};background:${t.surface.elev};color:${t.fg};box-shadow:${hoverCardDef.vars.shadow};font-family:${t.font};pointer-events:none;animation:vela-hover-card-in ${t.dur.med} ${t.ease};padding:8px 10px;font-size:12px;line-height:1.4;position:fixed}[data-slot=hover-card][data-wide]{width:${hoverCardDef.vars["wide-width"]};max-width:${hoverCardDef.vars["wide-width"]}}[data-slot=hover-card][data-side=left]{--_from:4px}[data-slot=hover-card][data-side=right]{--_from:-4px}[data-slot=hover-card-heading]:where(:not([hidden])){align-items:center;gap:7px;display:flex}[data-slot=hover-card-heading]:where(:not([hidden]))>[data-slot=kbd]:first-of-type{margin-inline-start:auto}[data-slot=hover-card-icon]{border:1px solid ${t.border};border-radius:${hoverCardDef.vars["icon-radius"]};background:${t.hover};width:20px;height:20px;color:${t.fg.bright};flex:0 0 20px;justify-content:center}[data-slot=hover-card-icon]>svg{width:12px;height:12px}[data-slot=hover-card-title]{color:${t.fg.bright};font-size:11.5px;font-weight:600}[data-slot=hover-card-description]{border-top:1px solid ${t.border};color:${t.fg.muted};margin:6px 0 0;padding-top:6px;font-size:12px}[data-slot=hover-card-hint]:where(:not([hidden])){color:${t.fg.muted};align-items:center;gap:6px;margin-top:6px;font-size:11px;display:flex}@keyframes vela-hover-card-in{0%{opacity:0;transform:translateX(var(--_from,0))}to{opacity:1;transform:none}}}`
);
function createHoverCard(content, placement = "right") {
  const p = typeof placement === "string" ? { side: placement } : placement;
  const side = p.side ?? "right";
  injectStyles(document);
  let icon = null;
  if (content.icon) {
    icon = iconEl(content.icon, document);
    icon.dataset.slot = hoverCardDef.slot("icon");
  }
  const heading = h("div", { slot: hoverCardDef.slot("heading") }, icon, h("strong", { slot: hoverCardDef.slot("title"), text: content.title }), content.shortcut ? shortcutKeys(content.shortcut) : null);
  const body = content.body ? h("div", { slot: hoverCardDef.slot("body") }, content.body) : null;
  const el = h(
    "div",
    { slot: hoverCardDef.slot("root"), data: { side, wide: content.wide ?? false }, attrs: { role: "tooltip" } },
    heading,
    content.description ? h("p", { slot: hoverCardDef.slot("description"), text: content.description }) : null,
    body,
    content.hint ? h("div", { slot: hoverCardDef.slot("hint"), text: content.hint }) : null
  );
  return {
    el,
    place(anchor, gap) {
      const view = viewportRect(window.innerWidth, window.innerHeight, p.collisionPadding ?? 6);
      const b = p.collisionBoundary;
      const bound = !b || b === "viewport" ? null : typeof b === "function" ? b() : b.getBoundingClientRect();
      const pos = placePopover({
        trigger: anchor,
        pop: { width: el.offsetWidth, height: el.offsetHeight },
        gap: gap ?? p.sideOffset ?? 8,
        align: p.align ?? "center",
        side,
        alignOffset: p.alignOffset,
        avoidCollisions: p.avoidCollisions,
        clamp: bound ? intersectRects(view, bound) : view,
        originX: 0,
        originY: 0
      });
      el.style.left = `${pos.left}px`;
      el.style.top = `${pos.top}px`;
      el.dataset.side = pos.side;
    },
    destroy: () => el.remove()
  };
}
function attachHoverCard(trigger, content, opts) {
  let timer = null;
  let card = null;
  const hide = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    card?.destroy();
    card = null;
  };
  const show = () => {
    const c = content();
    if (!c || !trigger.isConnected) return;
    card = createHoverCard(c, opts);
    opts.host.appendChild(card.el);
    card.place(trigger.getBoundingClientRect());
  };
  const enter = () => {
    hide();
    timer = setTimeout(show, opts.openDelay ?? opts.delay ?? 300);
  };
  trigger.addEventListener("pointerenter", enter);
  trigger.addEventListener("pointerleave", hide);
  trigger.addEventListener("pointerdown", hide);
  return () => {
    hide();
    trigger.removeEventListener("pointerenter", enter);
    trigger.removeEventListener("pointerleave", hide);
    trigger.removeEventListener("pointerdown", hide);
  };
}

export { attachHoverCard, createHoverCard, hoverCardDef };
