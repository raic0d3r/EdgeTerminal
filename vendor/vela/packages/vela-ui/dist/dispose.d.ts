/** Tie `teardown` to `el` and return its release, which runs it once: a control's `destroy()`
 *  calls the release, and so does {@link disposeWithin} on any of its ancestors. */
declare function ownTeardown(el: Element, teardown: () => void): () => void;
/** Release every kit control inside `root`, `root` included. Call it on a subtree you are
 *  discarding: a dialog body you rebuild, a row you remove. A released control no longer
 *  responds, so never call it on content you will show again. */
declare function disposeWithin(root: Element | DocumentFragment | null | undefined): void;

export { disposeWithin, ownTeardown };
