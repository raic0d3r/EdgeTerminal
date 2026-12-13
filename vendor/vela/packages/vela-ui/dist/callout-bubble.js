import { Popover } from './chunk-UOMXJYFV.js';
import './chunk-J2QJATCD.js';
import './chunk-S7USVSYP.js';
import './chunk-RSVT6IJV.js';
import './chunk-JQDXHHMA.js';
import './chunk-TNHN6RTC.js';
import './chunk-3Q32K4PE.js';
import { iconAt } from './chunk-SVGQYBMP.js';
import './chunk-A72NWYNP.js';
import { addSlot } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { css, defineStyles } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/callout-bubble.ts
function closesPanel(item) {
  return item.close !== false;
}
function calloutPanelRows(items) {
  const rows = [];
  for (const item of items) {
    if (item.type === "text") {
      rows.push({ type: "text", text: item.text });
      continue;
    }
    const last = rows[rows.length - 1];
    if (last && last.type === "buttons") last.buttons.push(item);
    else rows.push({ type: "buttons", buttons: [item] });
  }
  return rows;
}
var calloutBubbleDef = defineComponent({
  name: "callout-bubble",
  parts: ["root", "panel", "title", "text", "actions", "button"],
  settings: { "panel-radius": t.radius.md, "button-radius": "5px" }
});
var CALLOUT_STYLE_ID = "vela-ui-callout-bubble";
var CALLOUT_CSS = css`@layer vela.ui{[data-slot=callout-bubble]{box-sizing:border-box;cursor:default;-webkit-user-select:none;user-select:none;border-radius:50%;flex:none;place-items:center;line-height:0}[data-slot=callout-bubble]:where(:not([hidden])){display:inline-grid}[data-slot=callout-bubble][role=button]{cursor:pointer}[data-slot=callout-bubble] svg{display:block}[data-slot=callout-bubble-panel]{box-sizing:border-box;background:${t.surface.elev};border:1px solid ${t.border.strong};border-radius:${calloutBubbleDef.vars["panel-radius"]};max-width:280px;box-shadow:${t.shadow};color:${t.fg};font:${t.fontSize.md} ${t.font};flex-direction:column;gap:8px;padding:10px 12px;display:flex}[data-slot=callout-bubble-title]{color:${t.fg.bright};font-weight:600}[data-slot=callout-bubble-text]{color:${t.fg.muted};white-space:pre-line;line-height:1.45}[data-slot=callout-bubble-actions]{flex-wrap:wrap;gap:8px;display:flex}[data-slot=callout-bubble-button]{cursor:pointer;border-radius:${calloutBubbleDef.vars["button-radius"]};border:1px solid ${t.border};height:26px;color:${t.fg};font-size:${t.fontSize.md};transition:background ${t.dur.fast} ease, color ${t.dur.fast} ease, opacity ${t.dur.fast} ease, border-color ${t.dur.fast} ease;background:0 0;padding:0 10px;font-family:inherit}[data-slot=callout-bubble-button]:where([data-primary]){border-color:${t.selected.bg};background:${t.selected.bg};color:${t.selected.fg}}[data-slot=callout-bubble-button]:hover{background:${t.hover};color:${t.fg.bright};border-color:${t.fg.muted}}[data-slot=callout-bubble-button]:where([data-primary]):hover{background:${t.selected.bg};color:${t.selected.fg};opacity:.85;border-color:${t.selected.bg}}}`;
var injectStyles = defineStyles(CALLOUT_STYLE_ID, CALLOUT_CSS);
function calloutPart(el, part) {
  injectStyles(el.ownerDocument);
  addSlot(el, calloutBubbleDef.slot(part));
  return el;
}
var CalloutBubble = class {
  constructor(opts) {
    this.pop = null;
    this.spec = { icon: opts.icon, background: opts.background, label: opts.label };
    if (opts.color !== void 0) this.spec.color = opts.color;
    if (opts.panel !== void 0) this.spec.panel = opts.panel;
    this.size = opts.size ?? 16;
    this.host = opts.host;
    this.theme = opts.theme;
    this.placement = { ...opts, collisionBoundary: opts.collisionBoundary ?? opts.boundary };
    const doc = (opts.host ?? document.body).ownerDocument;
    injectStyles(doc);
    this.el = doc.createElement("span");
    this.el.className = "vela-callout";
    this.el.dataset.slot = calloutBubbleDef.slot("root");
    this.el.style.width = `${this.size}px`;
    this.el.style.height = `${this.size}px`;
    this.el.addEventListener("click", (e) => {
      if (!this.spec.panel) return;
      e.stopPropagation();
      this.toggle();
    });
    this.el.addEventListener("dblclick", (e) => {
      if (this.spec.panel) e.stopPropagation();
    });
    this.el.addEventListener("keydown", (e) => {
      if (!this.spec.panel || e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      this.toggle();
    });
    this.dress();
  }
  /** Re-dress the bubble (a status change: new icon, tint, label, panel). */
  set(spec) {
    this.spec = { ...this.spec, ...spec };
    if ("panel" in spec) this.pop?.hide();
    this.dress();
  }
  /** Whether the deployed panel is currently open. */
  get open() {
    return this.pop?.open ?? false;
  }
  /** Close the deployed panel, if any. The bubble itself stays. */
  hidePanel() {
    this.pop?.hide();
  }
  destroy() {
    this.pop?.destroy();
    this.pop = null;
    this.el.remove();
  }
  dress() {
    const clickable = this.spec.panel !== void 0;
    this.el.style.background = this.spec.background;
    this.el.style.color = this.spec.color ?? "";
    this.el.innerHTML = iconAt(this.spec.icon, this.size - 4);
    this.el.setAttribute("aria-label", this.spec.label);
    if (clickable) {
      this.el.setAttribute("role", "button");
      this.el.tabIndex = 0;
    } else {
      this.el.removeAttribute("role");
      this.el.removeAttribute("tabindex");
    }
  }
  toggle() {
    if (this.pop?.open) {
      this.pop.hide();
      return;
    }
    const panel = this.spec.panel;
    if (!panel) return;
    this.pop?.destroy();
    this.pop = new Popover({
      trigger: this.el,
      side: this.placement.side,
      align: this.placement.align,
      sideOffset: this.placement.sideOffset ?? 6,
      alignOffset: this.placement.alignOffset,
      avoidCollisions: this.placement.avoidCollisions,
      collisionPadding: this.placement.collisionPadding,
      content: (body) => this.buildPanel(body, panel),
      ...this.host ? { host: this.host } : {},
      ...this.theme ? { theme: this.theme() } : {},
      ...this.placement.collisionBoundary ? { collisionBoundary: this.placement.collisionBoundary } : {}
    });
    this.pop.show();
  }
  buildPanel(body, panel) {
    const doc = body.ownerDocument;
    const part = (tag, className, name) => {
      const el = doc.createElement(tag);
      el.className = className;
      return calloutPart(el, name);
    };
    const root = part("div", "vela-callout-panel", "panel");
    if (panel.title) {
      const title = part("div", "vela-callout-title", "title");
      title.textContent = panel.title;
      root.appendChild(title);
    }
    for (const row of calloutPanelRows(panel.items)) {
      if (row.type === "text") {
        const text = part("div", "vela-callout-text", "text");
        text.textContent = row.text;
        root.appendChild(text);
        continue;
      }
      const actions = part("div", "vela-callout-actions", "actions");
      for (const item of row.buttons) {
        const btn = part("button", "vela-callout-btn" + (item.primary ? " vela-callout-btn-primary" : ""), "button");
        btn.type = "button";
        if (item.primary) btn.dataset.primary = "";
        btn.textContent = item.label;
        btn.addEventListener("click", () => {
          item.run();
          if (closesPanel(item)) this.pop?.hide();
        });
        actions.appendChild(btn);
      }
      root.appendChild(actions);
    }
    body.appendChild(root);
  }
};
function createCalloutBubble(props) {
  return new CalloutBubble(props);
}

export { CALLOUT_CSS, CALLOUT_STYLE_ID, CalloutBubble, calloutBubbleDef, calloutPanelRows, calloutPart, closesPanel, createCalloutBubble };
