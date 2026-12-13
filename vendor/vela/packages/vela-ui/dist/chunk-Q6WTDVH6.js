// src/lib/h.ts
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  if (props.className) el.className = props.className;
  if (props.slot) el.setAttribute("data-slot", props.slot);
  if (props.data) for (const [k, v] of Object.entries(props.data)) setAttr(el, `data-${k}`, v);
  if (props.attrs) for (const [k, v] of Object.entries(props.attrs)) setAttr(el, k, v);
  if (props.style) el.style.cssText = props.style;
  if (props.text !== void 0) el.textContent = props.text;
  if (props.on) for (const [type, fn] of Object.entries(props.on)) el.addEventListener(type, fn);
  append(el, children);
  return el;
}
function append(el, children) {
  for (const c of children) {
    if (c == null || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else if (typeof c === "string" || typeof c === "number") el.appendChild(document.createTextNode(String(c)));
    else el.appendChild(c);
  }
}
function addSlot(el, slot) {
  const slots = (el.getAttribute("data-slot") ?? "").split(" ").filter(Boolean);
  if (!slots.includes(slot)) el.setAttribute("data-slot", [...slots, slot].join(" "));
}
function setAttr(el, name, v) {
  if (v == null || v === false) el.removeAttribute(name);
  else el.setAttribute(name, v === true ? "" : String(v));
}

export { addSlot, append, h };
