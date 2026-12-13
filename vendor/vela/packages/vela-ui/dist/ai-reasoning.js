import { createAiResponse } from './chunk-3KGYK6HX.js';
import './chunk-GYNHY6DV.js';
import { createAiShimmer } from './chunk-ASFRS2JR.js';
import { createDisclosure } from './chunk-3UOIMDMO.js';
import './chunk-ECDUDYO4.js';
import './chunk-6RIW7BYI.js';
import './chunk-6NI34P2D.js';
import { ensureAiIcons } from './chunk-SLRCMNKU.js';
import './chunk-IS3DE3ZC.js';
import './chunk-GUIYFQ27.js';
import './chunk-U3WBZ7Y7.js';
import './chunk-FYVQO5TN.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import './chunk-LZWZV2ZS.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { ownTeardown } from './chunk-A72NWYNP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/ai-reasoning.ts
var aiReasoningDef = defineComponent({
  name: "ai-reasoning",
  parts: ["root", "trigger", "icon", "label", "chevron", "content", "body"],
  settings: { radius: t.radius.sm }
});
var TEXT = {
  thinking: msg("ui.ai.reasoning.thinking", "Thinking\u2026"),
  thought: msg("ui.ai.reasoning.thought", "Thought for a few seconds"),
  thoughtOne: msg("ui.ai.reasoning.thoughtOne", "Thought for 1 second"),
  thoughtFor: msg("ui.ai.reasoning.thoughtFor", "Thought for {seconds} seconds")
};
var injectStyles = defineStyles(
  "vela-ui-ai-reasoning",
  css`@layer vela.ui{[data-slot=ai-reasoning]{min-width:0}[data-slot=ai-reasoning-trigger]:where(:not([hidden])){all:unset;border-radius:${aiReasoningDef.vars.radius};max-width:100%;color:${t.fg.muted};cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;transition:color ${t.dur.fast} ease;align-items:center;gap:6px;font-size:13px;line-height:20px;display:inline-flex}[data-slot=ai-reasoning-trigger]:where(:not([hidden])):hover{color:${t.fg}}[data-slot=ai-reasoning-trigger]:where(:not([hidden])):focus-visible{outline:2px solid ${t.focus};outline-offset:2px}[data-slot~=ai-reasoning-icon],[data-slot~=ai-reasoning-chevron]{flex:none;width:1em;height:1em;font-size:14px;line-height:0}:is([data-slot~=ai-reasoning-icon],[data-slot~=ai-reasoning-chevron])>svg{width:100%;height:100%}[data-slot~=ai-reasoning-chevron]{transition:transform ${t.dur.med} ease;font-size:12px}[data-slot~=ai-reasoning-chevron]:is([data-state=open]>*){transform:rotate(180deg)}[data-slot=ai-reasoning-label]{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}[data-slot=ai-reasoning-content]{grid-template-rows:1fr}[data-slot=ai-reasoning-content]:where(:not([hidden])){display:grid}[data-slot=ai-reasoning-content][data-state=open]{animation:vela-ai-reasoning-open ${t.dur.med} ${t.ease}}[data-slot=ai-reasoning-content][data-state=closed]{animation:vela-ai-reasoning-close ${t.dur.med} ${t.ease}}[data-slot=ai-reasoning-body]{min-height:0;overflow:hidden}[data-slot=ai-reasoning-body]:is([data-empty] *){display:none}[data-slot=ai-reasoning-body]>[data-slot=ai-response]{border-inline-start:2px solid ${t.border};margin-top:8px;padding-inline-start:12px}@keyframes vela-ai-reasoning-open{0%{opacity:0;grid-template-rows:0fr}to{opacity:1;grid-template-rows:1fr}}@keyframes vela-ai-reasoning-close{0%{opacity:1;grid-template-rows:1fr}to{opacity:0;grid-template-rows:0fr}}}`
);
var part = (id, slot) => {
  const el = iconEl(id, document);
  el.dataset.slot = slot;
  return el;
};
var AiReasoningImpl = class {
  constructor(props) {
    this.props = props;
    this.startedAt = 0;
    /** The user opened or closed it: it no longer opens or closes on its own. */
    this.touched = false;
    this.timer = null;
    injectStyles(document);
    ensureAiIcons();
    this.i18n = props.i18n ?? kitTranslator();
    this.streaming = props.streaming ?? false;
    this.duration = props.duration;
    if (this.streaming) this.startedAt = Date.now();
    const slot = aiReasoningDef.slot;
    this.label = h("span", { slot: slot("label") });
    this.response = createAiResponse({ text: props.text, streaming: this.streaming, tone: "muted", size: "sm", i18n: this.i18n });
    const trigger = h("button", { slot: slot("trigger"), attrs: { type: "button" } }, part("ai-thinking", slot("icon")), this.label, part("chevron-down", slot("chevron")));
    const content = h("div", { slot: slot("content") }, h("div", { slot: slot("body") }, this.response.el));
    this.el = h("div", { className: props.className, slot: slot("root") }, trigger, content);
    this.disclosure = createDisclosure({
      root: this.el,
      trigger,
      content,
      defaultOpen: props.defaultOpen ?? this.streaming,
      onOpenChange: (open) => {
        this.touched = true;
        this.cancelClose();
        props.onOpenChange?.(open);
      }
    });
    this.paint();
    this.release = ownTeardown(this.el, () => {
      this.cancelClose();
      this.disclosure.stop();
      this.response.destroy();
    });
  }
  get open() {
    return this.disclosure.open;
  }
  get text() {
    return this.response.text;
  }
  setOpen(open) {
    this.cancelClose();
    this.disclosure.setOpen(open);
  }
  setText(text) {
    this.response.setText(text);
    this.el.toggleAttribute("data-empty", !text);
  }
  append(delta) {
    this.response.append(delta);
    this.el.toggleAttribute("data-empty", !this.response.text);
  }
  setStreaming(streaming) {
    if (streaming === this.streaming) return;
    this.streaming = streaming;
    this.response.setStreaming(streaming);
    this.cancelClose();
    if (streaming) {
      this.startedAt = Date.now();
      if (!this.touched) this.disclosure.setOpen(true);
    } else {
      this.duration ?? (this.duration = Math.max(1, Math.round((Date.now() - this.startedAt) / 1e3)));
      const delay = this.props.autoClose ?? 1e3;
      if (!this.touched && delay !== false && this.disclosure.open) {
        this.timer = setTimeout(() => {
          this.timer = null;
          this.disclosure.setOpen(false);
        }, delay);
      }
    }
    this.paint();
  }
  setDuration(seconds) {
    this.duration = seconds;
    this.paint();
  }
  destroy() {
    this.release();
  }
  cancelClose() {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }
  paint() {
    this.el.toggleAttribute("data-streaming", this.streaming);
    this.el.toggleAttribute("data-empty", !this.response.text);
    if (this.streaming) {
      this.label.replaceChildren(createAiShimmer({ text: textOf(this.i18n, TEXT.thinking), duration: 1 }).el);
      return;
    }
    const seconds = this.duration === void 0 ? void 0 : Math.round(this.duration);
    const text = seconds === void 0 || seconds <= 0 ? textOf(this.i18n, TEXT.thought) : seconds === 1 ? textOf(this.i18n, TEXT.thoughtOne) : textOf(this.i18n, TEXT.thoughtFor).replace("{seconds}", String(seconds));
    this.label.textContent = text;
  }
};
function createAiReasoning(props = {}) {
  return new AiReasoningImpl(props);
}

export { aiReasoningDef, createAiReasoning };
