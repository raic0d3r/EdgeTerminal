import { createDisclosure } from './chunk-3UOIMDMO.js';
import { safeUrl, hostOf } from './chunk-ECDUDYO4.js';
import { ensureAiIcons } from './chunk-SLRCMNKU.js';
import './chunk-IS3DE3ZC.js';
import './chunk-GUIYFQ27.js';
import { iconEl } from './chunk-SVGQYBMP.js';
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

// src/components/ai-sources.ts
var aiSourcesDef = defineComponent({
  name: "ai-sources",
  parts: ["root", "trigger", "icon", "label", "chevron", "content", "list", "item", "title", "host"],
  settings: { radius: t.radius.sm }
});
var TEXT = {
  one: msg("ui.ai.sources.one", "Used 1 source"),
  many: msg("ui.ai.sources.many", "Used {count} sources")
};
var injectStyles = defineStyles(
  "vela-ui-ai-sources",
  css`@layer vela.ui{[data-slot=ai-sources]{min-width:0}[data-slot=ai-sources-trigger]:where(:not([hidden])){all:unset;border-radius:${aiSourcesDef.vars.radius};max-width:100%;color:${t.fg.muted};cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;transition:color ${t.dur.fast} ease;align-items:center;gap:6px;font-size:13px;line-height:20px;display:inline-flex}[data-slot=ai-sources-trigger]:where(:not([hidden])):hover{color:${t.fg}}[data-slot=ai-sources-trigger]:where(:not([hidden])):focus-visible{outline:2px solid ${t.focus};outline-offset:2px}[data-slot~=ai-sources-icon],[data-slot~=ai-sources-chevron]{flex:none;width:1em;height:1em;font-size:14px;line-height:0}:is([data-slot~=ai-sources-icon],[data-slot~=ai-sources-chevron])>svg{width:100%;height:100%}[data-slot~=ai-sources-chevron]{transition:transform ${t.dur.med} ease;font-size:12px}[data-slot~=ai-sources-chevron]:is([data-state=open]>*){transform:rotate(180deg)}[data-slot=ai-sources-content]{grid-template-rows:1fr}[data-slot=ai-sources-content]:where(:not([hidden])){display:grid}[data-slot=ai-sources-content][data-state=open]{animation:vela-ai-sources-open ${t.dur.med} ${t.ease}}[data-slot=ai-sources-content][data-state=closed]{animation:vela-ai-sources-close ${t.dur.med} ${t.ease}}[data-slot=ai-sources-list]{min-height:0;margin:0;padding:8px 0 0;list-style:none;overflow:hidden}[data-slot=ai-sources-list]:where(:not([hidden])){flex-direction:column;gap:2px;display:flex}[data-slot=ai-sources-item]{border-radius:${aiSourcesDef.vars.radius};min-width:0;color:${t.fg};transition:background ${t.dur.fast} ease;gap:8px;padding:5px 8px;font-size:13px;line-height:18px;text-decoration:none}[data-slot=ai-sources-item]:where(:not([hidden])){align-items:baseline;display:flex}[data-slot=ai-sources-item][href]{cursor:pointer}[data-slot=ai-sources-item][href]:hover{background:${t.hover}}[data-slot=ai-sources-item]:focus-visible{outline:2px solid ${t.focus};outline-offset:-2px}[data-slot=ai-sources-title]{min-width:0;color:${t.fg.bright};text-overflow:ellipsis;white-space:nowrap;font-weight:500;overflow:hidden}[data-slot=ai-sources-host]{max-width:45%;color:${t.fg.muted};text-overflow:ellipsis;white-space:nowrap;flex:none;font-size:12px;overflow:hidden}@keyframes vela-ai-sources-open{0%{opacity:0;grid-template-rows:0fr}to{opacity:1;grid-template-rows:1fr}}@keyframes vela-ai-sources-close{0%{opacity:1;grid-template-rows:1fr}to{opacity:0;grid-template-rows:0fr}}}`
);
var part = (id, slot) => {
  const el = iconEl(id, document);
  el.dataset.slot = slot;
  return el;
};
var AiSourcesImpl = class {
  constructor(props) {
    this.props = props;
    injectStyles(document);
    ensureAiIcons();
    this.i18n = props.i18n ?? kitTranslator();
    const slot = aiSourcesDef.slot;
    this.label = h("span", { slot: slot("label") });
    this.list = h("ul", { slot: slot("list") });
    const trigger = h("button", { slot: slot("trigger"), attrs: { type: "button" } }, part("ai-globe", slot("icon")), this.label, part("chevron-down", slot("chevron")));
    const content = h("div", { slot: slot("content") }, this.list);
    this.el = h("div", { className: props.className, slot: slot("root") }, trigger, content);
    this.disclosure = createDisclosure({ root: this.el, trigger, content, defaultOpen: props.defaultOpen, onOpenChange: props.onOpenChange });
    this.setSources(props.sources);
    this.release = ownTeardown(this.el, () => this.disclosure.stop());
  }
  get open() {
    return this.disclosure.open;
  }
  setOpen(open) {
    this.disclosure.setOpen(open);
  }
  setSources(sources) {
    const slot = aiSourcesDef.slot;
    const count = sources.length;
    this.label.textContent = this.props.label ?? (count === 1 ? textOf(this.i18n, TEXT.one) : textOf(this.i18n, TEXT.many).replace("{count}", String(count)));
    this.el.hidden = count === 0;
    this.list.replaceChildren(
      ...sources.map((source) => {
        const href = safeUrl(source.url);
        const web = href !== null && /^https?:/i.test(href) ? href : null;
        const title = h("span", { slot: slot("title"), text: source.title || source.url });
        const host = web && source.title ? h("span", { slot: slot("host"), text: hostOf(web) }) : null;
        const row = web ? h("a", { slot: slot("item"), attrs: { href: web, target: "_blank", rel: "noopener noreferrer" }, on: { click: (e) => this.props.onSelect?.(source, e) } }, title, host) : h("span", { slot: slot("item") }, title);
        return h("li", {}, row);
      })
    );
  }
  destroy() {
    this.release();
  }
};
function createAiSources(props) {
  return new AiSourcesImpl(props);
}

export { aiSourcesDef, createAiSources };
