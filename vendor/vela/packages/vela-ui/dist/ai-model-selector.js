import { matchScore } from './chunk-E7IJIX3T.js';
import { createDialog } from './chunk-AHSRNDBF.js';
import './chunk-UOMXJYFV.js';
import './chunk-J2QJATCD.js';
import './chunk-S7USVSYP.js';
import './chunk-RSVT6IJV.js';
import './chunk-JQDXHHMA.js';
import './chunk-TNHN6RTC.js';
import './chunk-3Q32K4PE.js';
import { lookupRootOf } from './chunk-IS3DE3ZC.js';
import { nextUid, runMachine, normalizeProps, spreadProps } from './chunk-GUIYFQ27.js';
import { createButton } from './chunk-U3WBZ7Y7.js';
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
import * as listbox from '@zag-js/listbox';

var aiModelSelectorDef = defineComponent({
  name: "ai-model-selector",
  parts: ["root", "logo", "content", "search", "input", "list", "group", "heading", "item", "name", "hint", "providers", "check", "empty"],
  settings: { width: "440px", "list-height": "320px", "item-radius": t.radius.sm, "logo-size": "14px" }
});
var TEXT = {
  title: msg("ui.ai.modelSelector.title", "Model selector"),
  search: msg("ui.ai.modelSelector.search", "Search models\u2026"),
  empty: msg("ui.ai.modelSelector.empty", "No models found."),
  choose: msg("ui.ai.modelSelector.choose", "Select a model")
};
var injectStyles = defineStyles(
  "vela-ui-ai-model-selector",
  css`@layer vela.ui{[data-slot=ai-model-selector]{min-width:0}[data-slot=ai-model-selector]:where(:not([hidden])){display:inline-flex}[data-slot=ai-model-selector]>[data-slot=button]{min-width:0;max-width:100%}[data-slot=ai-model-selector-logo]{width:${aiModelSelectorDef.vars["logo-size"]};height:${aiModelSelectorDef.vars["logo-size"]};border-radius:${aiModelSelectorDef.vars["item-radius"]};text-transform:uppercase;flex:none;font-size:9px;font-weight:700;line-height:1}[data-slot=ai-model-selector-logo]:where(:not([hidden])){justify-content:center;align-items:center;display:inline-flex}[data-slot=ai-model-selector-logo][data-mark]{-webkit-mask:var(--_src) center / contain no-repeat;mask:var(--_src) center / contain no-repeat;-webkit-mask:var(--_src) center / contain no-repeat;background:currentColor;border-radius:0}[data-slot=ai-model-selector-logo][data-initial]{background:${t.hover.strong};color:${t.fg}}[data-slot=ai-model-selector-logo]>img,[data-slot=ai-model-selector-logo]>svg{object-fit:contain;width:100%;height:100%}[data-slot=ai-model-selector-content]{width:min(${aiModelSelectorDef.vars.width}, 88vw);min-height:0;color:${t.fg}}[data-slot=ai-model-selector-content]:where(:not([hidden])){flex-direction:column;display:flex}[data-slot=ai-model-selector-search]{border-bottom:1px solid ${t.border};height:44px;color:${t.fg.muted};flex:none;gap:8px;padding:0 12px}[data-slot=ai-model-selector-search]:where(:not([hidden])){align-items:center;display:flex}[data-slot=ai-model-selector-search]>[data-icon]{flex:none;font-size:15px;line-height:0}[data-slot=ai-model-selector-input]{min-width:0;height:100%;color:${t.fg.bright};font:inherit;background:0 0;border:0;outline:2px solid #0000;flex:auto;padding:0;font-size:14px}[data-slot=ai-model-selector-input]::placeholder{color:currentColor;opacity:.4}[data-slot=ai-model-selector-list]{max-height:min(${aiModelSelectorDef.vars["list-height"]}, 60vh);outline:2px solid #0000;padding:4px;scroll-padding-block:4px;overflow:hidden auto}[data-slot=ai-model-selector-group]+[data-slot=ai-model-selector-group]{border-top:1px solid ${t.border.faint};margin-top:4px;padding-top:4px}[data-slot=ai-model-selector-heading]{color:${t.fg.muted};-webkit-user-select:none;user-select:none;padding:6px 8px 4px;font-size:11.5px;font-weight:500}[data-slot=ai-model-selector-item]{border-radius:${aiModelSelectorDef.vars["item-radius"]};min-height:32px;color:${t.fg};cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;gap:8px;padding:4px 8px;font-size:13px}[data-slot=ai-model-selector-item]:where(:not([hidden])){align-items:center;display:flex}[data-slot=ai-model-selector-item][data-highlighted]{background:${t.hover};color:${t.fg.bright}}[data-slot=ai-model-selector-item][data-disabled]{cursor:default;opacity:.5}[data-slot=ai-model-selector-name]{text-align:start;text-overflow:ellipsis;white-space:nowrap;flex:auto;min-width:0;overflow:hidden}[data-slot=ai-model-selector-hint]{color:${t.fg.muted};font-variant-numeric:tabular-nums;flex:none;font-size:11.5px}[data-slot=ai-model-selector-providers]{color:${t.fg.muted};flex:none}[data-slot=ai-model-selector-providers]:where(:not([hidden])){align-items:center;display:inline-flex}[data-slot=ai-model-selector-providers]>span{border:1px solid ${t.border};background:${t.surface};border-radius:50%;width:18px;height:18px}[data-slot=ai-model-selector-providers]>span:where(:not([hidden])){justify-content:center;align-items:center;display:inline-flex}[data-slot=ai-model-selector-providers]>span+span{margin-inline-start:-5px}[data-slot=ai-model-selector-providers]>span>[data-slot=ai-model-selector-logo]{width:10px;height:10px;font-size:7px}[data-slot=ai-model-selector-check]{width:16px;height:16px;color:${t.fg.bright};visibility:hidden;flex:none}[data-slot=ai-model-selector-check]:is([data-state=checked]>*){visibility:visible}[data-slot=ai-model-selector-check]>svg{width:100%;height:100%}[data-slot=ai-model-selector-empty]{color:${t.fg.muted};text-align:center;padding:24px 12px;font-size:13px}}`
);
var SAFE_LOGO = /^(?:https?:\/\/|\/|\.{1,2}\/|data:image\/(?:svg\+xml|png|webp|gif)[;,])[^\u0000-\u001f"\\]*$/i;
var AiModelSelectorImpl = class {
  constructor(props) {
    this.props = props;
    this.listId = nextUid("vela-ai-models");
    this.dialog = null;
    this.machine = null;
    this.api = null;
    this.input = null;
    this.list = null;
    /** The models the search leaves, in the order drawn, and the machine's view of them. */
    this.shown = [];
    this.collection = this.collect([]);
    this.rows = /* @__PURE__ */ new Map();
    this.groups = [];
    injectStyles(document);
    this.i18n = props.i18n ?? kitTranslator();
    this.models = props.models;
    this.current = props.defaultValue !== void 0 && props.models.some((m) => m.id === props.defaultValue) ? props.defaultValue : "";
    this.disabled = props.disabled ?? false;
    this.button = createButton({ variant: "ghost", size: "sm", text: "", disabled: this.disabled, onClick: () => this.show() });
    this.trigger = this.button.el;
    this.trigger.setAttribute("aria-haspopup", "dialog");
    this.trigger.setAttribute("aria-expanded", "false");
    this.el = h("span", { className: props.className, slot: aiModelSelectorDef.slot("root") }, this.trigger);
    this.paintTrigger();
    this.release = ownTeardown(this.el, () => {
      this.machine?.stop();
      this.dialog?.destroy();
    });
  }
  get value() {
    return this.current;
  }
  get open() {
    return this.dialog?.open ?? false;
  }
  setValue(id) {
    this.current = this.models.some((m) => m.id === id) ? id : "";
    this.paintTrigger();
    this.machine?.flush();
  }
  setModels(models) {
    this.models = models;
    if (!models.some((m) => m.id === this.current)) this.current = "";
    this.paintTrigger();
    if (this.dialog) this.filter(this.input?.value ?? "");
  }
  setDisabled(disabled) {
    this.disabled = disabled;
    this.button.setDisabled(disabled);
    if (disabled) this.hide();
  }
  show() {
    if (this.disabled) return;
    this.build();
    this.input.value = "";
    this.filter("");
    this.dialog.show();
  }
  hide() {
    this.dialog?.hide();
  }
  destroy() {
    this.release();
  }
  collect(models) {
    return listbox.collection({ items: models, itemToValue: (m) => m.id, itemToString: (m) => m.name, isItemDisabled: (m) => m.disabled === true });
  }
  logo(key) {
    const el = h("span", { slot: aiModelSelectorDef.slot("logo"), attrs: { "aria-hidden": "true" } });
    const initial = () => {
      el.removeAttribute("data-mark");
      el.style.removeProperty("--_src");
      el.setAttribute("data-initial", "");
      el.textContent = (key ?? "").trim().charAt(0) || "\xB7";
    };
    const source = key ? this.props.logo?.(key) : null;
    if (source instanceof Node) el.appendChild(source);
    else if (typeof source === "string" && SAFE_LOGO.test(source)) {
      el.setAttribute("data-mark", "");
      el.style.setProperty("--_src", `url("${source}")`);
      if (typeof Image === "function") {
        const probe = new Image();
        probe.onerror = initial;
        probe.src = source;
      }
    } else initial();
    return el;
  }
  paintTrigger() {
    const model = this.models.find((m) => m.id === this.current);
    this.trigger.replaceChildren();
    if (model) this.trigger.append(this.logo(model.provider), h("span", { slot: aiModelSelectorDef.slot("name"), text: model.name }));
    else this.trigger.append(this.props.placeholder ?? textOf(this.i18n, TEXT.choose));
    this.el.toggleAttribute("data-empty", !model);
  }
  /** The dialog and its list, made the first time the palette opens: the button is in the
   *  document by then, so the dialog mounts in its host and takes its theme. */
  build() {
    if (this.dialog) return;
    const slot = aiModelSelectorDef.slot;
    const search = iconEl("search", document);
    search.dataset.icon = "";
    this.input = h("input", {
      slot: slot("input"),
      attrs: { type: "text", placeholder: textOf(this.i18n, TEXT.search), "aria-label": textOf(this.i18n, TEXT.search) },
      on: {
        input: () => this.filter(this.input.value),
        keydown: (e) => {
          if (e.key !== "Enter" || e.isComposing) return;
          e.preventDefault();
          const id2 = this.api?.highlightedValue;
          if (id2) this.pick(id2);
        }
      }
    });
    this.list = h("div", { slot: slot("list") });
    const content = h("div", { slot: slot("content") }, h("div", { slot: slot("search") }, search, this.input), this.list);
    this.dialog = createDialog({
      title: textOf(this.i18n, TEXT.title),
      content,
      host: this.props.host ?? this.trigger.closest(".vela-ui") ?? this.trigger.ownerDocument.body,
      flush: true,
      dimBackdrop: true,
      // Not `closeOnBackdrop`: a modal dialog takes the pointer away from the page, its
      // own backdrop included, so a press beside the panel never reaches the backdrop.
      closeOnInteractOutside: true,
      i18n: this.i18n ?? void 0,
      initialFocusEl: () => this.input,
      onOpenChange: (open) => {
        this.trigger.setAttribute("aria-expanded", String(open));
        this.props.onOpenChange?.(open);
      }
    });
    this.dialog.titleEl.parentElement.style.display = "none";
    const id = this.listId;
    this.machine = runMachine(
      listbox.machine,
      () => ({
        id,
        collection: this.collection,
        selectionMode: "single",
        value: this.current ? [this.current] : [],
        loopFocus: true,
        typeahead: false,
        getRootNode: () => lookupRootOf(content)
      }),
      (service) => {
        const api = this.api = listbox.connect(service, normalizeProps);
        spreadProps(this.input, api.getInputProps(), id);
        spreadProps(this.list, api.getContentProps(), id);
        for (const group of this.groups) {
          spreadProps(group.el, api.getItemGroupProps({ id: group.id }), id);
          if (group.label) spreadProps(group.label, api.getItemGroupLabelProps({ htmlFor: group.id }), id);
        }
        for (const item of this.shown) {
          const row = this.rows.get(item.id);
          if (row) spreadProps(row, api.getItemProps({ item, highlightOnHover: true }), id);
        }
      }
    );
  }
  pick(id) {
    const model = this.models.find((m) => m.id === id);
    if (!model || model.disabled) return;
    const changed = id !== this.current;
    this.current = id;
    this.paintTrigger();
    this.hide();
    if (changed) this.props.onValueChange?.(id, model);
  }
  /** Draw the models the search leaves, grouped, best match first within a group. */
  filter(query) {
    const slot = aiModelSelectorDef.slot;
    const scored = this.models.map((model, order) => ({ model, order, score: matchScore(`${model.name} ${model.group ?? ""} ${model.id} ${model.keywords ?? ""}`, query, model.name) })).filter((m) => m.score > 0);
    const byGroup = /* @__PURE__ */ new Map();
    for (const entry of scored) {
      const key = entry.model.group ?? "";
      if (!byGroup.has(key)) byGroup.set(key, []);
      byGroup.get(key).push(entry);
    }
    const best = (entries) => Math.max(...entries.map((e) => e.score));
    const groups = [...byGroup.entries()].sort(([a, x], [b, y]) => best(y) - best(x) || (a === "" ? -1 : b === "" ? 1 : 0));
    this.shown = [];
    this.rows = /* @__PURE__ */ new Map();
    this.groups = [];
    const nodes = [];
    groups.forEach(([name, entries], index) => {
      entries.sort((a, b) => b.score - a.score || a.order - b.order);
      const label = name ? h("div", { slot: slot("heading"), text: name }) : null;
      const rows = entries.map(({ model }) => {
        const check = iconEl("check", document);
        check.dataset.slot = slot("check");
        const providers = model.providers?.length ? h("span", { slot: slot("providers") }, model.providers.map((key) => h("span", {}, this.logo(key)))) : null;
        const row = h(
          "div",
          { slot: slot("item"), on: { click: () => this.pick(model.id) } },
          this.logo(model.provider),
          h("span", { slot: slot("name"), text: model.name }),
          model.hint ? h("span", { slot: slot("hint"), text: model.hint }) : null,
          providers,
          check
        );
        this.shown.push(model);
        this.rows.set(model.id, row);
        return row;
      });
      const el = h("div", { slot: slot("group") }, label, rows);
      this.groups.push({ id: `${this.listId}-group-${index}`, el, label });
      nodes.push(el);
    });
    if (!nodes.length) nodes.push(h("div", { slot: slot("empty"), text: textOf(this.i18n, TEXT.empty), attrs: { role: "presentation" } }));
    this.list.replaceChildren(...nodes);
    this.list.scrollTop = 0;
    this.collection = this.collect(this.shown);
    this.machine?.flush();
    const first = this.shown.find((m) => !m.disabled);
    const target = !query.trim() && this.shown.some((m) => m.id === this.current) ? this.current : first?.id;
    if (target) this.api?.highlightValue(target);
    else this.api?.clearHighlightedValue();
  }
};
function createAiModelSelector(props) {
  return new AiModelSelectorImpl(props);
}

export { aiModelSelectorDef, createAiModelSelector };
