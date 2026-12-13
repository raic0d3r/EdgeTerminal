import { attachCopy } from './chunk-6NI34P2D.js';
import { createButton } from './chunk-U3WBZ7Y7.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { ownTeardown } from './chunk-A72NWYNP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';

// src/components/ai-code-block.ts
var aiCodeBlockDef = defineComponent({
  name: "ai-code-block",
  parts: ["root", "header", "language", "body", "code"],
  settings: {
    radius: t.radius.md,
    "font-mono": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    "font-size": "12.5px",
    "max-height": "none"
  }
});
var TEXT = {
  copy: msg("ui.ai.codeBlock.copy", "Copy code"),
  copied: msg("ui.ai.codeBlock.copied", "Copied")
};
var injectStyles = defineStyles(
  "vela-ui-ai-code-block",
  css`@layer vela.ui{[data-slot=ai-code-block]{border:1px solid ${t.border};border-radius:${aiCodeBlockDef.vars.radius};background:${t.surface.sunken};min-width:0;max-width:100%;color:${t.fg.bright};overflow:hidden}[data-slot=ai-code-block]:where(:not([hidden])){flex-direction:column;display:flex}[data-slot=ai-code-block-header]{border-bottom:1px solid ${t.border.faint};min-height:32px;color:${t.fg.muted};-webkit-user-select:none;user-select:none;padding-block:2px;padding-inline:12px 4px;font-size:11.5px}[data-slot=ai-code-block-header]:where(:not([hidden])){justify-content:space-between;align-items:center;gap:8px;display:flex}[data-slot=ai-code-block-language]{min-width:0;font-family:${aiCodeBlockDef.vars["font-mono"]};text-overflow:ellipsis;white-space:nowrap;overflow:hidden}[data-slot=ai-code-block-header]>[data-slot=button]{margin-inline-start:auto}[data-slot=ai-code-block-header]>[data-slot=button][data-copied]{color:${t.up}}[data-slot=ai-code-block-body]{max-height:${aiCodeBlockDef.vars["max-height"]};font-family:${aiCodeBlockDef.vars["font-mono"]};font-size:${aiCodeBlockDef.vars["font-size"]};tab-size:4;white-space:pre;-webkit-user-select:text;user-select:text;margin:0;padding:10px 12px;line-height:1.55;overflow:auto}[data-slot=ai-code-block-body]:focus-visible{outline:2px solid ${t.focus};outline-offset:-2px}[data-slot=ai-code-block-code]{font:inherit}}`
);
var AiCodeBlockImpl = class {
  constructor(props) {
    this.props = props;
    this.copy = null;
    injectStyles(document);
    const i18n = props.i18n ?? kitTranslator();
    this.source = props.code;
    this.language = props.language ?? "";
    this.languageEl = h("span", { slot: aiCodeBlockDef.slot("language") });
    this.codeEl = h("code", { slot: aiCodeBlockDef.slot("code") });
    this.header = h("div", { slot: aiCodeBlockDef.slot("header") }, this.languageEl);
    if (props.copy !== false) {
      const button = createButton({ variant: "ghost", size: "icon-xs", icon: "clone", label: textOf(i18n, TEXT.copy) });
      this.copy = attachCopy(button.el, {
        value: () => this.source,
        label: (copied) => textOf(i18n, copied ? TEXT.copied : TEXT.copy),
        onCopy: props.onCopy
      });
      this.header.appendChild(button.el);
    }
    this.el = h(
      "div",
      { className: props.className, slot: aiCodeBlockDef.slot("root") },
      this.header,
      h("pre", { slot: aiCodeBlockDef.slot("body"), attrs: { tabindex: "0" } }, this.codeEl)
    );
    this.paint();
    this.release = ownTeardown(this.el, () => this.copy?.stop());
  }
  get code() {
    return this.source;
  }
  setCode(code, language) {
    if (code === this.source && (language === void 0 || language === this.language)) return;
    this.source = code;
    if (language !== void 0) this.language = language;
    this.paint();
  }
  destroy() {
    this.release();
  }
  paint() {
    this.languageEl.textContent = this.language;
    this.el.setAttribute("data-language", this.language);
    this.header.hidden = this.props.copy === false && !this.language;
    const highlighted = this.language ? this.props.highlight?.(this.source, this.language) : null;
    if (highlighted) this.codeEl.replaceChildren(highlighted);
    else this.codeEl.textContent = this.source;
  }
};
function createAiCodeBlock(props) {
  return new AiCodeBlockImpl(props);
}

export { aiCodeBlockDef, createAiCodeBlock };
