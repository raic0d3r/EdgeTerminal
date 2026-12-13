// src/lib/headless.ts
function applyProps(el, props) {
  for (const [name, value] of Object.entries(props)) {
    if (value === false || value === void 0) el.removeAttribute(name);
    else el.setAttribute(name, value === true ? "" : String(value));
  }
}

export { applyProps };
