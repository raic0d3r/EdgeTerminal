import { injectLayerOrder, injectStyles } from './chunk-2GQIZM5Z.js';
import { pageState } from './chunk-X66RJAIS.js';

// src/lib/scope.ts
var KIT_SCOPE = ":where(.vela-ui, .vela-ui *, .vela-ui-layer, .vela-ui-layer *, [data-vela-theme], [data-vela-theme] *)";
var GROUPING = /^@(?:layer|media|supports|container|scope|starting-style)\b/i;
var LEGACY_PSEUDO_ELEMENT = /^:(?:before|after|first-line|first-letter)(?![\w-])/i;
var SPACE = /\s/;
function skipOpaque(text, i) {
  const c = text[i];
  if (c === "\\") return i + 2;
  if (c === '"' || c === "'") {
    let j = i + 1;
    while (j < text.length && text[j] !== c) j += text[j] === "\\" ? 2 : 1;
    return j + 1;
  }
  if (c === "/" && text[i + 1] === "*") {
    const end = text.indexOf("*/", i + 2);
    return end < 0 ? text.length : end + 2;
  }
  return i;
}
function withoutComments(text) {
  let out = "";
  for (let i = 0; i < text.length; ) {
    const next = skipOpaque(text, i);
    if (next === i) out += text[i++];
    else {
      if (text[i] !== "/") out += text.slice(i, next);
      i = next;
    }
  }
  return out;
}
function selectorsOf(list) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < list.length; ) {
    const next = skipOpaque(list, i);
    if (next !== i) {
      i = next;
      continue;
    }
    const c = list[i];
    if (c === "(" || c === "[") depth += 1;
    else if (c === ")" || c === "]") depth -= 1;
    else if (c === "," && depth === 0) {
      out.push(list.slice(start, i).trim());
      start = i + 1;
    }
    i += 1;
  }
  out.push(list.slice(start).trim());
  return out;
}
function scopeSelector(selector) {
  if (!selector || /^[>+~]/.test(selector)) return selector;
  let depth = 0;
  let i = 0;
  while (i < selector.length) {
    const next = skipOpaque(selector, i);
    if (next !== i) {
      i = next;
      continue;
    }
    const c = selector[i];
    if (c === "(" || c === "[") depth += 1;
    else if (c === ")" || c === "]") depth -= 1;
    else if (depth === 0 && (SPACE.test(c) || c === ">" || c === "+" || c === "~")) break;
    else if (depth === 0 && c === ":" && (selector[i + 1] === ":" || LEGACY_PSEUDO_ELEMENT.test(selector.slice(i)))) break;
    i += 1;
  }
  return selector.slice(0, i) + KIT_SCOPE + selector.slice(i);
}
function scopeToKit(text) {
  let out = "";
  let copied = 0;
  let start = 0;
  let scoping = true;
  const outer = [];
  for (let i = 0; i < text.length; ) {
    const next = skipOpaque(text, i);
    if (next !== i) {
      i = next;
      continue;
    }
    const c = text[i];
    if (c === ";") {
      start = i + 1;
    } else if (c === "{") {
      const prelude = text.slice(start, i);
      const head = withoutComments(prelude).trim();
      outer.push(scoping);
      if (head.startsWith("@")) {
        scoping && (scoping = GROUPING.test(head));
      } else {
        if (scoping && head) {
          const lead = /^\s*/.exec(prelude)[0];
          const trail = /\s*$/.exec(prelude)[0];
          out += text.slice(copied, start) + lead + selectorsOf(head).map(scopeSelector).join(", ") + trail;
          copied = i;
        }
        scoping = false;
      }
      start = i + 1;
    } else if (c === "}") {
      scoping = outer.pop() ?? true;
      start = i + 1;
    }
    i += 1;
  }
  return out + text.slice(copied);
}

// src/lib/css.ts
var written = pageState("written-css@1", () => /* @__PURE__ */ new Set());
function css(strings, ...values) {
  let out = strings[0] ?? "";
  for (let i = 0; i < values.length; i += 1) out += String(values[i]) + (strings[i + 1] ?? "");
  written.add(out);
  return out;
}
function isWrittenCss(text) {
  return written.has(text);
}
function acceptCss(text) {
  written.add(text);
}
function defineStyles(id, text) {
  const injected = /* @__PURE__ */ new WeakMap();
  let scoped;
  return (root = document) => {
    if (injected.get(root)?.isConnected) return;
    injectLayerOrder(root);
    injectStyles(id, scoped ?? (scoped = scopeToKit(text)), root);
    const sheet = root.getElementById?.(id) ?? (root instanceof Document ? null : root.querySelector(`#${CSS.escape(id)}`));
    if (sheet) injected.set(root, sheet);
  };
}

export { acceptCss, css, defineStyles, isWrittenCss };
