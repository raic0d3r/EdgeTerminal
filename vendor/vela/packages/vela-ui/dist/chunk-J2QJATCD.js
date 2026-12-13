// src/lib/surface-events.ts
var SURFACE_OPEN_EVENT = "vela:surface-open";
var SURFACE_CLOSE_EVENT = "vela:surface-close";
function announceSurface(el, open, kind, trigger = null) {
  const View = el.ownerDocument.defaultView;
  if (!View) return;
  el.dispatchEvent(
    new View.CustomEvent(open ? SURFACE_OPEN_EVENT : SURFACE_CLOSE_EVENT, { bubbles: true, composed: true, detail: { kind, trigger } })
  );
}

export { SURFACE_CLOSE_EVENT, SURFACE_OPEN_EVENT, announceSurface };
