// src/lib/page.ts
var ROOT = /* @__PURE__ */ Symbol.for("@luxalgo/vela-ui");
function pageState(name, init) {
  const holder = globalThis;
  const bag = holder[ROOT] ?? (holder[ROOT] = /* @__PURE__ */ Object.create(null));
  if (!(name in bag)) bag[name] = init();
  return bag[name];
}
function pageUid(prefix) {
  const counter = pageState("uid@1", () => ({ n: 0 }));
  return `${prefix}-${++counter.n}`;
}

export { pageState, pageUid };
