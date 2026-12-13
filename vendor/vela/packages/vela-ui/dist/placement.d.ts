type Side = 'top' | 'right' | 'bottom' | 'left';
type Align = 'start' | 'center' | 'end';
/** The area a floating part stays inside: the viewport, an element, or a rectangle read at
 *  each placement. */
type CollisionBoundary = 'viewport' | HTMLElement | (() => DOMRect | null);
interface PlacementProps {
    /** The side of the trigger it opens on. With `avoidCollisions`, it flips to the opposite
     *  side when this one lacks room. */
    side?: Side;
    /** Its alignment along that side. */
    align?: Align;
    /** Its distance from the trigger, in px. */
    sideOffset?: number;
    /** A shift along the side, in px, away from the aligned edge (toward the middle for
     *  `start` and `end`). */
    alignOffset?: number;
    /** Flip to the opposite side when there is no room, and stay inside the collision area
     *  (default true). */
    avoidCollisions?: boolean;
    /** Room kept from the collision area's edges, in px. */
    collisionPadding?: number;
    /** The area it stays inside (default: the viewport). */
    collisionBoundary?: CollisionBoundary;
}
/** Axis-aligned rectangle in viewport coordinates. */
interface Rect {
    left: number;
    top: number;
    right: number;
    bottom: number;
    width: number;
    height: number;
}
interface PlaceArgs {
    trigger: Rect;
    pop: {
        width: number;
        height: number;
    };
    /** The distance from the trigger (shadcn's `sideOffset`). */
    gap: number;
    align: Align;
    /** Default `'bottom'`. */
    side?: Side;
    alignOffset?: number;
    /** Flip to the opposite side and stay inside `clamp` (default true). */
    avoidCollisions?: boolean;
    /** Already-inset clamp rectangle in viewport coordinates. */
    clamp: Rect;
    /** Subtracted from left/top when the popover is `position:absolute` inside a host. */
    originX: number;
    originY: number;
}
interface PlaceResult {
    left: number;
    top: number;
    /** The side it opened on, after any flip. */
    side: Side;
}
/** Inset a rectangle uniformly (positive inset shrinks). */
declare function insetRect(r: Rect, inset: number): Rect;
/** Viewport rect with a uniform inset (the 6px air ColorField / glyph-select used). */
declare function viewportRect(width: number, height: number, inset: number): Rect;
/** Intersection of two rects. Empty (non-positive size) if they don't overlap. */
declare function intersectRects(a: Rect, b: Rect): Rect;
/**
 * Place a popover on `side` of `trigger` (default below), flipping to the opposite side when
 * it would leave `clamp` and preferring the side with more room when neither fully fits,
 * then keeping it inside `clamp`. `align: 'end'` lines it up with the trigger's far edge
 * (swatches and width fields sit at the row's right edge); `'center'` centers it on the
 * trigger (a popup over a small glyph). `avoidCollisions: false` keeps the side and skips
 * the clamp.
 */
declare function placePopover(a: PlaceArgs): PlaceResult;
type ZagPlacement = Side | `${Side}-start` | `${Side}-end`;
/** A Zag placement string (`'bottom-start'`) as a side and an alignment. */
declare function splitPlacement(placement: string): {
    side: Side;
    align: Align;
};
/**
 * Zag's positioning for `props`, over the part's own default side and alignment. Only what
 * the caller set is passed on, so a part given nothing keeps exactly Zag's behavior.
 */
declare function zagPositioning(props: PlacementProps, defaults: {
    side: Side;
    align: Align;
}): {
    placement: ZagPlacement;
    gutter?: number;
    shift?: number;
    flip?: boolean;
    slide?: boolean;
    overflowPadding?: number;
    boundary?: () => Element;
};

export { type Align, type CollisionBoundary, type PlaceArgs, type PlaceResult, type PlacementProps, type Rect, type Side, insetRect, intersectRects, placePopover, splitPlacement, viewportRect, zagPositioning };
