import { disposeWithin } from './chunk-A72NWYNP.js';
import { h, append } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/ai-message.ts
var aiMessageDef = defineComponent({
  name: "ai-message",
  parts: ["root", "attachments", "content", "actions"],
  settings: { gap: "8px", "bubble-radius": t.radius.lg, "bubble-background": t.hover, "bubble-max-width": "80%" }
});
var injectStyles = defineStyles(
  "vela-ui-ai-message",
  css`@layer vela.ui{[data-slot=ai-message]{gap:${aiMessageDef.vars.gap};width:100%;min-width:0}[data-slot=ai-message]:where(:not([hidden])){flex-direction:column;align-items:flex-start;display:flex}[data-slot=ai-message][data-from=user]{align-items:flex-end}[data-slot=ai-message][data-from=system]{align-items:center}[data-slot=ai-message-content]{min-width:0;max-width:100%;color:${t.fg};overflow-wrap:anywhere;-webkit-user-select:text;user-select:text;gap:12px;font-size:14px;line-height:1.55}[data-slot=ai-message-content]:where(:not([hidden])){flex-direction:column;display:flex}[data-slot=ai-message-content]:empty{display:none}[data-slot=ai-message-content]:is([data-from=assistant]>*){width:100%}[data-slot=ai-message-content]:is([data-from=user]>*){max-width:${aiMessageDef.vars["bubble-max-width"]};border-radius:${aiMessageDef.vars["bubble-radius"]};background:${aiMessageDef.vars["bubble-background"]};color:${t.fg.bright};white-space:pre-wrap;padding:8px 14px}[data-slot=ai-message-content]:is([data-from=system]>*){color:${t.fg.muted};text-align:center;font-size:12px}[data-slot=ai-message-attachments]{max-width:100%}[data-slot=ai-message-attachments]:is([data-from=user]>*){max-width:${aiMessageDef.vars["bubble-max-width"]}}[data-slot=ai-message-actions]{min-height:26px}[data-slot=ai-message-actions]:where(:not([hidden])){align-items:center;display:flex}}`
);
function createAiMessage(props) {
  injectStyles(document);
  const slot = aiMessageDef.slot;
  const content = h("div", { slot: slot("content") }, props.content);
  const el = h("div", { className: props.className, slot: slot("root"), data: { from: props.from } }, content);
  const regions = { attachments: null, actions: null };
  const setRegion = (part, children) => {
    const old = regions[part];
    if (old) {
      disposeWithin(old);
      old.remove();
    }
    regions[part] = null;
    if (children === null || children === void 0 || children === false) return;
    const region = h("div", { slot: slot(part) });
    append(region, [children]);
    regions[part] = region;
    if (part === "attachments") content.before(region);
    else el.appendChild(region);
  };
  setRegion("attachments", props.attachments);
  setRegion("actions", props.actions);
  return {
    el,
    content,
    append: (...children) => append(content, children),
    setActions: (actions) => setRegion("actions", actions),
    setAttachments: (attachments) => setRegion("attachments", attachments),
    destroy() {
      disposeWithin(el);
      el.remove();
    }
  };
}

export { aiMessageDef, createAiMessage };
