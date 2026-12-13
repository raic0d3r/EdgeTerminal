import { createDisclosure } from './chunk-3UOIMDMO.js';
import { createAiCodeBlock } from './chunk-6RIW7BYI.js';
import './chunk-6NI34P2D.js';
import { ensureAiIcons } from './chunk-SLRCMNKU.js';
import './chunk-IS3DE3ZC.js';
import './chunk-GUIYFQ27.js';
import './chunk-U3WBZ7Y7.js';
import './chunk-FYVQO5TN.js';
import { iconMarkup, iconEl } from './chunk-SVGQYBMP.js';
import './chunk-LZWZV2ZS.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { ownTeardown, disposeWithin } from './chunk-A72NWYNP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/ai-tool.ts
var aiToolDef = defineComponent({
  name: "ai-tool",
  parts: ["root", "trigger", "icon", "name", "status", "chevron", "content", "body", "section", "label", "error"],
  settings: { radius: t.radius.md, "status-radius": "5px" }
});
var STATE_TEXT = {
  pending: msg("ui.ai.tool.pending", "Pending"),
  running: msg("ui.ai.tool.running", "Running"),
  completed: msg("ui.ai.tool.completed", "Completed"),
  error: msg("ui.ai.tool.error", "Error")
};
var STATE_ICON = { pending: "clock", running: "loader", completed: "circle-check", error: "circle-x" };
var TEXT = {
  input: msg("ui.ai.tool.parameters", "Parameters"),
  output: msg("ui.ai.tool.result", "Result"),
  error: msg("ui.ai.tool.errorLabel", "Error")
};
var injectStyles = defineStyles(
  "vela-ui-ai-tool",
  css`@layer vela.ui{[data-slot=ai-tool]{border:1px solid ${t.border};border-radius:${aiToolDef.vars.radius};background:${t.surface.elev};min-width:0;overflow:hidden}[data-slot=ai-tool-trigger]:where(:not([hidden])){all:unset;box-sizing:border-box;width:100%;min-height:38px;color:${t.fg.bright};cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;transition:background ${t.dur.fast} ease;align-items:center;gap:8px;padding:6px 10px;font-size:13px;display:flex}[data-slot=ai-tool-trigger]:where(:not([hidden])):hover{background:${t.hover}}[data-slot=ai-tool-trigger]:where(:not([hidden])):focus-visible{outline:2px solid ${t.focus};outline-offset:-2px}[data-slot~=ai-tool-icon],[data-slot~=ai-tool-chevron]{width:1em;height:1em;color:${t.fg.muted};flex:none;font-size:14px;line-height:0}:is([data-slot~=ai-tool-icon],[data-slot~=ai-tool-chevron])>svg{width:100%;height:100%}[data-slot~=ai-tool-chevron]{transition:transform ${t.dur.med} ease;margin-inline-start:auto}[data-slot~=ai-tool-chevron]:is([data-state=open]>*){transform:rotate(180deg)}[data-slot=ai-tool-name]{text-overflow:ellipsis;white-space:nowrap;min-width:0;font-weight:500;overflow:hidden}[data-slot=ai-tool-status]{border-radius:${aiToolDef.vars["status-radius"]};background:${t.hover};height:20px;color:${t.fg.muted};white-space:nowrap;flex:none;gap:5px;padding:0 7px;font-size:11.5px;font-weight:500;line-height:1}[data-slot=ai-tool-status]:where(:not([hidden])){align-items:center;display:inline-flex}[data-slot=ai-tool-status]>svg{flex:none;width:12px;height:12px}[data-slot=ai-tool-status][data-status=running]>svg{animation:vela-ai-tool-spin calc(${t.dur.med} * 5) linear infinite}[data-slot=ai-tool-status][data-status=completed]>svg{color:${t.up}}[data-slot=ai-tool-status][data-status=error]{background:color-mix(in srgb, ${t.danger} 14%, transparent);color:${t.danger}}[data-slot=ai-tool-content]{grid-template-rows:1fr}[data-slot=ai-tool-content]:where(:not([hidden])){display:grid}[data-slot=ai-tool-content][data-state=open]{animation:vela-ai-tool-open ${t.dur.med} ${t.ease}}[data-slot=ai-tool-content][data-state=closed]{animation:vela-ai-tool-close ${t.dur.med} ${t.ease}}[data-slot=ai-tool-body]{min-height:0;overflow:hidden}[data-slot=ai-tool-section]{border-top:1px solid ${t.border.faint};padding:10px}[data-slot=ai-tool-section]:where(:not([hidden])){flex-direction:column;gap:6px;display:flex}[data-slot=ai-tool-label]{color:${t.fg.muted};letter-spacing:.08em;text-transform:uppercase;font-size:10px;font-weight:700}[data-slot=ai-tool-error]{border-radius:${aiToolDef.vars.radius};background:color-mix(in srgb, ${t.danger} 10%, transparent);color:${t.danger};overflow-wrap:anywhere;white-space:pre-wrap;-webkit-user-select:text;user-select:text;padding:8px 10px;font-size:12.5px;line-height:1.45}@keyframes vela-ai-tool-spin{to{transform:rotate(360deg)}}@keyframes vela-ai-tool-open{0%{grid-template-rows:0fr}to{grid-template-rows:1fr}}@keyframes vela-ai-tool-close{0%{grid-template-rows:1fr}to{grid-template-rows:0fr}}}`
);
var part = (id, slot) => {
  const el = iconEl(id, document);
  el.dataset.slot = slot;
  return el;
};
function asCode(value) {
  if (typeof value === "string") {
    try {
      return { code: JSON.stringify(JSON.parse(value), null, 2), language: "json" };
    } catch {
      return { code: value, language: "" };
    }
  }
  try {
    return { code: JSON.stringify(value, null, 2) ?? String(value), language: "json" };
  } catch {
    return { code: String(value), language: "" };
  }
}
var AiToolImpl = class {
  constructor(props) {
    injectStyles(document);
    ensureAiIcons();
    this.i18n = props.i18n ?? kitTranslator();
    this.current = props.state ?? "pending";
    const slot = aiToolDef.slot;
    this.nameEl = h("span", { slot: slot("name"), text: props.name });
    this.status = h("span", { slot: slot("status") });
    const section = () => h("div", { slot: slot("section") });
    this.sections = { input: section(), output: section(), error: section() };
    const trigger = h(
      "button",
      { slot: slot("trigger"), attrs: { type: "button" } },
      part(props.icon ?? "ai-tool", slot("icon")),
      this.nameEl,
      this.status,
      part("chevron-down", slot("chevron"))
    );
    const content = h("div", { slot: slot("content") }, h("div", { slot: slot("body") }, this.sections.input, this.sections.output, this.sections.error));
    this.el = h("div", { className: props.className, slot: slot("root") }, trigger, content);
    this.disclosure = createDisclosure({ root: this.el, trigger, content, defaultOpen: props.defaultOpen, onOpenChange: props.onOpenChange });
    this.fill("input", props.input);
    this.fill("output", props.output);
    this.fill("error", props.error);
    this.paint();
    this.release = ownTeardown(this.el, () => {
      this.disclosure.stop();
      disposeWithin(content);
    });
  }
  get open() {
    return this.disclosure.open;
  }
  get state() {
    return this.current;
  }
  setOpen(open) {
    this.disclosure.setOpen(open);
  }
  setState(state) {
    this.current = state;
    this.paint();
  }
  setName(name) {
    this.nameEl.textContent = name;
  }
  setInput(input) {
    this.fill("input", input);
  }
  setOutput(output) {
    this.fill("output", output);
    if (output !== void 0 && output !== null && (this.current === "pending" || this.current === "running")) this.setState("completed");
  }
  setError(error) {
    this.fill("error", error);
    if (error !== null) this.setState("error");
  }
  destroy() {
    this.release();
  }
  fill(kind, value) {
    const el = this.sections[kind];
    disposeWithin(el);
    el.replaceChildren();
    el.hidden = value === void 0 || value === null || value === "";
    if (el.hidden) return;
    el.appendChild(h("div", { slot: aiToolDef.slot("label"), text: textOf(this.i18n, TEXT[kind]) }));
    if (kind === "error") el.appendChild(h("div", { slot: aiToolDef.slot("error"), text: String(value), attrs: { role: "alert" } }));
    else if (value instanceof Node) el.appendChild(value);
    else el.appendChild(createAiCodeBlock({ ...asCode(value), i18n: this.i18n }).el);
  }
  paint() {
    this.el.setAttribute("data-status", this.current);
    this.status.setAttribute("data-status", this.current);
    this.status.innerHTML = iconMarkup(STATE_ICON[this.current]) ?? "";
    this.status.append(textOf(this.i18n, STATE_TEXT[this.current]));
  }
};
function createAiTool(props) {
  return new AiToolImpl(props);
}

export { aiToolDef, createAiTool };
