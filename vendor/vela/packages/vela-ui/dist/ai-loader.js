import { kitTranslator } from './chunk-FVH6L7FM.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/ai-loader.ts
var aiLoaderDef = defineComponent({
  name: "ai-loader",
  parts: ["root", "dot"],
  settings: { size: "6px", gap: "4px", color: t.fg.muted }
});
var LABEL = msg("ui.ai.loader.label", "Loading");
var injectStyles = defineStyles(
  "vela-ui-ai-loader",
  css`@layer vela.ui{[data-slot=ai-loader]{gap:${aiLoaderDef.vars.gap};min-height:22px;color:${aiLoaderDef.vars.color}}[data-slot=ai-loader]:where(:not([hidden])){align-items:center;display:inline-flex}[data-slot=ai-loader-dot]{width:${aiLoaderDef.vars.size};height:${aiLoaderDef.vars.size};opacity:.35;animation:vela-ai-loader calc(${t.dur.med} * 7) ease-in-out infinite;background:currentColor;border-radius:50%}[data-slot=ai-loader-dot][data-index="1"]{animation-delay:${t.dur.med}}[data-slot=ai-loader-dot][data-index="2"]{animation-delay:calc(${t.dur.med} * 2)}@media (prefers-reduced-motion:reduce){[data-slot=ai-loader-dot]{opacity:.6;animation:none}}@keyframes vela-ai-loader{0%,60%,to{opacity:.35;transform:translateY(0)}30%{opacity:1;transform:translateY(-2px)}}}`
);
function createAiLoader(props = {}) {
  injectStyles(document);
  const label = props.label ?? textOf(props.i18n ?? kitTranslator(), LABEL);
  const el = h(
    "span",
    { className: props.className, slot: aiLoaderDef.slot("root"), attrs: { role: "status", "aria-label": label } },
    [0, 1, 2].map((index) => h("span", { slot: aiLoaderDef.slot("dot"), data: { index } }))
  );
  return { el, destroy: () => el.remove() };
}

export { aiLoaderDef, createAiLoader };
