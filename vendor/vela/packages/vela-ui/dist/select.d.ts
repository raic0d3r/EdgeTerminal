import { V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { PlacementProps } from './placement.js';
import { ChartTheme } from './tokens.js';
import { PopoverBoundary, PopoverOptions, Popover } from './popover.js';
import './t.js';

type SelectSize = 'sm' | 'md';
interface SelectOption {
    value: string;
    label: string;
    /** Shown in the list but not selectable (dimmed, skipped by the keyboard). */
    disabled?: boolean;
    /** The option's tooltip, e.g. why it is disabled. */
    title?: string;
}
interface SelectControllerOptions {
    options: readonly SelectOption[];
    value?: string;
    /** The value it starts with when `value` is not given. */
    defaultValue?: string;
    /** Shown while no option is picked: the value stays `''` until the user picks one. Without
     *  it, the first option is picked to start with. */
    placeholder?: string;
    size?: SelectSize;
    /** Stretch the trigger to its parent. Off: the shared 100px kit column (ellipsis). */
    fill?: boolean;
    disabled?: boolean;
    /** Called when the user picks an option. */
    onValueChange?: (value: string, label: string) => void;
    /** @deprecated Use `onValueChange`. */
    onChange?: (value: string, label: string) => void;
}
interface SelectController {
    options: readonly SelectOption[];
    value: string;
    size: SelectSize;
    fill: boolean;
    disabled: boolean;
    setValue(v: string): void;
    labelOf(value: string): string;
    pick(value: string): {
        value: string;
        label: string;
    };
}
/** The select's options and current value, without DOM. */
declare function selectController(opts: SelectControllerOptions): SelectController;
declare const selectDef: ComponentDef<"select", "root" | "viewport" | "content" | "icon" | "value" | "trigger" | "item" | "sizer" | "native" | "rail" | "thumb", "radius" | "focus-ring" | "content-radius" | "thumb-radius">;
declare const selectVariants: VariantFn<{
    readonly size: readonly ["md", "sm"];
}>;
/** Where the list opens and how (shadcn's placement props, defaults below and start-aligned,
 *  4px away, as wide as the trigger at least). */
interface SelectListPopoverOpts extends PlacementProps {
    theme?: ChartTheme;
    matchWidth?: boolean;
    /** @deprecated Use `collisionBoundary`. */
    boundary?: PopoverBoundary;
    boundaryInset?: number;
    /** @deprecated Use `sideOffset`. */
    gap?: number;
    host?: HTMLElement;
    position?: PopoverOptions['position'];
    zIndex?: string | number;
    size?: SelectSize;
    /** Move the focus into the open list, for the arrow keys and typeahead (and back to the
     *  trigger when it closes). Off by default: a trigger the user types in keeps the focus. */
    focusList?: boolean;
    onClose?: () => void;
}
interface SelectOptions extends SelectControllerOptions, PlacementProps {
    id?: string;
    /** Submitted with its form under this name: a hidden native select carries the value. */
    name?: string;
    /** A form does not submit while no option is picked (with `placeholder`). */
    required?: boolean;
    theme?: ChartTheme;
    /** The open list's other options (its host, layer, width). Its placement props are the
     *  select's own; set here, they give way to those. */
    list?: SelectListPopoverOpts;
}
type SelectProps = SelectOptions;
declare const SELECT_STYLE_ID = "vela-ui-select-3";
declare const SELECT_CSS: string;
/** Fill `menu` with the options, a listbox (Zag's listbox machine: the arrow keys, Home/End,
 *  Enter and typeahead while it has the focus). A click picks at once; one pick per fill.
 *  Call {@link decorateSelectScroll} after the menu is on screen; call the returned function
 *  when the menu goes away. */
declare function fillSelectList(menu: HTMLElement, options: readonly SelectOption[], current: string, onPick: (value: string, label: string) => void): () => void;
/** Overlay scrollbar + scroll-into-view — needs a laid-out list (after the popover is shown). */
declare function decorateSelectScroll(menu: HTMLElement): void;
/** Open (or re-click close) a themed option list under `trigger`. */
declare function toggleSelectList(trigger: HTMLElement, options: readonly SelectOption[], current: string, onPick: (value: string, label: string) => void, opts?: SelectListPopoverOpts): Popover | null;
declare function openSelectList(trigger: HTMLElement, options: readonly SelectOption[], current: string, onPick: (value: string, label: string) => void, opts?: SelectListPopoverOpts): Popover;
declare class Select {
    readonly el: HTMLElement;
    private readonly trigger;
    private readonly labelEl;
    private readonly ctrl;
    private readonly listOpts;
    private readonly placeholder;
    private readonly native;
    private readonly release;
    private list;
    constructor(opts: SelectOptions);
    get value(): string;
    setValue(v: string): void;
    /** The trigger shows the picked option's label, or the placeholder while none is picked. */
    private paint;
    toggle(): void;
    destroy(): void;
}
declare function createSelect(props: SelectProps): Select;

export { SELECT_CSS, SELECT_STYLE_ID, Select, type SelectController, type SelectControllerOptions, type SelectListPopoverOpts, type SelectOption, type SelectOptions, type SelectProps, type SelectSize, createSelect, decorateSelectScroll, fillSelectList, openSelectList, selectController, selectDef, selectVariants, toggleSelectList };
