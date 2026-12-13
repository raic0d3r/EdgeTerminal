// src/lib/placement.ts
function insetRect(r, inset) {
  return {
    left: r.left + inset,
    top: r.top + inset,
    right: r.right - inset,
    bottom: r.bottom - inset,
    width: r.width - inset * 2,
    height: r.height - inset * 2
  };
}
function viewportRect(width, height, inset) {
  return {
    left: inset,
    top: inset,
    right: width - inset,
    bottom: height - inset,
    width: width - inset * 2,
    height: height - inset * 2
  };
}
function intersectRects(a, b) {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  const right = Math.min(a.right, b.right);
  const bottom = Math.min(a.bottom, b.bottom);
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}
function placePopover(a) {
  const side = a.side ?? "bottom";
  const avoid = a.avoidCollisions ?? true;
  const shift = a.alignOffset ?? 0;
  const vertical = side === "top" || side === "bottom";
  const t = vertical ? { start: a.trigger.top, end: a.trigger.bottom, crossStart: a.trigger.left, crossEnd: a.trigger.right, crossSize: a.trigger.width } : { start: a.trigger.left, end: a.trigger.right, crossStart: a.trigger.top, crossEnd: a.trigger.bottom, crossSize: a.trigger.height };
  const size = vertical ? a.pop.height : a.pop.width;
  const crossSize = vertical ? a.pop.width : a.pop.height;
  const clamp = vertical ? { start: a.clamp.top, end: a.clamp.bottom, crossStart: a.clamp.left, crossEnd: a.clamp.right } : { start: a.clamp.left, end: a.clamp.right, crossStart: a.clamp.top, crossEnd: a.clamp.bottom };
  let cross = a.align === "end" ? t.crossEnd - crossSize - shift : a.align === "center" ? t.crossStart + t.crossSize / 2 - crossSize / 2 + shift : t.crossStart + shift;
  const after = t.end + a.gap;
  const before = t.start - size - a.gap;
  let useAfter = side === "bottom" || side === "right";
  if (avoid) {
    const fitsAfter = after + size <= clamp.end;
    const fitsBefore = before >= clamp.start;
    const roomBefore = t.start - clamp.start;
    const roomAfter = clamp.end - t.end;
    if (useAfter && !fitsAfter && (fitsBefore || roomBefore > roomAfter)) useAfter = false;
    else if (!useAfter && !fitsBefore && (fitsAfter || roomAfter > roomBefore)) useAfter = true;
  }
  let main = useAfter ? after : before;
  if (avoid) {
    if (cross + crossSize > clamp.crossEnd) cross = clamp.crossEnd - crossSize;
    if (cross < clamp.crossStart) cross = clamp.crossStart;
    if (main + size > clamp.end) main = clamp.end - size;
    if (main < clamp.start) main = clamp.start;
  }
  const left = vertical ? cross : main;
  const top = vertical ? main : cross;
  return {
    left: Math.round(left - a.originX),
    top: Math.round(top - a.originY),
    side: vertical ? useAfter ? "bottom" : "top" : useAfter ? "right" : "left"
  };
}
function splitPlacement(placement) {
  const [side, align] = placement.split("-");
  return { side, align: align ?? "center" };
}
function zagPositioning(props, defaults) {
  const side = props.side ?? defaults.side;
  const align = props.align ?? defaults.align;
  const placement = align === "center" ? side : `${side}-${align}`;
  const boundary = props.collisionBoundary;
  return {
    placement,
    ...props.sideOffset !== void 0 ? { gutter: props.sideOffset } : {},
    // Zag shifts along the axis; shadcn's offset moves away from the aligned edge.
    ...props.alignOffset !== void 0 ? { shift: align === "end" ? -props.alignOffset : props.alignOffset } : {},
    ...props.avoidCollisions === false ? { flip: false, slide: false } : {},
    ...props.collisionPadding !== void 0 ? { overflowPadding: props.collisionPadding } : {},
    ...boundary && typeof boundary === "object" ? { boundary: () => boundary } : {}
  };
}

export { insetRect, intersectRects, placePopover, splitPlacement, viewportRect, zagPositioning };
