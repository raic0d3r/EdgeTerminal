/** Dispatched on a surface's element once it is shown. */
declare const SURFACE_OPEN_EVENT = "vela:surface-open";
/** Dispatched on a surface's element as it starts to close, before it hides or leaves the DOM. */
declare const SURFACE_CLOSE_EVENT = "vela:surface-close";
/** What opened or closed: a menu (submenus included), a popover (select lists, color
 *  pickers, mark cards, the layout picker), a dialog, a drawer, or a side panel. */
type SurfaceKind = 'menu' | 'popover' | 'dialog' | 'drawer' | 'panel';
/** The `detail` of a {@link SURFACE_OPEN_EVENT} / {@link SURFACE_CLOSE_EVENT} event. */
interface SurfaceEventDetail {
    kind: SurfaceKind;
    /** The element that opened it, when there is one (a menu's button, a popover's trigger). */
    trigger: HTMLElement | null;
}
/** Announce that `el` opened or is closing. Bubbles and crosses shadow roots. */
declare function announceSurface(el: HTMLElement, open: boolean, kind: SurfaceKind, trigger?: HTMLElement | null): void;

export { SURFACE_CLOSE_EVENT, SURFACE_OPEN_EVENT, type SurfaceEventDetail, type SurfaceKind, announceSurface };
