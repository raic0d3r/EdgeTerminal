import { C as ComponentDef } from './define-D5u3F5Dj.js';
import * as dialog from '@zag-js/dialog';
import './t.js';

interface DrawerControllerOptions {
    closeOnEscape?: boolean;
    /** Tap outside (on the backdrop) dismisses — default true. */
    closeOnInteractOutside?: boolean;
    /** Element to focus on open (default: the machine's first-tabbable pick). The view
     *  points this at the sheet itself so opening never focuses an input — on touch
     *  devices that would pop the on-screen keyboard over the sheet. */
    initialFocusEl?: () => HTMLElement | null;
    onOpenChange?: (open: boolean) => void;
}
type DrawerService = dialog.Service;
type DrawerApi = dialog.Api;
interface DrawerController {
    machine: typeof dialog.machine;
    props: Partial<dialog.Props>;
    connect(service: DrawerService): DrawerApi;
}
/** Zag's dialog machine with the drawer's defaults, for any view layer. */
declare function drawerController(opts?: DrawerControllerOptions): DrawerController;
declare const drawerDef: ComponentDef<"drawer", "content" | "backdrop" | "body" | "title" | "positioner" | "grab", "radius" | "edge-radius" | "side-width" | "grab-radius">;
type DrawerProps = DrawerOptions;
type DrawerDirection = 'top' | 'right' | 'bottom' | 'left';
interface DrawerOptions extends DrawerControllerOptions {
    /** The edge it slides in from (default `'bottom'`, a bottom sheet). A drag toward that
     *  edge dismisses it. */
    direction?: DrawerDirection;
    title?: string;
    content?: Node | ((body: HTMLElement) => void);
    host?: HTMLElement;
    /** Horizontal swipe across the sheet (fires on release; `'left'` = the finger moved
     *  left). Gestures that start inside a horizontally scrollable strip (tabs, chip
     *  rows) keep their native scroll instead. */
    onSwipe?: (dir: 'left' | 'right') => void;
}
/** How far a move goes toward the drawer's edge (its dismiss direction), and across it. A
 *  side drawer's `right` is the inline end, so `mirrored` (right to left) flips it. */
declare function dismissAxis(dx: number, dy: number, direction: DrawerDirection, mirrored?: boolean): {
    toward: number;
    across: number;
};
/**
 * Classify a pointer gesture over the sheet — PURE. `'pending'` until the movement
 * clears the slop; then a decided pull toward the drawer's edge (down for a bottom sheet)
 * becomes the dismiss `'drag'` (only while every scroller under the finger is at rest — a
 * scrolled list keeps native scrolling), a decidedly horizontal move on a top or bottom
 * sheet becomes an `'hswipe'` (when the sheet has a swipe handler and the finger is not on a
 * strip that scrolls sideways itself), and everything else stays native `'scroll'`.
 */
declare function classifyGesture(dx: number, dy: number, ctx: {
    canSwipe: boolean;
    scrolled: boolean;
    hScrollable: boolean;
}, direction?: DrawerDirection, mirrored?: boolean): 'pending' | 'drag' | 'hswipe' | 'scroll';
/** Whether releasing a dismiss drag `d` px toward the edge closes the sheet, given the
 *  sheet's size along that axis — PURE. */
declare function dragDismisses(d: number, panelSizePx: number): boolean;
/** The direction a released horizontal swipe fires, or null when it was too short
 *  (or more vertical than horizontal after all) — PURE. */
declare function swipeDirection(dx: number, dy: number): 'left' | 'right' | null;
declare class Drawer {
    /** Caller-owned content area — append your rows/lists here. */
    readonly body: HTMLElement;
    private readonly backdrop;
    private readonly positioner;
    private readonly panel;
    private readonly titleEl;
    private readonly handle;
    private readonly ctrl;
    private readonly direction;
    constructor(opts?: DrawerOptions);
    /** Any element between `from` and the panel that has already been scrolled down —
     *  a downward pull there must scroll it back up, never drag the sheet. */
    private scrolledAncestor;
    /** Any element between `from` and the panel that a pull toward this drawer's edge would
     *  scroll instead: scrolled down (bottom sheet), not at its end (top sheet), or scrolling
     *  sideways (side drawers). */
    private scrollsTowardEdge;
    /** Any element between `from` and the panel that scrolls horizontally on its own
     *  (the tab strip, chip rows) — a sideways move there is ITS scroll, not a swipe. */
    private hScrollableAncestor;
    /**
     * One gesture recognizer for the whole sheet. A downward pull dismisses from
     * anywhere — the grab handle immediately, the content once it is decidedly vertical
     * and its scroller is at rest (a scrolled list keeps native scrolling). A decidedly
     * horizontal move becomes an `onSwipe` (tabbed drawers flip pages with it). The
     * non-passive touchmove hook is what keeps the browser from claiming the pull as a
     * scroll once the sheet is (or may become) the drag target.
     */
    private wireGestures;
    setTitle(title: string): void;
    private opener;
    private wasOpen;
    /** The sheet and scrim's exit animation after a close; a reopen cancels it. */
    private exit;
    private destroyed;
    private setShown;
    /** Keep the just-closed sheet up through its exit animation, then hide it — or
     *  remove it, when it was destroyed meanwhile. `spreadProps` re-applies the close
     *  props' `hidden` only when its value changes, so lifting it keeps the sheet and
     *  scrim up until the exit ends. The positioner spans the host: inert, it lets
     *  clicks through to the page while the sheet animates out. */
    private holdExit;
    private detach;
    /** Closing hands focus back to whatever opened it (Escape, the ✕, hide(), or a
     *  teardown that outruns the machine's close notification). */
    private restoreOpener;
    private announce;
    get open(): boolean;
    show(): void;
    hide(): void;
    destroy(): void;
}
declare function createDrawer(props?: DrawerProps): Drawer;

export { Drawer, type DrawerApi, type DrawerController, type DrawerControllerOptions, type DrawerDirection, type DrawerOptions, type DrawerProps, type DrawerService, classifyGesture, createDrawer, dismissAxis, dragDismisses, drawerController, drawerDef, swipeDirection };
