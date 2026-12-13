import { a as VariantProps, V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const tabsDef: ComponentDef<"tabs", "content" | "label" | "icon" | "trigger" | "description" | "list" | "count", "track-radius" | "trigger-radius" | "filled-radius" | "soft-radius" | "count-radius">;
declare const tabsVariants: VariantFn<{
    readonly variant: readonly ["default", "line", "filled", "soft", "nav"];
}>;
type TabsVariant = (typeof tabsVariants.spec.variant)[number];
interface TabItem {
    value: string;
    label: string;
    disabled?: boolean;
    /** Out of the strip for now (its content does not apply); the arrow keys skip it. */
    hidden?: boolean;
    /** Icon id from the kit's registry, before the label. */
    icon?: string;
    /** A count after the label (open orders, trades); null shows none. */
    count?: number | null;
    /** A second line under the label (a day strip's date under its weekday). */
    description?: string;
}
interface TabsProps extends VariantProps<typeof tabsVariants> {
    items: readonly TabItem[];
    /** The selected tab (default: the first available one). */
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    /** Default `horizontal` (`nav` reads best vertical). */
    orientation?: 'horizontal' | 'vertical';
    /** `automatic` (default): moving focus with the arrow keys selects. `manual`: Enter or
     *  Space selects the focused tab. */
    activationMode?: 'automatic' | 'manual';
    /** The text direction the arrow keys follow (default `ltr`). */
    dir?: 'ltr' | 'rtl';
    /** Extra class names on the list (the host's layout of the strip). */
    className?: string;
    /** Extra class names on every trigger. */
    triggerClassName?: string;
}
interface TabsHandle {
    readonly el: HTMLElement;
    /** The selected tab. */
    readonly value: string | null;
    /** Show a tab as selected without calling `onValueChange`. */
    setValue(value: string | null): void;
    setItems(items: readonly TabItem[]): void;
    /** Hide or show a tab. Hiding the selected tab selects the first available one (and
     *  calls `onValueChange`). */
    setHidden(value: string, hidden: boolean): void;
    /** A tab's count (null: none). */
    setCount(value: string, count: number | null): void;
    /** The trigger of a tab (null: unknown value). */
    trigger(value: string): HTMLButtonElement | null;
    /** Make `el` the panel of tab `value`: it gets the tabpanel role, its link to the trigger,
     *  and `hidden` while another tab is selected. */
    panel(value: string, el: HTMLElement): void;
    destroy(): void;
}
/** A tab a user can reach: neither disabled nor hidden. */
declare const tabAvailable: (item: TabItem) => boolean;
declare const TABS_STYLE_ID = "vela-ui-tabs";
declare const TABS_CSS: string;
declare function createTabs(props: TabsProps): TabsHandle;

export { TABS_CSS, TABS_STYLE_ID, type TabItem, type TabsHandle, type TabsProps, type TabsVariant, createTabs, tabAvailable, tabsDef, tabsVariants };
