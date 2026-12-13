import { stickToBottom } from './chunk-ZVVDKKR7.js';
import { createEmpty } from './chunk-O3HRIDVN.js';
import { ensureAiIcons } from './chunk-SLRCMNKU.js';
import { createButton } from './chunk-U3WBZ7Y7.js';
import './chunk-FYVQO5TN.js';
import './chunk-SVGQYBMP.js';
import './chunk-LZWZV2ZS.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { ownTeardown, disposeWithin } from './chunk-A72NWYNP.js';
import { h, append } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/ai-conversation.ts
var aiConversationDef = defineComponent({
  name: "ai-conversation",
  parts: ["root", "viewport", "content", "empty"],
  settings: { "max-width": "760px", gap: "24px", padding: "16px", "scroll-shadow": t.shadow.toString() }
});
var TEXT = {
  scroll: msg("ui.ai.conversation.scrollToEnd", "Scroll to the latest message")
};
var injectStyles = defineStyles(
  "vela-ui-ai-conversation",
  css`@layer vela.ui{[data-slot=ai-conversation]{flex:auto;min-width:0;min-height:0;position:relative}[data-slot=ai-conversation]:where(:not([hidden])){flex-direction:column;display:flex}[data-slot=ai-conversation-viewport]{overscroll-behavior:contain;scrollbar-gutter:stable both-edges;flex:auto;min-height:0;overflow:hidden auto}[data-slot=ai-conversation-viewport]:focus-visible{outline:2px solid ${t.focus};outline-offset:-2px}[data-slot=ai-conversation-content]{gap:${aiConversationDef.vars.gap};width:100%;max-width:${aiConversationDef.vars["max-width"]};padding:${aiConversationDef.vars.padding};margin-inline:auto}[data-slot=ai-conversation-content]:where(:not([hidden])){flex-direction:column;display:flex}[data-slot=ai-conversation-empty]{padding:${aiConversationDef.vars.padding};pointer-events:none;position:absolute;inset:0}[data-slot=ai-conversation-empty]:where(:not([hidden])){justify-content:center;align-items:center;display:flex}[data-slot=ai-conversation-empty]>*{pointer-events:auto}[data-slot=ai-conversation]>[data-slot=button]{background:${t.surface.overlay};box-shadow:${aiConversationDef.vars["scroll-shadow"]};animation:vela-ai-conversation-scroll-in ${t.dur.med} ${t.ease};border-radius:999px;position:absolute;inset-block-end:12px;inset-inline-start:50%;transform:translate(-50%)}[data-slot=ai-conversation]>[data-slot=button]:is(:lang(ae),:lang(ar),:lang(arc),:lang(bcc),:lang(bqi),:lang(ckb),:lang(dv),:lang(fa),:lang(glk),:lang(he),:lang(ku),:lang(mzn),:lang(nqo),:lang(pnb),:lang(ps),:lang(sd),:lang(ug),:lang(ur),:lang(yi)){transform:translate(50%)}@keyframes vela-ai-conversation-scroll-in{0%{opacity:0}to{opacity:1}}}`
);
var AiConversationImpl = class {
  constructor(props) {
    injectStyles(document);
    ensureAiIcons();
    const i18n = props.i18n ?? kitTranslator();
    const slot = aiConversationDef.slot;
    this.content = h("div", { slot: slot("content") });
    this.viewport = h("div", { slot: slot("viewport"), attrs: { role: "log", "aria-label": props.label ?? null, tabindex: "0" } }, this.content);
    const empty = props.empty instanceof HTMLElement ? props.empty : props.empty ? createEmpty(props.empty).el : null;
    this.emptyEl = empty ? h("div", { slot: slot("empty") }, empty) : null;
    const button = createButton({ variant: "outline", size: "icon-sm", icon: "arrow-down", label: textOf(i18n, TEXT.scroll), onClick: () => this.scrollToEnd("smooth") });
    button.el.hidden = true;
    this.scrollButton = button.el;
    this.el = h("div", { className: props.className, slot: slot("root") }, this.viewport, this.emptyEl, this.scrollButton);
    this.stick = stickToBottom({
      viewport: this.viewport,
      content: this.content,
      threshold: props.threshold,
      onChange: (atEnd) => {
        this.scrollButton.hidden = atEnd;
        this.el.toggleAttribute("data-at-end", atEnd);
        props.onStickChange?.(atEnd);
      }
    });
    this.el.toggleAttribute("data-at-end", true);
    this.observer = typeof MutationObserver === "undefined" ? null : new MutationObserver(() => this.sync());
    this.observer?.observe(this.content, { childList: true });
    this.sync();
    this.release = ownTeardown(this.el, () => {
      this.observer?.disconnect();
      this.stick.destroy();
    });
  }
  get atEnd() {
    return this.stick.atBottom;
  }
  append(...children) {
    append(this.content, children);
    this.sync();
    this.stick.update();
  }
  clear() {
    disposeWithin(this.content);
    this.content.replaceChildren();
    this.sync();
    this.stick.scrollToBottom();
  }
  scrollToEnd(behavior) {
    this.stick.scrollToBottom(behavior);
  }
  destroy() {
    this.release();
    disposeWithin(this.content);
    this.el.remove();
  }
  sync() {
    const none = this.content.childElementCount === 0;
    this.el.toggleAttribute("data-empty", none);
    if (this.emptyEl) this.emptyEl.hidden = !none;
  }
};
function createAiConversation(props = {}) {
  return new AiConversationImpl(props);
}

export { aiConversationDef, createAiConversation };
