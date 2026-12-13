import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import './t.js';

declare const aiReasoningDef: ComponentDef<"ai-reasoning", "root" | "content" | "body" | "label" | "icon" | "trigger" | "chevron", "radius">;
interface AiReasoningProps {
    /** The reasoning so far, as markdown. */
    text?: string;
    /** The reasoning is still arriving. */
    streaming?: boolean;
    /** Seconds the model thought. Without it, the time `streaming` stayed on is shown. */
    duration?: number;
    /** Open when created (default: open while streaming). */
    defaultOpen?: boolean;
    /** ms after the reasoning ends before the content closes on its own (default 1000);
     *  false leaves it open. */
    autoClose?: number | false;
    /** Opened or closed by the user. */
    onOpenChange?: (open: boolean) => void;
    i18n?: Translator | null;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface AiReasoningHandle {
    readonly el: HTMLElement;
    readonly open: boolean;
    readonly text: string;
    /** Open or close it without calling `onOpenChange`. */
    setOpen(open: boolean): void;
    setText(text: string): void;
    /** Add the reasoning that arrived. */
    append(delta: string): void;
    setStreaming(streaming: boolean): void;
    /** Seconds the model thought, when the host knows better than the clock. */
    setDuration(seconds: number): void;
    destroy(): void;
}
declare function createAiReasoning(props?: AiReasoningProps): AiReasoningHandle;

export { type AiReasoningHandle, type AiReasoningProps, aiReasoningDef, createAiReasoning };
