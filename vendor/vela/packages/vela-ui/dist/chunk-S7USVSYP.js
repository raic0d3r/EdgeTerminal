// src/lib/surface-exit.ts
var CLOSING_ATTR = "data-closing";
var SURFACE_EXIT_CAP_MS = 1e3;
function animationsOf(els) {
  return els.flatMap((el) => el.getAnimations({ subtree: true }));
}
function ends(a) {
  return Number.isFinite(a.effect?.getComputedTiming().endTime ?? Number.POSITIVE_INFINITY);
}
function holdForExit(els, done, opts = {}) {
  const list = Array.isArray(els) ? els : [els];
  if (list.length === 0 || !list.every((el) => typeof el.getAnimations === "function")) {
    done();
    return null;
  }
  const before = new Set(animationsOf(list));
  for (const el of list) el.setAttribute(CLOSING_ATTR, "");
  const exit = animationsOf(list).filter((a) => !before.has(a) && ends(a));
  if (exit.length === 0) {
    for (const el of list) el.removeAttribute(CLOSING_ATTR);
    done();
    return null;
  }
  const frozen = [...list, ...opts.inert ?? []];
  const wasInert = frozen.map((el) => el.inert);
  for (const el of frozen) el.inert = true;
  let settled = false;
  const settle = (complete) => {
    if (settled) return;
    settled = true;
    clearTimeout(cap);
    for (const el of list) el.removeAttribute(CLOSING_ATTR);
    frozen.forEach((el, i) => {
      el.inert = wasInert[i];
    });
    if (complete) done();
  };
  const cap = setTimeout(() => settle(true), SURFACE_EXIT_CAP_MS);
  let pending = exit.length;
  const one = () => {
    if (--pending === 0) settle(true);
  };
  for (const a of exit) a.finished.then(one, one);
  return {
    cancel: () => settle(false),
    finish: () => settle(true)
  };
}

export { SURFACE_EXIT_CAP_MS, holdForExit };
