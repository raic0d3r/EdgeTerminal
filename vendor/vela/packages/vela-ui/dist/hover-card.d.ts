import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { PlacementProps, Side } from './placement.js';
import './t.js';

declare const hoverCardDef: ComponentDef<"hover-card", "root" | "body" | "title" | "icon" | "heading" | "description" | "hint", "shadow" | "radius" | "width" | "wide-width" | "icon-radius">;
interface HoverCardContent {
    title: string;
    description?: string;
    /** Icon id from the kit's registry, in a tile beside the title. */
    icon?: string;
    /** A shortcut drawn as keycaps (`Alt+A`). */
    shortcut?: string;
    /** A secondary line at the bottom ("Shift-click to open alongside"). */
    hint?: string;
    /** Rich content under the description (figures, a sparkline). */
    body?: Node;
    /** A wider card, for rich content. */
    wide?: boolean;
}
type HoverCardSide = Side;
/** Where the card opens beside its trigger: on the right, centered, 8px away by default. */
type HoverCardPlacement = PlacementProps;
interface HoverCardHandle {
    readonly el: HTMLElement;
    /** Place the card beside `anchor`, kept inside its collision area. `gap` overrides the
     *  placement's `sideOffset`. */
    place(anchor: DOMRect, gap?: number): void;
    destroy(): void;
}
declare function createHoverCard(content: HoverCardContent, placement?: HoverCardSide | HoverCardPlacement): HoverCardHandle;
interface AttachHoverCardOptions extends HoverCardPlacement {
    /** ms the pointer rests before the card opens (default 300). */
    openDelay?: number;
    /** @deprecated Use `openDelay`. */
    delay?: number;
    /** Where the card mounts: the themed shell root, so the card takes its theme. */
    host: HTMLElement;
}
/** Show a hover card for `trigger` while the pointer rests on it; `content` is read at each
 *  open (null: no card this time). Returns the detach. */
declare function attachHoverCard(trigger: HTMLElement, content: () => HoverCardContent | null, opts: AttachHoverCardOptions): () => void;

export { type AttachHoverCardOptions, type HoverCardContent, type HoverCardHandle, type HoverCardPlacement, type HoverCardSide, attachHoverCard, createHoverCard, hoverCardDef };
