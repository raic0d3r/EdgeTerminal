import { createAiAttachments } from './chunk-DYT2TTSP.js';
import './chunk-6ENVLVBF.js';
import './chunk-ECDUDYO4.js';
import { ensureAiIcons } from './chunk-SLRCMNKU.js';
import './chunk-3Q32K4PE.js';
import { lookupRootOf } from './chunk-IS3DE3ZC.js';
import { nextUid, runMachine, normalizeProps, spreadProps } from './chunk-GUIYFQ27.js';
import { createButton } from './chunk-U3WBZ7Y7.js';
import './chunk-FYVQO5TN.js';
import { iconMarkup } from './chunk-SVGQYBMP.js';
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
import * as fileUpload from '@zag-js/file-upload';

var aiPromptInputDef = defineComponent({
  name: "ai-prompt-input",
  parts: ["root", "attachments", "textarea", "footer", "tools", "input"],
  settings: {
    radius: t.radius.lg,
    "focus-ring": `0 0 0 3px ${t.focus.soft}`,
    background: t.surface.elev,
    "min-height": "44px",
    "max-height": "200px",
    "submit-radius": "999px"
  }
});
var TEXT = {
  placeholder: msg("ui.ai.promptInput.placeholder", "Ask anything\u2026"),
  attach: msg("ui.ai.promptInput.attach", "Attach files"),
  send: msg("ui.ai.promptInput.send", "Send"),
  stop: msg("ui.ai.promptInput.stop", "Stop"),
  retry: msg("ui.ai.promptInput.retry", "Send again"),
  working: msg("ui.ai.promptInput.working", "Sending")
};
var SUBMIT = {
  ready: { icon: "arrow-up", label: "send" },
  submitted: { icon: "loader", label: "working" },
  streaming: { icon: "ai-stop", label: "stop" },
  error: { icon: "reset", label: "retry" }
};
var injectStyles = defineStyles(
  "vela-ui-ai-prompt-input",
  css`@layer vela.ui{[data-slot=ai-prompt-input]{border:1px solid ${t.border.strong};border-radius:${aiPromptInputDef.vars.radius};background:${aiPromptInputDef.vars.background};width:100%;min-width:0;color:${t.fg.bright};transition:border-color ${t.dur.fast} ease, box-shadow ${t.dur.fast} ease;margin:0;position:relative}[data-slot=ai-prompt-input]:where(:not([hidden])){flex-direction:column;display:flex}[data-slot=ai-prompt-input]:hover{border-color:${t.fg.muted}}[data-slot=ai-prompt-input]:focus-within,[data-slot=ai-prompt-input][data-dragging]{border-color:${t.focus};box-shadow:${aiPromptInputDef.vars["focus-ring"]}}[data-slot=ai-prompt-input][data-dragging]{background:color-mix(in srgb, ${t.focus} 6%, ${aiPromptInputDef.vars.background})}[data-slot=ai-prompt-input][data-disabled]{opacity:.6}[data-slot=ai-prompt-input-attachments]{padding:10px 10px 0}[data-slot=ai-prompt-input-textarea]{width:100%;min-height:${aiPromptInputDef.vars["min-height"]};max-height:${aiPromptInputDef.vars["max-height"]};color:inherit;font:inherit;resize:none;background:0 0;border:0;outline:2px solid #0000;padding:12px 14px 4px;font-size:14px;line-height:20px}[data-slot=ai-prompt-input-textarea]:where(:not([hidden])){display:block}[data-slot=ai-prompt-input-textarea]::placeholder{color:currentColor;opacity:.4}[data-slot=ai-prompt-input-footer]{gap:8px;padding:6px 8px 8px}[data-slot=ai-prompt-input-footer]:where(:not([hidden])){align-items:center;display:flex}[data-slot=ai-prompt-input-tools]{flex:auto;gap:4px;min-width:0}[data-slot=ai-prompt-input-tools]:where(:not([hidden])){align-items:center;display:flex}[data-slot=ai-prompt-input-footer]>[data-slot=button]{border-radius:${aiPromptInputDef.vars["submit-radius"]};flex:none}[data-slot=ai-prompt-input-footer]>[data-slot=button][data-status=submitted]>[data-icon]{animation:vela-ai-prompt-input-spin calc(${t.dur.med} * 5) linear infinite}[data-slot=ai-prompt-input-tools]>[data-attach]{border-radius:${aiPromptInputDef.vars["submit-radius"]};flex:none}@keyframes vela-ai-prompt-input-spin{to{transform:rotate(360deg)}}}`
);
var AiPromptInputImpl = class {
  constructor(props) {
    this.props = props;
    this.attachButton = null;
    this.attachments = null;
    this.upload = null;
    this.uploadApi = null;
    this.attached = [];
    this.composing = false;
    injectStyles(document);
    ensureAiIcons();
    this.i18n = props.i18n ?? kitTranslator();
    this.current = props.status ?? "ready";
    this.disabled = props.disabled ?? false;
    const slot = aiPromptInputDef.slot;
    const text = (key) => textOf(this.i18n, TEXT[key]);
    this.textarea = h("textarea", {
      slot: slot("textarea"),
      attrs: { rows: "1", name: props.name ?? null, placeholder: props.placeholder ?? text("placeholder"), "aria-label": props.placeholder ?? text("placeholder") },
      on: {
        input: () => {
          this.grow();
          this.paint();
          props.onValueChange?.(this.textarea.value);
        },
        keydown: (e) => this.onKeyDown(e),
        compositionstart: () => {
          this.composing = true;
        },
        compositionend: () => {
          this.composing = false;
        },
        paste: (e) => {
          if (this.uploadApi?.setClipboardFiles(e.clipboardData)) e.preventDefault();
        }
      }
    });
    this.textarea.value = props.defaultValue ?? "";
    this.submitButton = createButton({ variant: "default", size: "icon-sm", icon: SUBMIT[this.current].icon, label: text("send") });
    this.submitButton.el.type = "submit";
    this.tools = h("div", { slot: slot("tools") });
    this.attachmentsEl = h("div", { slot: slot("attachments") });
    this.attachmentsEl.hidden = true;
    this.el = h(
      "form",
      { className: props.className, slot: slot("root"), attrs: { novalidate: true }, on: { submit: (e) => this.onFormSubmit(e) } },
      this.attachmentsEl,
      this.textarea,
      h("div", { slot: slot("footer") }, this.tools, this.submitButton.el)
    );
    if (props.files !== false) {
      const options = props.files ?? {};
      this.attachButton = createButton({ variant: "ghost", size: "icon-sm", icon: "ai-attach", label: text("attach") });
      this.attachButton.el.dataset.attach = "";
      this.tools.appendChild(this.attachButton.el);
      const input = h("input", { slot: slot("input") });
      this.el.appendChild(input);
      this.attachments = createAiAttachments({ variant: "inline", items: [], i18n: this.i18n, onRemove: (a) => this.removeFile(a) });
      this.attachmentsEl.appendChild(this.attachments.el);
      const id = nextUid("vela-ai-prompt");
      const attach = this.attachButton.el;
      this.upload = runMachine(
        fileUpload.machine,
        () => ({
          id,
          accept: options.accept,
          maxFiles: options.maxFiles ?? 10,
          maxFileSize: options.maxFileSize ?? Number.POSITIVE_INFINITY,
          disabled: this.disabled,
          // The page keeps its own handling of a drop outside the box.
          preventDocumentDrop: false,
          getRootNode: () => lookupRootOf(this.el),
          onFileChange: (details) => this.syncFiles(details.acceptedFiles),
          onFileReject: (details) => {
            if (details.files.length) props.onFileReject?.(details.files.map((r) => ({ file: r.file, errors: r.errors.map(String) })));
          }
        }),
        (service) => {
          const api = fileUpload.connect(service, normalizeProps);
          this.uploadApi = api;
          const { role: _role, tabIndex: _tabIndex, "aria-label": _label, id: _id, ...dropzone } = api.getDropzoneProps({ disableClick: true });
          spreadProps(this.el, { ...api.getRootProps(), ...dropzone }, id);
          spreadProps(attach, { ...api.getTriggerProps(), "aria-label": text("attach") }, id);
          spreadProps(input, api.getHiddenInputProps(), id);
        }
      );
    }
    append(this.tools, [props.tools]);
    this.el.toggleAttribute("data-disabled", this.disabled);
    this.textarea.disabled = this.disabled;
    this.paint();
    this.release = ownTeardown(this.el, () => {
      this.upload?.stop();
      this.revokeAll();
      this.attachments?.destroy();
      disposeWithin(this.tools);
    });
  }
  get value() {
    return this.textarea.value;
  }
  get status() {
    return this.current;
  }
  get files() {
    return this.attached.map((a) => a.attachment);
  }
  setValue(value) {
    this.textarea.value = value;
    this.grow();
    this.paint();
  }
  setStatus(status) {
    this.current = status;
    this.paint();
  }
  setDisabled(disabled) {
    this.disabled = disabled;
    this.textarea.disabled = disabled;
    this.el.toggleAttribute("data-disabled", disabled);
    this.upload?.flush();
    this.paint();
  }
  addFiles(files) {
    this.uploadApi?.setFiles([...this.attached.map((a) => a.file), ...files]);
  }
  clear() {
    this.textarea.value = "";
    this.uploadApi?.clearFiles();
    this.grow();
    this.paint();
  }
  focus() {
    this.textarea.focus();
  }
  submit() {
    if (this.disabled || this.busy()) return;
    const text = this.textarea.value.trim();
    const files = this.files.slice();
    if (!text && files.length === 0) return;
    const raw = this.textarea.value;
    const kept = this.attached.map((a) => a.file);
    for (const a of this.attached) a.revoke = null;
    this.clear();
    let result;
    try {
      result = this.props.onSubmit?.({ text, files });
    } catch (error) {
      this.restore(raw, kept);
      throw error;
    }
    if (result && typeof result.then === "function") result.then(void 0, () => this.restore(raw, kept));
  }
  destroy() {
    this.release();
  }
  busy() {
    return this.current === "submitted" || this.current === "streaming";
  }
  /** A failed send hands the prompt back, unless the user has started another. */
  restore(text, files) {
    if (this.textarea.value || this.attached.length) return;
    this.setValue(text);
    if (files.length) this.uploadApi?.setFiles(files);
  }
  onKeyDown(e) {
    if (e.key !== "Enter" || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
    if (this.composing || e.isComposing) return;
    e.preventDefault();
    this.submit();
  }
  onFormSubmit(e) {
    e.preventDefault();
    if (this.busy()) this.props.onStop?.();
    else this.submit();
  }
  removeFile(attachment) {
    const entry = this.attached.find((a) => a.attachment.id === attachment.id);
    if (entry) this.uploadApi?.deleteFile(entry.file);
  }
  /** Follow the machine's accepted files: keep what stays, make what is new, drop the rest. */
  syncFiles(files) {
    const next = [];
    for (const file of files) {
      const known = this.attached.find((a) => a.file === file);
      if (known) {
        next.push(known);
        continue;
      }
      const image = file.type.startsWith("image/") && typeof URL.createObjectURL === "function";
      const url = image ? URL.createObjectURL(file) : void 0;
      next.push({
        file,
        attachment: { id: nextUid("vela-ai-file"), kind: "file", filename: file.name, mediaType: file.type || void 0, size: file.size, url, file },
        revoke: url ? () => URL.revokeObjectURL(url) : null
      });
    }
    for (const old of this.attached) if (!next.includes(old)) old.revoke?.();
    this.attached = next;
    this.attachments?.setItems(next.map((a) => a.attachment));
    this.attachmentsEl.hidden = next.length === 0;
    this.paint();
  }
  revokeAll() {
    for (const a of this.attached) a.revoke?.();
  }
  grow() {
    const ta = this.textarea;
    ta.style.height = "auto";
    const max = parseFloat(getComputedStyle(ta).maxHeight);
    const full = ta.scrollHeight;
    ta.style.height = full ? `${full}px` : "";
    ta.style.overflowY = Number.isFinite(max) && full > max ? "auto" : "hidden";
  }
  paint() {
    const { icon, label } = SUBMIT[this.current];
    const button = this.submitButton.el;
    const name = textOf(this.i18n, TEXT[label]);
    const slot = button.querySelector("[data-icon]");
    if (slot && slot.dataset.shown !== icon) {
      slot.innerHTML = iconMarkup(icon) ?? "";
      slot.dataset.shown = icon;
    }
    button.setAttribute("aria-label", name);
    button.setAttribute("data-status", this.current);
    this.el.setAttribute("data-status", this.current);
    const empty = this.textarea.value.trim() === "" && this.attached.length === 0;
    button.disabled = this.disabled || (this.current === "submitted" ? !this.props.onStop : this.current === "streaming" ? false : empty);
  }
};
function createAiPromptInput(props = {}) {
  return new AiPromptInputImpl(props);
}

export { aiPromptInputDef, createAiPromptInput };
