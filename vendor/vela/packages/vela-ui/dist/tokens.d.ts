/** A chart's colors and font, from which the theme tokens derive (Vela's `VelaTheme`). */
interface ChartTheme {
    background: string;
    textColor: string;
    gridColor: string;
    borderColor: string;
    upColor: string;
    downColor: string;
    fontFamily: string;
}
/** Theme-independent tokens — the shared spacing/shape/motion/type scale. */
declare const STATIC_TOKENS: Record<string, string>;
/** Compute every theme token as a `--vela-*` → value map for one theme. */
declare function themeTokens(t: ChartTheme): Record<string, string>;

export { type ChartTheme, STATIC_TOKENS, themeTokens };
