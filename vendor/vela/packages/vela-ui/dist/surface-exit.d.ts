/** The longest a close waits for its exit animation before it completes anyway. */
declare const SURFACE_EXIT_CAP_MS = 1000;
/** A close held for its exit animation. */
interface SurfaceExit {
    /** The surface reopened: unmark it and make it interactive again, without completing the close. */
    cancel(): void;
    /** Complete the close now (a teardown cannot wait for the animation). */
    finish(): void;
}
interface SurfaceExitOptions {
    /** Elements to keep inert during the exit without marking them — a full-viewport
     *  positioner around the surface must not swallow clicks meant for the page. */
    inert?: readonly HTMLElement[];
}
/**
 * Close `els` (one surface, or a surface and its scrim) through their exit animation, then
 * run `done` — the caller's hide or removal. The elements get `data-closing` and turn inert;
 * `done` runs once every finite CSS animation or transition that attribute started on them
 * or their descendants has finished, or after {@link SURFACE_EXIT_CAP_MS}, whichever comes
 * first. Returns null when the close completed synchronously (no exit animation started, or
 * the DOM cannot report animations); otherwise the handle to cancel or finish the exit.
 */
declare function holdForExit(els: HTMLElement | readonly HTMLElement[], done: () => void, opts?: SurfaceExitOptions): SurfaceExit | null;

export { SURFACE_EXIT_CAP_MS, type SurfaceExit, type SurfaceExitOptions, holdForExit };
