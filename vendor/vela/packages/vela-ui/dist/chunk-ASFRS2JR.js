import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';

// src/components/ai-shimmer.ts
var aiShimmerDef = defineComponent({
  name: "ai-shimmer",
  parts: ["root"],
  settings: { color: t.fg.muted, highlight: t.fg.bright }
});
var injectStyles = defineStyles(
  "vela-ui-ai-shimmer",
  css`@layer vela.ui{[data-slot=ai-shimmer]{--_base:${aiShimmerDef.vars.color};--_peak:${aiShimmerDef.vars.highlight};color:#0000;background-image:linear-gradient(90deg, transparent calc(50% - var(--_spread,20px)), var(--_peak), transparent calc(50% + var(--_spread,20px))), linear-gradient(var(--_base), var(--_base));animation:vela-ai-shimmer var(--_duration,calc(${t.dur.med} * 12)) linear infinite;background-repeat:no-repeat,repeat;background-size:250% 100%,auto;-webkit-background-clip:text;background-clip:text}[data-slot=ai-shimmer]:where(:not([hidden])){display:inline-block}@media (prefers-reduced-motion:reduce){[data-slot=ai-shimmer]{color:var(--_base);background-image:none;animation:none}}@keyframes vela-ai-shimmer{0%{background-position:100%,0 0}to{background-position:0%,0 0}}}`
);
function createAiShimmer(props) {
  injectStyles(document);
  const el = h(props.as ?? "span", { className: props.className, slot: aiShimmerDef.slot("root") });
  const spread = props.spread ?? 2;
  const setText = (text) => {
    el.textContent = text;
    el.style.setProperty("--_spread", `${Math.max(1, Math.round(text.length * spread))}px`);
  };
  if (props.duration !== void 0 && props.duration > 0) el.style.setProperty("--_duration", `${props.duration}s`);
  setText(props.text);
  return { el, setText, destroy: () => el.remove() };
}

export { aiShimmerDef, createAiShimmer };
