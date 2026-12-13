import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { CollisionBoundary, PlacementProps, Align, Side } from './placement.js';
export { PlaceArgs, PlaceResult, Rect, insetRect, intersectRects, placePopover, viewportRect } from './placement.js';
import { ChartTheme } from './tokens.js';
import './t.js';

type PopoverAlign = Align;
type PopoverSide = Side;
type PopoverPosition = 'fixed' | 'absolute';

interface PopoverControllerOptions extends Omit<PlacementProps, 'collisionBoundary'> {
    /** @deprecated Use `sideOffset`. */
    gap?: number;
    matchWidth?: boolean;
    position?: PopoverPosition;
    /** Room kept inside `collisionBoundary` (default 0; `collisionPadding` sets it too). */
    boundaryInset?: number;
    /** Room kept from the viewport's edges (default 6; `collisionPadding` sets it too). */
    viewportInset?: number;
    onClose?: () => void;
}
interface PopoverController {
    side: PopoverSide;
    /** The distance from the trigger (`sideOffset`). */
    gap: number;
    align: PopoverAlign;
    alignOffset: number;
    avoidCollisions: boolean;
    matchWidth: boolean;
    position: PopoverPosition;
    boundaryInset: number;
    viewportInset: number;
    onClose?: () => void;
}
/** The popover's placement options with their defaults, without DOM. */
declare function popoverController(opts?: PopoverControllerOptions): PopoverController;
declare const popoverDef: ComponentDef<"popover", "content", never>;
type PopoverBoundary = CollisionBoundary;
interface PopoverOptions extends PopoverControllerOptions {
    trigger: HTMLElement;
    content?: Node | ((body: HTMLElement) => void);
    /** Portal target. Defaults to `document.body`. Drawing chrome passes the chart host. */
    host?: HTMLElement;
    theme?: ChartTheme;
    className?: string;
    /** The part a component built on the popover adds to the shell's slot. */
    slot?: string;
    zIndex?: string | number;
    /** The area it stays inside: `'viewport'` (default), an element (dialog, chart host) or a
     *  rectangle read at each placement. */
    collisionBoundary?: PopoverBoundary;
    /** @deprecated Use `collisionBoundary`. */
    boundary?: PopoverBoundary;
    /** Fade the shell in on show and out on hide over this many ms (default 0 — instant). */
    fadeMs?: number;
}
type PopoverProps = PopoverOptions;
declare const POPOVER_STYLE_ID = "vela-ui-popover";
declare const POPOVER_CSS: string;
/** Close whichever kit popover is showing (dialog teardown, a second trigger). */
declare function closeOpenPopovers(): void;
declare function isPopoverOpen(): boolean;
declare function openPopoverTrigger(): HTMLElement | null;
/**
 * True when this event already dismissed a popover on its way down — a dialog's
 * outside-click close must swallow it instead of closing the dialog too (the popover
 * hides itself on document CAPTURE, so by the time a backdrop listener runs,
 * {@link isPopoverOpen} is already false).
 */
declare function eventDismissedPopover(e: Event): boolean;
declare class Popover {
    readonly el: HTMLElement;
    readonly trigger: HTMLElement;
    private readonly host;
    private readonly ctrl;
    private readonly boundary;
    private readonly theme?;
    /** Hosted under a `.vela-ui` we resolved ourselves — its tokens win over `theme`. */
    private readonly inheritsTokens;
    private onOutside;
    private onKey;
    private onReflow;
    private shown;
    private readonly fadeMs;
    /** The pending removal of a fading-out shell; a show() that reuses the shell cancels it. */
    private leaveTimer;
    /** The shell's exit animation before it leaves the DOM; a show() that reuses the shell cancels it. */
    private exit;
    constructor(opts: PopoverOptions);
    get open(): boolean;
    get position(): PopoverPosition;
    get align(): PopoverAlign;
    show(): void;
    hide(): void;
    /** Show if closed, hide if this instance is the open popover. */
    toggle(): void;
    /** Hide for good and release the kit controls in the content. A popover built per open
     *  is discarded on close instead: its owner releases the content through `onClose`. */
    destroy(): void;
    reposition(): void;
    private clampRect;
    private readBoundary;
    private place;
}
declare function createPopover(props: PopoverProps): Popover;

export { Align, CollisionBoundary, POPOVER_CSS, POPOVER_STYLE_ID, PlacementProps, Popover, type PopoverAlign, type PopoverBoundary, type PopoverController, type PopoverControllerOptions, type PopoverOptions, type PopoverPosition, type PopoverProps, type PopoverSide, Side, closeOpenPopovers, createPopover, eventDismissedPopover, isPopoverOpen, openPopoverTrigger, popoverController, popoverDef };
