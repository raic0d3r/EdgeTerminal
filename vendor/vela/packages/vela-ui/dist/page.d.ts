/** The page-wide value under `name`, created by `init` on first use. */
declare function pageState<T>(name: string, init: () => T): T;
/** An element id no other copy of the kit hands out (Zag finds its parts by id; SVG
 *  gradients are referenced by id). */
declare function pageUid(prefix: string): string;

export { pageState, pageUid };
