/** Selection/menu accent — active entries, "native" badges, selected controls. */
declare const ACCENT = "#2962ff";
/** The lighter brand blue: "on" affordances and the default drawing color, brighter than
 *  {@link ACCENT} so a switch reads clearly enabled. */
declare const ACCENT_BRIGHT = "#38c0fd";
/** Bullish/bearish reference pair — the dark theme's candle colors, reused wherever a
 *  fixed directional color is needed outside a theme (volume profiles, baseline defaults). */
declare const BULLISH = "#089981";
declare const BEARISH = "#f23645";
/** Neutral gray for de-emphasized geometry (unstyled level lines, gann 1/1 diagonals). */
declare const NEUTRAL = "#787b86";
/** Attention amber — favorited items. */
declare const HIGHLIGHT = "#e0b400";
/** Warm accent used by the categorical palette and warning-ish marks. */
declare const WARNING = "#ff9800";
/** Soft informational blue — statistical overlays (regression, VWAP) and the blue rung of the
 *  drawing level palette, which should read as derived data rather than user-drawn geometry. */
declare const INFO = "#5b9cf6";
/** Highlighter ink — a saturated marker orange, always drawn translucent. */
declare const MARKER = "#ff5d00";
/** Validity tints — a pattern that satisfies its rules vs one that does not. Brighter and
 *  cooler than {@link BULLISH}/{@link BEARISH} so a validity wash never reads as direction. */
declare const VALID = "#0ecb81";
declare const INVALID = "#f6465d";
/** Market-session colors beside the theme's up-colored "open", one per session: the status
 *  badge wears them and the chart's session shading washes them — pre-market amber,
 *  post-market and extended-hours blue, overnight purple — plus the closed/holiday gray. */
declare const SESSION_PRE = "#ff9800";
declare const SESSION_POST = "#2962ff";
declare const SESSION_OVERNIGHT = "#9333ea";
declare const SESSION_OFF = "#9ca3af";
/** Default color of a plain line/area series — a softer blue than {@link ACCENT}, which is
 *  reserved for interactive chrome. */
declare const SERIES_LINE = "#3b82f6";
/** Crosshair ink: a cool gray that stays legible over both candles and empty surface. */
declare const CROSSHAIR = "#9aa0ad";
/** Fixed slate plates for canvas badges that float over chart content of any color (info
 *  badges on drawings) — they cannot follow the theme surface and stay readable.
 *  `SLATE_DEEP` is the plate, `SLATE` its border. */
declare const SLATE_DEEP = "#1e293b";
declare const SLATE = "#475569";
/** The crosshair's axis chips: a fixed mid gray, brighter than the dark chart surface so the
 *  chip stands off the axis on both themes while its white ink stays readable. */
declare const CHIP_PLATE = "#595959";
/** Strategy trade markers — entry arrows per position side, and the exits' shared violet.
 *  The entry pair deliberately reuses the accent blue / bearish red (the reference palette
 *  of order-fill marks); the violet keeps exits apart from both directions. */
declare const TRADE_LONG = "#2962ff";
declare const TRADE_SHORT = "#f23645";
declare const TRADE_EXIT = "#d500f9";
/** Categorical hues for auto-assigned colors (symbol badges, multi-series defaults).
 *  Ordered for adjacent-hue contrast, not by hue family. */
declare const CATEGORICAL: readonly string[];
/** Pick a stable categorical color for a string key (same key ⇒ same color). */
declare function categoricalColor(key: string): string;

export { ACCENT, ACCENT_BRIGHT, BEARISH, BULLISH, CATEGORICAL, CHIP_PLATE, CROSSHAIR, HIGHLIGHT, INFO, INVALID, MARKER, NEUTRAL, SERIES_LINE, SESSION_OFF, SESSION_OVERNIGHT, SESSION_POST, SESSION_PRE, SLATE, SLATE_DEEP, TRADE_EXIT, TRADE_LONG, TRADE_SHORT, VALID, WARNING, categoricalColor };
