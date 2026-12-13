import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { ChartTheme } from './tokens.js';
import { ColorFieldOpts } from './color-picker.js';
import { SelectOption, SelectListPopoverOpts } from './select.js';
import './t.js';
import './placement.js';
import './i18n.js';
import './popover.js';
import './variants-B4stUBnY.js';

type FieldGridVariant = 'settings' | 'inputs';
type FieldLabelSize = 'sm' | 'md';
/** Label↔control and between-row rhythm shared by the settings surfaces. */
declare const FIELD_GAP_PX = 16;
/** Grid tracks for a field grid. Settings hugs both columns; inputs give leftover
 *  space to the control column. Mobile flips the label to a flexible track. */
declare function fieldGridColumns(variant: FieldGridVariant, mobile: boolean): string;
declare const fieldDef: ComponentDef<"field", "label" | "section" | "span" | "grid" | "inline" | "cell" | "row" | "bool" | "stacked" | "stacked-head" | "inline-item" | "toggle-label" | "sep", never>;
interface FieldGridOptions {
    variant?: FieldGridVariant;
    mobile?: boolean;
}
/** Shared label/control grid. Rows with `display:contents` participate in these tracks. */
declare function fieldGrid(opts?: FieldGridOptions): HTMLElement;
interface FieldSectionOptions {
    variant?: FieldGridVariant;
    first?: boolean;
    /** Placed after the heading text and centered on it, such as a help mark. */
    info?: HTMLElement;
}
/** Uppercase group heading that spans the field grid. */
declare function fieldSection(title: string, opts?: FieldSectionOptions): HTMLElement;
/** Vertical breathing space between row clusters. */
declare function fieldSeparator(): HTMLElement;
interface FieldToggleOpts {
    checked: boolean;
    onChange: (v: boolean) => void;
    get?: () => boolean;
    id?: string;
}
interface FieldInlineItem {
    label?: string;
    id?: string;
    control: HTMLElement;
    /** Toggle sits left of its label (bool companion on an inline row). */
    toggleFirst?: boolean;
    fit?: boolean;
}
interface FieldRowOptions {
    label: string;
    id?: string;
    control?: HTMLElement | HTMLElement[];
    info?: HTMLElement;
    toggle?: FieldToggleOpts;
    /** Full-width toggle + label (no control column). */
    bool?: boolean;
    /** Full-width stacked: centered label above a full-width control (textarea). */
    stacked?: boolean;
    /** Full-width wrap of several labeled controls. */
    inline?: FieldInlineItem[];
    /** Skip the 100px control wrap (color / session / time). */
    fit?: boolean;
    /** Wrap a single control at this width (indicator dialog number/select column). */
    controlWidth?: number;
    labelSize?: FieldLabelSize;
    className?: string;
}
/** Label + control slot, optional master toggle, optional ⓘ. Grid-aware. */
declare function fieldRow(opts: FieldRowOptions): HTMLElement;
interface FieldControlHandle {
    el: HTMLElement;
    setValue?: (v: unknown) => void;
    /** Release the control. Discarding a subtree with {@link disposeWithin} does it too. */
    destroy(): void;
}
type FieldControlDesc = {
    kind: 'number';
    id?: string;
    value: number;
    min?: number;
    max?: number;
    step?: number;
    integer?: boolean;
    commit?: 'blur' | 'live';
    steppers?: boolean;
    fill?: boolean;
    compact?: boolean;
    clamp?: boolean;
    placeholder?: string;
    emptyValue?: number;
    title?: string;
    onChange: (v: number) => void;
    sync?: () => number;
} | {
    kind: 'select';
    id?: string;
    options: readonly SelectOption[];
    value: string;
    fill?: boolean;
    theme?: ChartTheme;
    list?: SelectListPopoverOpts;
    title?: string;
    onChange: (v: string) => void;
    sync?: () => string;
} | {
    kind: 'switch';
    id?: string;
    checked: boolean;
    onChange: (v: boolean) => void;
    sync?: () => boolean;
} | {
    kind: 'color';
    id?: string;
    theme: ChartTheme;
    get: () => string;
    onChange: (v: string) => void;
    popover?: ColorFieldOpts['popover'];
    /** Opacity-drag commit policy (default `'live'`): `'release'` when `onChange` recomputes rather than repaints. */
    commit?: ColorFieldOpts['commit'];
    title?: string;
} | {
    kind: 'text';
    id?: string;
    value: string;
    fill?: boolean;
    placeholder?: string;
    onChange: (v: string) => void;
    sync?: () => string;
} | {
    kind: 'textarea';
    id?: string;
    value: string;
    rows?: number;
    autoGrow?: boolean;
    maxLines?: number;
    placeholder?: string;
    onChange: (v: string) => void;
    sync?: () => string;
} | {
    kind: 'width';
    theme: ChartTheme;
    get: () => number;
    onChange: (v: number) => void;
    title?: string;
};
/** One kit control from a neutral descriptor. `sync` re-reads on `vela-sync`. */
declare function buildFieldControl(desc: FieldControlDesc): FieldControlHandle;

export { FIELD_GAP_PX, type FieldControlDesc, type FieldControlHandle, type FieldGridOptions, type FieldGridVariant, type FieldInlineItem, type FieldLabelSize, type FieldRowOptions, type FieldSectionOptions, type FieldToggleOpts, buildFieldControl, fieldDef, fieldGrid, fieldGridColumns, fieldRow, fieldSection, fieldSeparator };
