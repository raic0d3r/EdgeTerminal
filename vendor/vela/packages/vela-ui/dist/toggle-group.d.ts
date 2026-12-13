import { a as VariantProps, V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const toggleGroupDef: ComponentDef<"toggle-group", "root" | "icon" | "item", "radius-sm" | "radius" | "item-radius" | "item-radius-sm">;
/** `default` = 32px; `sm` = 28px. */
declare const toggleGroupVariants: VariantFn<{
    readonly size: readonly ["default", "sm"];
}>;
interface ToggleGroupItem {
    value: string;
    /** Visible text, or the accessible name of an icon-only option. */
    label: string;
    icon?: string;
    disabled?: boolean;
    /** Fill the option with a market color while it is on (buy and sell). */
    tone?: 'up' | 'down';
}
interface ToggleGroupCommonProps extends VariantProps<typeof toggleGroupVariants> {
    items: readonly ToggleGroupItem[];
    /** Accessible name of the group. */
    label?: string;
    /** Options show their icon only; each label becomes its option's accessible name. */
    iconOnly?: boolean;
    dir?: 'ltr' | 'rtl';
    /** Stretch across the parent, options sharing the width. */
    fill?: boolean;
    className?: string;
}
interface ToggleGroupSingleProps extends ToggleGroupCommonProps {
    type?: 'single';
    /** The chosen option (default: the first enabled one). */
    defaultValue?: string;
    onValueChange?: (value: string) => void;
}
interface ToggleGroupMultipleProps extends ToggleGroupCommonProps {
    type: 'multiple';
    /** The options turned on (default: none). */
    defaultValue?: readonly string[];
    onValueChange?: (value: string[]) => void;
}
type ToggleGroupProps = ToggleGroupSingleProps | ToggleGroupMultipleProps;
interface ToggleGroupHandle {
    readonly el: HTMLElement;
    /** The options turned on. */
    readonly values: readonly string[];
    /** Show options as on without calling `onValueChange`. */
    setValue(value: string | readonly string[] | null): void;
    setItems(items: readonly ToggleGroupItem[]): void;
    destroy(): void;
}
declare const TOGGLE_GROUP_STYLE_ID = "vela-ui-toggle-group";
declare const TOGGLE_GROUP_CSS: string;
declare function createToggleGroup(props: ToggleGroupProps): ToggleGroupHandle;

export { TOGGLE_GROUP_CSS, TOGGLE_GROUP_STYLE_ID, type ToggleGroupHandle, type ToggleGroupItem, type ToggleGroupMultipleProps, type ToggleGroupProps, type ToggleGroupSingleProps, createToggleGroup, toggleGroupDef, toggleGroupVariants };
