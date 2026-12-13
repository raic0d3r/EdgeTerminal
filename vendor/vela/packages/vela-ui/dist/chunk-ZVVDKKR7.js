// src/lib/stick.ts
var INTENT_MS = 250;
var KEYS_TOWARD_START = /* @__PURE__ */ new Set(["ArrowUp", "PageUp", "Home"]);
function stickToBottom(opts) {
  const { viewport, content } = opts;
  const threshold = opts.threshold ?? 24;
  let stuck = true;
  let lastTop = viewport.scrollTop;
  let lastHeight = viewport.scrollHeight;
  let lastClient = viewport.clientHeight;
  let intentUntil = 0;
  let held = false;
  const now = () => typeof performance === "undefined" ? Date.now() : performance.now();
  const distance = () => viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
  const set = (next) => {
    if (next === stuck) return;
    stuck = next;
    opts.onChange?.(next);
  };
  const resized = () => {
    const height = viewport.scrollHeight;
    const client = viewport.clientHeight;
    const changed = height !== lastHeight || client !== lastClient;
    lastHeight = height;
    lastClient = client;
    return changed;
  };
  const pin = () => {
    viewport.scrollTop = viewport.scrollHeight;
    lastTop = viewport.scrollTop;
  };
  const onScroll = () => {
    const top = viewport.scrollTop;
    const byLayout = resized();
    const byReader = held || now() < intentUntil;
    if (top < lastTop) {
      if (byReader || !byLayout) set(false);
      else if (stuck) pin();
    } else if (top > lastTop && distance() <= threshold) set(true);
    lastTop = viewport.scrollTop;
  };
  const onResize = () => {
    resized();
    if (stuck) {
      if (!held) pin();
      else if (distance() <= 0) lastTop = viewport.scrollTop;
    } else if (distance() <= 0) set(true);
  };
  const intend = () => {
    intentUntil = now() + INTENT_MS;
  };
  const onWheel = (e) => {
    if (e.deltaY < 0) intend();
  };
  const onKey = (e) => {
    if (KEYS_TOWARD_START.has(e.key) || e.key === " " && e.shiftKey) intend();
  };
  const onDown = () => {
    held = true;
  };
  const onUp = () => {
    if (!held) return;
    held = false;
    if (stuck) pin();
  };
  const passive = { passive: true };
  viewport.addEventListener("scroll", onScroll, passive);
  viewport.addEventListener("wheel", onWheel, passive);
  viewport.addEventListener("touchmove", intend, passive);
  viewport.addEventListener("keydown", onKey);
  viewport.addEventListener("pointerdown", onDown, passive);
  const page = viewport.ownerDocument.defaultView;
  page?.addEventListener("pointerup", onUp, passive);
  page?.addEventListener("pointercancel", onUp, passive);
  const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onResize);
  observer?.observe(content);
  observer?.observe(viewport);
  return {
    get atBottom() {
      return stuck;
    },
    scrollToBottom(behavior = "auto") {
      set(true);
      resized();
      if (behavior === "smooth" && typeof viewport.scrollTo === "function") viewport.scrollTo({ top: viewport.scrollHeight, behavior });
      else pin();
    },
    update: onResize,
    destroy() {
      viewport.removeEventListener("scroll", onScroll);
      viewport.removeEventListener("wheel", onWheel);
      viewport.removeEventListener("touchmove", intend);
      viewport.removeEventListener("keydown", onKey);
      viewport.removeEventListener("pointerdown", onDown);
      page?.removeEventListener("pointerup", onUp);
      page?.removeEventListener("pointercancel", onUp);
      observer?.disconnect();
    }
  };
}

export { stickToBottom };
