import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import './t.js';

declare const aiCodeBlockDef: ComponentDef<"ai-code-block", "root" | "body" | "code" | "header" | "language", "radius" | "font-size" | "font-mono" | "max-height">;
/** The highlighted nodes of `code`, or nothing to show it as plain text. */
type AiCodeHighlighter = (code: string, language: string) => Node | null | undefined;
interface AiCodeBlockProps {
    code: string;
    /** The language's name, shown in the header and handed to `highlight`. */
    language?: string;
    /** The copy button (default true). */
    copy?: boolean;
    highlight?: AiCodeHighlighter;
    /** A press on the copy button copied the code. */
    onCopy?: (code: string) => void;
    i18n?: Translator | null;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface AiCodeBlockHandle {
    readonly el: HTMLElement;
    readonly code: string;
    /** New code, and a new language when given: a block that is still streaming grows in
     *  place, keeping its scroll position. */
    setCode(code: string, language?: string): void;
    destroy(): void;
}
declare function createAiCodeBlock(props: AiCodeBlockProps): AiCodeBlockHandle;

export { type AiCodeBlockHandle, type AiCodeBlockProps, type AiCodeHighlighter, aiCodeBlockDef, createAiCodeBlock };
