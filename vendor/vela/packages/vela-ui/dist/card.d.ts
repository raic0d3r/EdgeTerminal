import { C as Child } from './h-Bl37qUis.js';
import { a as VariantProps, V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const cardDef: ComponentDef<"card", "root" | "content" | "footer" | "header" | "title" | "action" | "trigger" | "heading" | "description" | "eyebrow", "gap" | "padding" | "border" | "radius" | "background" | "padding-sm" | "gap-sm" | "inset-background">;
declare const cardVariants: VariantFn<{
    readonly variant: readonly ["default", "inset"];
    readonly size: readonly ["default", "sm"];
}>;
type CardVariant = (typeof cardVariants.spec.variant)[number];
type CardSize = (typeof cardVariants.spec.size)[number];
interface CardProps extends VariantProps<typeof cardVariants> {
    /** Small capitals over the title: what kind of card it is ("Market pulse"). */
    eyebrow?: string | Node;
    /** The heading: text, or an element (a name with a badge after it). */
    title?: string | Node;
    /** The muted line under the title. */
    description?: string | Node;
    /** At the header's end: its buttons, a toggle group. */
    action?: Child;
    /** The body. More can be appended to the handle's `content` later. */
    content?: Child;
    /** Under the body, past a line: notes, a source, a time. */
    footer?: Child;
    /** The title's heading level (default 3). */
    headingLevel?: 2 | 3 | 4 | 5 | 6;
    /** The current card (the one a detail view shows). */
    selected?: boolean;
    disabled?: boolean;
    /** Makes the card clickable: a click on it, or Enter or Space on its title, runs it. */
    onSelect?: (e: MouseEvent | KeyboardEvent) => void;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface CardHandle {
    readonly el: HTMLElement;
    /** The body: append the card's content here. */
    readonly content: HTMLElement;
    /** A new title; null removes it. */
    setTitle(title: string | Node | null): void;
    /** A new description; null removes it. */
    setDescription(description: string | Node | null): void;
    /** A new footer; null removes it. */
    setFooter(footer: Child | null): void;
    setSelected(selected: boolean): void;
    setDisabled(disabled: boolean): void;
    destroy(): void;
}
declare function createCard(props?: CardProps): CardHandle;

export { type CardHandle, type CardProps, type CardSize, type CardVariant, cardDef, cardVariants, createCard };
