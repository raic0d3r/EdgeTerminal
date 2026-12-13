import { a as VariantProps, V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import { AiCodeHighlighter } from './ai-code-block.js';
import './t.js';

declare const aiResponseDef: ComponentDef<"ai-response", "root" | "code" | "link" | "table" | "image" | "check" | "heading" | "item" | "list" | "paragraph" | "quote" | "rule" | "table-wrap" | "cell", "gap" | "font-size" | "font-mono" | "line-height" | "code-radius" | "table-radius">;
declare const aiResponseVariants: VariantFn<{
    readonly tone: readonly ["default", "muted"];
    readonly size: readonly ["md", "sm"];
}>;
interface AiResponseProps extends VariantProps<typeof aiResponseVariants> {
    /** The markdown to start with. */
    text?: string;
    /** The text is still arriving (see the file's note). */
    streaming?: boolean;
    /** Show the images a response embeds. Off by default: an image address is fetched as
     *  soon as it renders, which a response can use to send data out. */
    images?: boolean;
    /** Highlights fenced code (see AiCodeBlock). */
    highlight?: AiCodeHighlighter;
    /** A press on a link; call `preventDefault` to handle it yourself. */
    onLinkClick?: (href: string, e: MouseEvent) => void;
    i18n?: Translator | null;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface AiResponseHandle {
    readonly el: HTMLElement;
    /** The markdown shown, as received. */
    readonly text: string;
    /** Replace the text. */
    setText(text: string): void;
    /** Add the text that arrived. Renders on the next frame; `flush` renders now. */
    append(delta: string): void;
    setStreaming(streaming: boolean): void;
    flush(): void;
    destroy(): void;
}
declare function createAiResponse(props?: AiResponseProps): AiResponseHandle;

export { type AiResponseHandle, type AiResponseProps, aiResponseDef, aiResponseVariants, createAiResponse };
