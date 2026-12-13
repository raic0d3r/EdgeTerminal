import { createButton } from './chunk-U3WBZ7Y7.js';
import './chunk-FYVQO5TN.js';
import './chunk-SVGQYBMP.js';
import { variants } from './chunk-LZWZV2ZS.js';
import { disposeWithin } from './chunk-A72NWYNP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/ai-suggestions.ts
var aiSuggestionsDef = defineComponent({
  name: "ai-suggestions",
  parts: ["root"],
  settings: { gap: "8px", radius: "999px" }
});
var aiSuggestionsVariants = variants({ layout: ["scroll", "wrap"] });
var injectStyles = defineStyles(
  "vela-ui-ai-suggestions",
  css`@layer vela.ui{[data-slot=ai-suggestions]{gap:${aiSuggestionsDef.vars.gap};min-width:0;max-width:100%}[data-slot=ai-suggestions]:where(:not([hidden])){align-items:center;display:flex}[data-slot=ai-suggestions][data-layout=scroll]{scrollbar-width:none;overflow-x:auto}[data-slot=ai-suggestions][data-layout=scroll]::-webkit-scrollbar{display:none}[data-slot=ai-suggestions][data-layout=wrap]{flex-wrap:wrap}[data-slot=ai-suggestions]>[data-slot=button]{border-color:${t.border};border-radius:${aiSuggestionsDef.vars.radius};flex:none;padding:0 14px;font-size:13px}}`
);
function createAiSuggestions(props) {
  injectStyles(document);
  let disabled = props.disabled ?? false;
  const el = h("div", {
    className: props.className,
    slot: aiSuggestionsDef.slot("root"),
    attrs: { ...aiSuggestionsVariants(props), role: "group", "aria-label": props.label ?? null }
  });
  const setItems = (items) => {
    disposeWithin(el);
    el.replaceChildren(
      ...items.map((item) => {
        const s = typeof item === "string" ? { label: item } : item;
        const button = createButton({ text: s.label, icon: s.icon, variant: "outline", size: "sm", disabled, onClick: (e) => props.onSelect?.(s.value ?? s.label, e) });
        return button.el;
      })
    );
    el.hidden = items.length === 0;
  };
  setItems(props.items);
  return {
    el,
    setItems,
    setDisabled(next) {
      disabled = next;
      for (const button of el.querySelectorAll("button")) button.disabled = next;
    },
    destroy: () => el.remove()
  };
}

export { aiSuggestionsDef, aiSuggestionsVariants, createAiSuggestions };
