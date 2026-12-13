import { pageState } from './chunk-X66RJAIS.js';

// src/lib/dispose.ts
var owned = pageState("teardowns@1", () => /* @__PURE__ */ new WeakMap());
function ownTeardown(el, teardown) {
  let set = owned.get(el);
  if (!set) owned.set(el, set = /* @__PURE__ */ new Set());
  const own = set;
  const release = () => {
    if (!own.delete(release)) return;
    teardown();
  };
  own.add(release);
  return release;
}
var releaseAt = (el) => {
  const set = owned.get(el);
  if (set) for (const release of [...set]) release();
};
function disposeWithin(root) {
  if (!root) return;
  if (root.nodeType === 1) releaseAt(root);
  for (const el of root.querySelectorAll("*")) releaseAt(el);
}

export { disposeWithin, ownTeardown };
