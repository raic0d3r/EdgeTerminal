import { a as VariantProps, V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const collapsibleDef: ComponentDef<"collapsible", "root" | "content" | "title" | "icon" | "trigger" | "chevron" | "count", "radius" | "trigger-height">;
declare const collapsibleVariants: VariantFn<{
    readonly variant: readonly ["default", "label"];
}>;
type CollapsibleVariant = (typeof collapsibleVariants.spec.variant)[number];
interface CollapsibleProps extends VariantProps<typeof collapsibleVariants> {
    /** The header's text. Without `trigger`, the collapsible draws its header with it. */
    title?: string;
    /** After the title, muted: a count, a total. Null shows none. */
    count?: string | number | null;
    /** Icon id from the kit's registry, before the title. */
    icon?: string;
    /** A host element that toggles the content instead of the header (a row's chevron
     *  button): it gets `aria-expanded`, `aria-controls` and `data-state`, and a click on it
     *  toggles. The root then holds only the content. */
    trigger?: HTMLElement;
    /** The content, or a function that fills the content element. */
    content?: Node | ((content: HTMLElement) => void);
    /** Open when created (default closed). */
    defaultOpen?: boolean;
    /** Opened or closed by the user. */
    onOpenChange?: (open: boolean) => void;
    disabled?: boolean;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface CollapsibleHandle {
    readonly el: HTMLElement;
    /** What toggles it: its header, or the host's `trigger`. */
    readonly trigger: HTMLElement;
    /** The element that holds the content. */
    readonly content: HTMLElement;
    readonly open: boolean;
    /** Open or close it without calling `onOpenChange`. */
    setOpen(open: boolean): void;
    /** A new header text (its own header only). */
    setTitle(title: string): void;
    /** A new count (its own header only); null hides it. */
    setCount(count: string | number | null): void;
    setDisabled(disabled: boolean): void;
    destroy(): void;
}
declare function createCollapsible(props?: CollapsibleProps): CollapsibleHandle;

export { type CollapsibleHandle, type CollapsibleProps, type CollapsibleVariant, collapsibleDef, collapsibleVariants, createCollapsible };
