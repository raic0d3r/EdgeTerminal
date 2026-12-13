import { a as VariantProps, V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import { AiAttachment } from './media.js';
import './t.js';

declare const aiAttachmentsDef: ComponentDef<"ai-attachments", "root" | "meta" | "image" | "name" | "info" | "item" | "preview" | "card-image", "gap" | "radius" | "tile-size">;
declare const aiAttachmentsVariants: VariantFn<{
    readonly variant: readonly ["grid", "inline", "list"];
}>;
type AiAttachmentsVariant = (typeof aiAttachmentsVariants.spec.variant)[number];
interface AiAttachmentsProps extends VariantProps<typeof aiAttachmentsVariants> {
    items: readonly AiAttachment[];
    /** Gives each attachment a remove button; the host then drops it from `items`. */
    onRemove?: (attachment: AiAttachment) => void;
    /** A press on an attachment (open it, preview it). */
    onSelect?: (attachment: AiAttachment, e: MouseEvent) => void;
    /** The hover card of the `inline` chips (default true). */
    hoverCard?: boolean;
    /** The list's accessible name. */
    label?: string;
    i18n?: Translator | null;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface AiAttachmentsHandle {
    readonly el: HTMLElement;
    setItems(items: readonly AiAttachment[]): void;
    destroy(): void;
}
declare function createAiAttachments(props: AiAttachmentsProps): AiAttachmentsHandle;

export { AiAttachment, type AiAttachmentsHandle, type AiAttachmentsProps, type AiAttachmentsVariant, aiAttachmentsDef, aiAttachmentsVariants, createAiAttachments };
