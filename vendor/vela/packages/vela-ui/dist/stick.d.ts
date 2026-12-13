interface StickOptions {
    /** The element that scrolls. */
    viewport: HTMLElement;
    /** The element inside it whose growth is followed. */
    content: HTMLElement;
    /** How close to the end, in px, a reader who scrolls back down must come for the following to resume (default 24). */
    threshold?: number;
    /** The scroller left the end, or returned to it. */
    onChange?: (atBottom: boolean) => void;
}
interface StickHandle {
    /** Whether the scroller is following its content. */
    readonly atBottom: boolean;
    scrollToBottom(behavior?: ScrollBehavior): void;
    /** Re-pin now, for a change no observer reports. */
    update(): void;
    destroy(): void;
}
declare function stickToBottom(opts: StickOptions): StickHandle;

export { type StickHandle, type StickOptions, stickToBottom };
