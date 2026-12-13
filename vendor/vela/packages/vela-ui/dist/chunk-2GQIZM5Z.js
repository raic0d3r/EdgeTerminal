// src/lib/styles.ts
function overlayScrollbarCss(selector, width) {
  const size = width === void 0 ? "var(--vela-scroll-size, 5px)" : `${width}px`;
  return `${selector}::-webkit-scrollbar{width:${size};height:${size};}${selector}::-webkit-scrollbar-thumb{background:var(--vela-scroll);border-radius:${size};}${selector}::-webkit-scrollbar-track,${selector}::-webkit-scrollbar-corner{background:transparent;}${selector}::-webkit-scrollbar-button{display:none;width:0;height:0;}`;
}
var FIELD_FOCUS_CSS = "outline:none;transition:border-color .12s ease,box-shadow .12s ease;";
var FIELD_FOCUS_RING = "border-color:var(--vela-focus);box-shadow:0 0 0 3px var(--vela-focus-soft);";
var LAYER_ORDER = "@layer vela.theme, vela.ui, vela.chrome, vela.pro, vela.custom;";
function injectLayerOrder(root = document) {
  const sheet = injectStyles("vela-layers", LAYER_ORDER, root);
  const parent = sheet?.parentNode;
  if (!sheet || !parent) return;
  const first = Array.from(parent.children).find((el) => el.tagName === "STYLE" && el.id.startsWith("vela"));
  if (first && first !== sheet) parent.insertBefore(sheet, first);
}
function injectStyles(id, css, root = document) {
  if (typeof document === "undefined") return null;
  const host = root instanceof Document ? root.head : root;
  const existing = typeof root.getElementById === "function" ? root.getElementById(id) : host.querySelector(`#${CSS.escape(id)}`);
  if (existing) return existing;
  const s = document.createElement("style");
  s.id = id;
  s.textContent = css;
  host.appendChild(s);
  return s;
}

export { FIELD_FOCUS_CSS, FIELD_FOCUS_RING, LAYER_ORDER, injectLayerOrder, injectStyles, overlayScrollbarCss };
