interface Rgb {
    r: number;
    g: number;
    b: number;
}
/** Parse `#RGB` / `#RRGGBB` / `#RRGGBBAA` / `rgb()` / `rgba()` into 0-255 channels. */
declare function parseRgb(color: string): Rgb | null;
/** Apply an alpha to any parseable color → an `rgba(...)` string. Unparseable input is
 *  returned unchanged so callers can pass through `transparent`, `currentColor`, etc. */
declare function withAlpha(color: string, alpha: number): string;
/** Flatten `top` at `alpha` over `base` into an OPAQUE color. Panels and menus float above
 *  the chart, so their surface must not let candles show through — a translucent wash is not
 *  interchangeable with the flattened result here. */
declare function mix(base: string, top: string, alpha: number): string;
/** `#rrggbb` for any parseable color; `fallback` when it cannot be parsed (native color
 *  inputs only accept six-digit hex). */
declare function toHex6(color: string, fallback?: string): string;
/** Perceived-dark check (relative luminance below mid-gray). Unparseable input counts as
 *  dark — the dark palette is Vela's default, so it is the safer assumption. */
declare function isDarkColor(color: string): boolean;
/** The WCAG contrast ratio of two colors, from 1 to 21; null when either cannot be parsed. */
declare function contrastRatio(a: string, b: string): number | null;

export { contrastRatio, isDarkColor, mix, parseRgb, toHex6, withAlpha };
