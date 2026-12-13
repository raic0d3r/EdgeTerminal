import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { PlacementProps } from './placement.js';
import { ChartTheme } from './tokens.js';
import './t.js';

interface GlyphOption<T extends string | number = string | number> {
    value: T;
    label: string;
    /** Inner HTML of the preview glyph (currentColor stroke). */
    glyph: string;
}
interface GlyphSelectControllerOptions<T extends string | number = string | number> {
    options: readonly GlyphOption<T>[];
    value: T;
    onChange?: (value: T) => void;
}
interface GlyphSelectController<T extends string | number = string | number> {
    options: readonly GlyphOption<T>[];
    value: T;
    setValue(v: T): void;
    optionOf(value: T): GlyphOption<T> | undefined;
    pick(value: T): T;
}
/** The glyph select's options and current value, without DOM. */
declare function glyphSelectController<T extends string | number>(opts: GlyphSelectControllerOptions<T>): GlyphSelectController<T>;
/** The classic 1–5 px line-width ladder. */
declare const WIDTH_FIELD_OPTIONS: readonly number[];
/** A horizontal line glyph whose stroke IS the previewed weight. */
declare function lineWidthGlyph(width: number): string;
declare function widthFieldOptions(): readonly GlyphOption<number>[];
declare const glyphSelectDef: ComponentDef<"glyph-select", "root" | "content" | "icon" | "value" | "item", "radius" | "focus-ring" | "content-radius">;
/** Where the list opens beside the field (shadcn's placement props; default below and
 *  end-aligned, 6px away). */
interface GlyphSelectOptions<T extends string | number = string | number> extends GlyphSelectControllerOptions<T>, PlacementProps {
    theme: ChartTheme;
    title?: string;
    get?: () => T;
}
type GlyphSelectProps<T extends string | number = string | number> = GlyphSelectOptions<T>;
declare class GlyphSelect<T extends string | number = string | number> {
    readonly el: HTMLButtonElement;
    private readonly ctrl;
    private readonly theme;
    private readonly get;
    private readonly placement;
    constructor(opts: GlyphSelectOptions<T>);
    setValue(v: T): void;
    destroy(): void;
    private paint;
    private toggle;
}
declare function createGlyphSelect<T extends string | number = string | number>(props: GlyphSelectProps<T>): GlyphSelect<T>;
/** Settings-dialog line-width field (1–5 px glyphs). */
declare function widthField(theme: ChartTheme, getVal: () => number, onVal: (v: number) => void): HTMLElement;
declare function closeWidthPopover(): void;

export { type GlyphOption, GlyphSelect, type GlyphSelectController, type GlyphSelectControllerOptions, type GlyphSelectOptions, type GlyphSelectProps, WIDTH_FIELD_OPTIONS, closeWidthPopover, createGlyphSelect, glyphSelectController, glyphSelectDef, lineWidthGlyph, widthField, widthFieldOptions };
