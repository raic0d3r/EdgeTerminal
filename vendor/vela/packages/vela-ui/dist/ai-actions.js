import { createTooltip } from './chunk-4NPOKZPH.js';
import { attachCopy } from './chunk-6NI34P2D.js';
import { ensureAiIcons } from './chunk-SLRCMNKU.js';
import './chunk-3Q32K4PE.js';
import './chunk-IS3DE3ZC.js';
import './chunk-GUIYFQ27.js';
import { createButton } from './chunk-U3WBZ7Y7.js';
import './chunk-FYVQO5TN.js';
import './chunk-SVGQYBMP.js';
import './chunk-LZWZV2ZS.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { ownTeardown } from './chunk-A72NWYNP.js';
import { h } from './chunk-Q6WTDVH6.js';
import './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/ai-actions.ts
var aiActionsDef = defineComponent({
  name: "ai-actions",
  parts: ["root"],
  settings: { gap: "2px" }
});
var TEXT = {
  copied: msg("ui.ai.actions.copied", "Copied")
};
var injectStyles = defineStyles(
  "vela-ui-ai-actions",
  css`@layer vela.ui{[data-slot=ai-actions]{gap:${aiActionsDef.vars.gap}}[data-slot=ai-actions]:where(:not([hidden])){align-items:center;display:inline-flex}}`
);
var AiActionsImpl = class {
  constructor(props) {
    this.props = props;
    this.entries = /* @__PURE__ */ new Map();
    this.byButton = /* @__PURE__ */ new WeakMap();
    // The tooltip of the button the pointer or the focus is entering: created here, in the
    // capture phase, so the tooltip's own listeners still see this very event.
    this.onEnter = (e) => {
      const button = e.target instanceof Element ? e.target.closest("button") : null;
      const entry = button ? this.byButton.get(button) : void 0;
      if (entry) this.tooltipOf(entry);
    };
    injectStyles(document);
    ensureAiIcons();
    const i18n = props.i18n ?? kitTranslator();
    this.el = h("div", { className: props.className, slot: aiActionsDef.slot("root"), attrs: { role: "toolbar", "aria-label": props.label ?? null } });
    for (const action of props.items) {
      const toggle = action.pressed !== void 0;
      const button = createButton({
        variant: "ghost",
        size: "icon-xs",
        icon: action.icon,
        iconPressed: action.iconPressed,
        label: action.label,
        disabled: action.disabled,
        onClick: action.onClick,
        ...toggle ? { defaultPressed: action.pressed, onPressedChange: action.onPressedChange } : {}
      });
      button.el.dataset.action = action.id;
      const entry = { action, button, label: action.label, tooltip: null, copy: null };
      if (action.copy) {
        const read = action.copy;
        entry.copy = attachCopy(button.el, {
          value: read,
          icon: action.icon,
          label: (copied) => copied ? textOf(i18n, TEXT.copied) : action.label,
          onStatusChange: (copied) => {
            entry.label = copied ? textOf(i18n, TEXT.copied) : action.label;
            entry.tooltip?.setContent(entry.label);
          }
        });
      }
      this.entries.set(action.id, entry);
      this.byButton.set(button.el, entry);
      this.el.appendChild(button.el);
      if (props.host) this.tooltipOf(entry);
    }
    this.el.addEventListener("pointerover", this.onEnter, true);
    this.el.addEventListener("focus", this.onEnter, true);
    this.release = ownTeardown(this.el, () => {
      this.el.removeEventListener("pointerover", this.onEnter, true);
      this.el.removeEventListener("focus", this.onEnter, true);
      for (const entry of this.entries.values()) {
        entry.copy?.stop();
        entry.tooltip?.destroy();
      }
    });
  }
  setPressed(id, pressed) {
    this.entries.get(id)?.button.setPressed(pressed);
  }
  setDisabled(id, disabled) {
    this.entries.get(id)?.button.setDisabled(disabled);
  }
  destroy() {
    this.release();
  }
  tooltipOf(entry) {
    if (entry.tooltip) return;
    entry.tooltip = createTooltip({ trigger: entry.button.el, content: entry.label, host: this.props.host, side: "bottom", openDelay: 300 });
  }
};
function createAiActions(props) {
  return new AiActionsImpl(props);
}

export { aiActionsDef, createAiActions };
