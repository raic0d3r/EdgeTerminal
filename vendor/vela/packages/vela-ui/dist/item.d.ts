import { C as Child } from './h-Bl37qUis.js';
import { a as VariantProps, V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const itemDef: ComponentDef<"item", "root" | "content" | "meta" | "title" | "group" | "description" | "actions" | "media", "gap" | "radius">;
declare const itemVariants: VariantFn<{
    readonly variant: readonly ["default", "outline", "muted"];
    readonly size: readonly ["default", "sm"];
}>;
type ItemVariant = (typeof itemVariants.spec.variant)[number];
type ItemSize = (typeof itemVariants.spec.size)[number];
interface ItemProps extends VariantProps<typeof itemVariants> {
    /** The first line: text, or an element (a ticker with a chip after it). */
    title: string | Node;
    /** The muted line under the title. */
    description?: string | Node;
    /** Before the text: an icon id from the kit's registry, or an element (a logo, an
     *  avatar, a favorite star). */
    media?: string | Node;
    /** After the text, always shown: figures and badges (a price and its change). */
    meta?: Child;
    /** At the row's end: its buttons. */
    actions?: Child;
    /** Show the actions only while the row is hovered or holds focus (on touch screens they
     *  always show). The meta stays. */
    revealActions?: boolean;
    /** The current row (the open symbol, the highlighted result). */
    selected?: boolean;
    disabled?: boolean;
    /** Makes the row clickable: a click, Enter or Space runs it. */
    onSelect?: (e: MouseEvent | KeyboardEvent) => void;
    /** The row's role (default `button` when it has `onSelect` and no actions, its text being
     *  the button when it has actions); `option` in a listbox, where `selected` is
     *  `aria-selected`. */
    role?: string;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface ItemHandle {
    readonly el: HTMLElement;
    setSelected(selected: boolean): void;
    setDisabled(disabled: boolean): void;
    setTitle(title: string | Node): void;
    /** A new description; null removes it. */
    setDescription(description: string | Node | null): void;
    destroy(): void;
}
interface ItemGroupProps {
    /** The rows, as elements or as the handles `createItem` returns. */
    items?: ReadonlyArray<HTMLElement | ItemHandle>;
    /** A line between the rows, edge to edge (default: separate rounded rows). */
    separated?: boolean;
    /** The list's accessible name. */
    label?: string;
    /** The group's role: default `group` when it has a `label` (the name needs a role to be
     *  read), none otherwise; `listbox` for rows whose role is `option`. */
    role?: string;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface ItemGroupHandle {
    readonly el: HTMLElement;
    /** Replace the rows. */
    setItems(items: ReadonlyArray<HTMLElement | ItemHandle>): void;
    destroy(): void;
}
declare function createItem(props: ItemProps): ItemHandle;
/** Rows stacked as one list. */
declare function createItemGroup(props?: ItemGroupProps): ItemGroupHandle;

export { type ItemGroupHandle, type ItemGroupProps, type ItemHandle, type ItemProps, type ItemSize, type ItemVariant, createItem, createItemGroup, itemDef, itemVariants };
