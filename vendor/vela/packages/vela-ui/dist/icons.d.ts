/** Register (or replace) an icon's raw `<svg>` markup under an id. */
declare function registerIcon(id: string, svg: string): void;
/** The raw `<svg>` markup for an id, or null. */
declare function iconMarkup(id: string): string | null;
/** The markup for an id, or empty markup — for the `innerHTML` sites that always want a
 *  string. An unknown id renders nothing rather than breaking the surrounding chrome. */
declare function icon(id: string): string;
/** {@link icon} pinned to an explicit pixel size, for slots that cannot inherit one (a
 *  glyph dropped into a row whose font-size belongs to the text beside it). */
declare function iconAt(id: string, px: number): string;
/** Tier A: a 16×16 chrome icon. `extra` overrides root attributes (e.g. a filled variant). */
declare function svg16(body: string, extra?: string): string;
/** Tier B: a 24×24 drawing-tool icon. `extra` overrides root attributes. */
declare function svg24(body: string, extra?: string): string;
/** A tier-B glyph drawn as a solid shape rather than a stroke (grips, dots, carets). */
declare function svg24Solid(body: string): string;
/** A ready-to-insert element rendering the icon (empty span when unknown). */
declare function iconEl(id: string, doc?: Document): HTMLElement;

export { icon, iconAt, iconEl, iconMarkup, registerIcon, svg16, svg24, svg24Solid };
