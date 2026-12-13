import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { PlacementProps } from './placement.js';
import { Translator } from './i18n.js';
import { ChartTheme } from './tokens.js';
import { PopoverOptions } from './popover.js';
import './t.js';

/** Split a color into its `#RRGGBB` part + alpha 0..1 (handles `#RGB`, `#RRGGBB(AA)`, `rgba()`). */
declare function splitColor(color: string): {
    hex6: string;
    alpha: number;
};
/** Combine a `#RRGGBB` + alpha into `#RRGGBB` (opaque) or `#RRGGBBAA`. */
declare function combineColor(hex6: string, alpha: number): string;
/** Composite `fg` over `bg` at `alpha`, returning an opaque `#rrggbb`. */
declare function blendOver(fg: string, bg: string, alpha: number): string;
/** HSL (h 0-360, s/l 0-100) → `#rrggbb`. */
declare function hslHex(hue: number, s: number, l: number): string;
/** A swatch palette: a grayscale row, then hue columns × shade rows. */
declare function buildPalette(): string[][];
/** The alpha checkerboard laid under translucent colors. Its grays are fixed on purpose:
 *  it stands for "nothing here", so it must not shift with the theme. */
declare function transparencyChecker(size: number): string;
type ColorFieldShape = 'square' | 'circle';
interface ColorPickerControllerOptions {
    color?: string;
    onChange?: (value: string) => void;
}
interface ColorPickerController {
    hex6: string;
    alpha: number;
    combined(): string;
    setHex(hex: string): void;
    setAlpha(a: number): void;
}
/** The picked color as a hex part and an opacity, without DOM. */
declare function colorPickerController(opts?: ColorPickerControllerOptions): ColorPickerController;
declare const colorPickerDef: ComponentDef<"color-picker", "root" | "content" | "trigger" | "swatch", "swatch-ring" | "circle-swatch-radius" | "content-radius">;
/**
 * When the opacity slider hands its value to `onChange` during a drag: `'live'` on every
 * pointer move (the consumer repaints cheaply, so the chart previews the drag), `'release'`
 * once on pointerup/pointercancel (the consumer recomputes — a script re-runs over its whole
 * history, so a per-move commit would queue seconds of work behind the pointer). The knob,
 * gradient and percentage follow the pointer either way; swatch picks always emit at once.
 */
type ColorCommit = 'live' | 'release';
interface ColorPickerOptions {
    commit?: ColorCommit;
    /** The translator of the picker's labels (default: the kit build's, else English). */
    i18n?: Translator | null;
}
/**
 * A self-contained color picker: a swatch grid (grays + hue × shade), a
 * recents row with a custom "+" picker, and an opacity slider over a transparency checker.
 * Emits `#RRGGBB` / `#RRGGBBAA` through `onChange`.
 */
declare function buildColorPicker(color: string, theme: ChartTheme, onChange: (v: string) => void, options?: ColorPickerOptions): HTMLElement;
/** Where the picker opens beside the swatch (shadcn's placement props; default below and
 *  end-aligned, 6px away). */
interface ColorFieldOpts extends PlacementProps {
    shape?: ColorFieldShape;
    theme: ChartTheme;
    getVal: () => string;
    onVal: (v: string) => void;
    id?: string;
    /** The picker's host, layer and positioning strategy. `gap`, `align` and `boundary` here
     *  are deprecated: the field's placement props replace them. */
    popover?: Pick<PopoverOptions, 'host' | 'position' | 'boundary' | 'zIndex' | 'gap' | 'align'>;
    /** Opacity-drag commit policy of the popover picker (default `'live'`) — see {@link ColorCommit}. */
    commit?: ColorCommit;
    /** The translator of the picker's labels (default: the kit build's, else English). */
    i18n?: Translator | null;
}
type ColorFieldProps = ColorFieldOpts;
/** Closed-state swatch shape. `circle` is the settings-dialog preview (a square chip
 *  inset from a matching field border); `square` is the compact drawing-chrome swatch. */
declare function colorField(theme: ChartTheme, getVal: () => string, onVal: (v: string) => void, opts?: {
    shape?: ColorFieldShape;
    id?: string;
    popover?: ColorFieldOpts['popover'];
    commit?: ColorCommit;
} & PlacementProps): HTMLElement;
declare class ColorField {
    readonly el: HTMLButtonElement;
    private readonly swatch;
    private readonly getVal;
    private readonly onVal;
    private readonly theme;
    private readonly popoverOpts;
    private readonly placement;
    private readonly commit;
    private readonly i18n;
    private readonly release;
    constructor(opts: ColorFieldOpts);
    destroy(): void;
    private paint;
    private toggle;
}
declare function createColorField(props: ColorFieldProps): ColorField;
/** Close any open color (or other kit) popover — dialog teardown. */
declare function closeColorPopover(): void;

export { type ColorCommit, ColorField, type ColorFieldOpts, type ColorFieldProps, type ColorFieldShape, type ColorPickerController, type ColorPickerControllerOptions, type ColorPickerOptions, blendOver, buildColorPicker, buildPalette, closeColorPopover, colorField, colorPickerController, colorPickerDef, combineColor, createColorField, hslHex, splitColor, transparencyChecker };
