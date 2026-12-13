import { parseMarkdown } from './chunk-GYNHY6DV.js';
import { safeUrl } from './chunk-ECDUDYO4.js';
import { createAiCodeBlock } from './chunk-6RIW7BYI.js';
import { iconMarkup } from './chunk-SVGQYBMP.js';
import { variants } from './chunk-LZWZV2ZS.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { disposeWithin } from './chunk-A72NWYNP.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';

// src/components/ai-response.ts
var aiResponseDef = defineComponent({
  name: "ai-response",
  parts: ["root", "heading", "paragraph", "list", "item", "check", "quote", "rule", "table-wrap", "table", "cell", "link", "code", "image"],
  settings: {
    gap: "12px",
    "font-size": "14px",
    "line-height": "1.6",
    "code-radius": t.radius.sm,
    "table-radius": t.radius.md,
    "font-mono": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
  }
});
var aiResponseVariants = variants({ tone: ["default", "muted"], size: ["md", "sm"] });
var TEXT = {
  done: msg("ui.ai.response.taskDone", "Done"),
  todo: msg("ui.ai.response.taskTodo", "To do")
};
var injectStyles = defineStyles(
  "vela-ui-ai-response",
  css`@layer vela.ui{[data-slot=ai-response]{min-width:0;color:${t.fg};font-size:${aiResponseDef.vars["font-size"]};line-height:${aiResponseDef.vars["line-height"]};overflow-wrap:anywhere;-webkit-user-select:text;user-select:text}[data-slot=ai-response]:where(:not([hidden])){gap:${aiResponseDef.vars.gap};flex-direction:column;display:flex}[data-slot=ai-response][data-tone=muted]{color:${t.fg.muted}}[data-slot=ai-response][data-size=sm]{gap:8px;font-size:13px;line-height:1.55}[data-slot=ai-response-paragraph]{margin:0}[data-slot=ai-response-paragraph]:is([data-slot=ai-response-item]>*){margin-top:6px}[data-slot=ai-response-heading]{color:${t.fg.bright};margin:4px 0 0;font-size:1em;font-weight:600;line-height:1.3}[data-slot=ai-response-heading][data-level="1"]{font-size:1.4em}[data-slot=ai-response-heading][data-level="2"]{font-size:1.22em}[data-slot=ai-response-heading][data-level="3"]{font-size:1.08em}[data-slot=ai-response-heading]:first-child{margin-top:0}[data-slot=ai-response-heading]:is([data-tone=muted]>*){color:${t.fg}}[data-slot=ai-response-list]{margin:0;padding-inline-start:1.5em}[data-slot=ai-response-list][data-task]{padding-inline-start:.25em;list-style:none}[data-slot=ai-response-list]:is([data-slot=ai-response-item]>*){margin-top:6px}[data-slot=ai-response-item]{padding-inline-start:2px}[data-slot=ai-response-item]::marker{color:${t.fg.muted}}[data-slot=ai-response-item]+[data-slot=ai-response-item]{margin-top:4px}[data-slot=ai-response-item]>[data-slot=ai-code-block]{margin-top:6px}[data-slot=ai-response-item][data-checked]{padding-inline-start:0}[data-slot=ai-response-check]{border:1px solid ${t.border.strong};border-radius:${aiResponseDef.vars["code-radius"]};width:14px;height:14px;color:${t.selected.fg};vertical-align:-2px;margin-inline-end:8px}[data-slot=ai-response-check]:where(:not([hidden])){justify-content:center;align-items:center;display:inline-flex}[data-slot=ai-response-check][data-checked=true]{border-color:${t.selected.bg};background:${t.selected.bg}}[data-slot=ai-response-check]>svg{width:10px;height:10px}[data-slot=ai-response-quote]{border-inline-start:2px solid ${t.border.strong};color:${t.fg.muted};margin:0;padding-inline-start:12px}[data-slot=ai-response-quote]:where(:not([hidden])){flex-direction:column;gap:8px;display:flex}[data-slot=ai-response-quote]:is([data-slot=ai-response-item]>*){margin-top:6px}[data-slot=ai-response-rule]{border:0;border-top:1px solid ${t.border};width:100%;margin:4px 0}[data-slot=ai-response-code]{border-radius:${aiResponseDef.vars["code-radius"]};background:${t.hover};color:${t.fg.bright};font-family:${aiResponseDef.vars["font-mono"]};padding:1px 5px;font-size:.9em}[data-slot=ai-response-link]{color:${t.accent.bright};text-decoration:underline;-webkit-text-decoration-color:color-mix(in srgb, currentColor 45%, transparent);text-decoration-color:color-mix(in srgb, currentColor 45%, transparent);text-underline-offset:2px;cursor:pointer}[data-slot=ai-response-link]:hover{text-decoration-color:currentColor}[data-slot=ai-response-link]:focus-visible{outline:2px solid ${t.focus};outline-offset:2px;border-radius:${aiResponseDef.vars["code-radius"]}}[data-slot=ai-response-table-wrap]{border:1px solid ${t.border};border-radius:${aiResponseDef.vars["table-radius"]};max-width:100%;overflow-x:auto}[data-slot=ai-response-table-wrap]:is([data-slot=ai-response-item]>*){margin-top:6px}[data-slot=ai-response-table]{border-collapse:collapse;font-variant-numeric:tabular-nums;width:100%;font-size:.93em}[data-slot=ai-response-cell]{border-bottom:1px solid ${t.border.faint};text-align:start;vertical-align:top;padding:6px 10px}[data-slot=ai-response-cell][data-head]{border-bottom-color:${t.border};background:${t.surface.sunken};color:${t.fg.bright};white-space:nowrap;font-weight:600}[data-slot=ai-response-cell][data-align=center]{text-align:center}[data-slot=ai-response-cell][data-align=end]{text-align:end}[data-slot=ai-response-cell][data-last]{border-bottom:0}[data-slot=ai-response-image]{border-radius:${aiResponseDef.vars["table-radius"]};max-width:100%;height:auto}}`
);
var SAFE_IMAGE = /^(?:https?:\/\/|data:image\/(?:png|jpeg|gif|webp|avif);base64,)/i;
var AiResponseImpl = class {
  constructor(props) {
    this.props = props;
    this.rendered = [];
    this.frame = null;
    this.onClick = (e) => {
      const link = e.target instanceof Element ? e.target.closest(`[data-slot='${aiResponseDef.slot("link")}']`) : null;
      if (link && this.el.contains(link)) this.props.onLinkClick?.(link.href, e);
    };
    injectStyles(document);
    this.i18n = props.i18n ?? kitTranslator();
    this.source = props.text ?? "";
    this.streaming = props.streaming ?? false;
    this.el = h("div", { className: props.className, slot: aiResponseDef.slot("root"), attrs: aiResponseVariants(props), data: { streaming: this.streaming } });
    if (props.onLinkClick) this.el.addEventListener("click", this.onClick);
    this.render();
  }
  get text() {
    return this.source;
  }
  setText(text) {
    this.source = text;
    this.flush();
  }
  append(delta) {
    if (!delta) return;
    this.source += delta;
    if (this.frame !== null) return;
    if (typeof requestAnimationFrame !== "function") this.render();
    else
      this.frame = requestAnimationFrame(() => {
        this.frame = null;
        this.render();
      });
  }
  setStreaming(streaming) {
    if (streaming === this.streaming) return;
    this.streaming = streaming;
    this.el.toggleAttribute("data-streaming", streaming);
    this.flush();
  }
  flush() {
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
    this.render();
  }
  destroy() {
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
    this.el.removeEventListener("click", this.onClick);
    disposeWithin(this.el);
  }
  render() {
    const lenient = this.streaming;
    const blocks = parseMarkdown(this.source, { streaming: lenient });
    const next = [];
    blocks.forEach((block, i) => {
      const prev = this.rendered[i];
      if (prev && prev.raw === block.raw && (prev.lenient === lenient || block.type === "code")) {
        next.push(prev);
        return;
      }
      if (prev?.code && block.type === "code") {
        prev.code.setCode(block.text, block.language);
        prev.raw = block.raw;
        next.push(prev);
        return;
      }
      const made = this.build(block, lenient);
      if (prev) {
        disposeWithin(prev.el);
        prev.el.replaceWith(made.el);
      } else this.el.appendChild(made.el);
      next.push(made);
    });
    for (const stale of this.rendered.slice(blocks.length)) {
      disposeWithin(stale.el);
      stale.el.remove();
    }
    this.rendered = next;
  }
  build(block, lenient) {
    if (block.type === "code") {
      const code = this.codeBlock(block.text, block.language);
      return { raw: block.raw, lenient, el: code.el, code };
    }
    return { raw: block.raw, lenient, el: this.block(block), code: null };
  }
  codeBlock(code, language) {
    return createAiCodeBlock({ code, language, highlight: this.props.highlight, i18n: this.i18n });
  }
  block(block) {
    const slot = aiResponseDef.slot;
    switch (block.type) {
      case "paragraph":
        return h("p", { slot: slot("paragraph") }, this.inline(block.children));
      case "heading":
        return h(`h${Math.min(6, block.level)}`, { slot: slot("heading"), data: { level: block.level } }, this.inline(block.children));
      case "code":
        return this.codeBlock(block.text, block.language).el;
      case "quote":
        return h("blockquote", { slot: slot("quote") }, block.children.map((b) => this.block(b)));
      case "rule":
        return h("hr", { slot: slot("rule") });
      case "list": {
        const tasks = block.items.some((item) => item.checked !== null);
        const items = block.items.map((item) => {
          const li = h("li", { slot: slot("item"), data: { checked: item.checked === null ? null : String(item.checked) } });
          if (item.checked !== null) {
            const box = h("span", { slot: slot("check"), data: { checked: String(item.checked) }, attrs: { role: "img", "aria-label": textOf(this.i18n, item.checked ? TEXT.done : TEXT.todo) } });
            if (item.checked) box.innerHTML = iconMarkup("check") ?? "";
            li.appendChild(box);
          }
          item.children.forEach((child, i) => {
            if (i === 0 && child.type === "paragraph") for (const node of this.inline(child.children)) li.appendChild(node);
            else li.appendChild(this.block(child));
          });
          return li;
        });
        return h(block.ordered ? "ol" : "ul", { slot: slot("list"), data: { task: tasks }, attrs: { start: block.ordered && block.start !== 1 ? block.start : null } }, items);
      }
      case "table": {
        const cell = (tag, content, column, last) => h(tag, { slot: slot("cell"), data: { head: tag === "th", align: block.align[column] ?? null, last }, attrs: { scope: tag === "th" ? "col" : null } }, this.inline(content));
        const head = h("thead", {}, h("tr", {}, block.head.map((c, i) => cell("th", c, i, false))));
        const body = h(
          "tbody",
          {},
          block.rows.map((row, r) => h("tr", {}, row.map((c, i) => cell("td", c, i, r === block.rows.length - 1))))
        );
        return h("div", { slot: slot("table-wrap") }, h("table", { slot: slot("table") }, head, body));
      }
    }
  }
  inline(nodes) {
    const slot = aiResponseDef.slot;
    return nodes.flatMap((node) => {
      switch (node.type) {
        case "text":
          return [document.createTextNode(node.text)];
        case "break":
          return [h("br")];
        case "code":
          return [h("code", { slot: slot("code"), text: node.text })];
        case "strong":
          return [h("strong", {}, this.inline(node.children))];
        case "em":
          return [h("em", {}, this.inline(node.children))];
        case "del":
          return [h("del", {}, this.inline(node.children))];
        case "link": {
          const href = safeUrl(node.href);
          return href ? [this.link(href, this.inline(node.children))] : this.inline(node.children);
        }
        case "image": {
          if (this.props.images && SAFE_IMAGE.test(node.src)) return [h("img", { slot: slot("image"), attrs: { src: node.src, alt: node.alt, loading: "lazy", referrerpolicy: "no-referrer" } })];
          const href = safeUrl(node.src);
          const label = document.createTextNode(node.alt || node.src);
          return href && /^https?:/i.test(href) ? [this.link(href, [label])] : [label];
        }
      }
    });
  }
  link(href, children) {
    return h("a", { slot: aiResponseDef.slot("link"), attrs: { href, target: "_blank", rel: "noopener noreferrer" } }, children);
  }
};
function createAiResponse(props = {}) {
  return new AiResponseImpl(props);
}

export { aiResponseDef, aiResponseVariants, createAiResponse };
