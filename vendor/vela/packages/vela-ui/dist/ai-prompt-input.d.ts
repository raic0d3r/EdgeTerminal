import { C as Child } from './h-Bl37qUis.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import { AiAttachment } from './media.js';
import './t.js';

declare const aiPromptInputDef: ComponentDef<"ai-prompt-input", "root" | "footer" | "input" | "textarea" | "attachments" | "tools", "radius" | "max-height" | "focus-ring" | "background" | "min-height" | "submit-radius">;
/** Where a chat request stands: nothing in flight, sent and waiting for the first token,
 *  receiving the response, or failed. */
type AiChatStatus = 'ready' | 'submitted' | 'streaming' | 'error';
interface AiPromptFileOptions {
    /** The types taken: MIME types or extensions (`['image/*', '.pdf']`). Default: any. */
    accept?: string | string[];
    /** How many files a prompt holds (default 10). */
    maxFiles?: number;
    /** Bytes per file (default: no limit). */
    maxFileSize?: number;
}
interface AiPromptMessage {
    text: string;
    files: AiAttachment[];
}
interface AiPromptFileRejection {
    file: File;
    /** Why: `TOO_MANY_FILES`, `FILE_INVALID_TYPE`, `FILE_TOO_LARGE`… */
    errors: string[];
}
interface AiPromptInputProps {
    /** The text it starts with. */
    defaultValue?: string;
    placeholder?: string;
    status?: AiChatStatus;
    disabled?: boolean;
    /** File attachments; false turns them off (no button, no paste, no drop). */
    files?: AiPromptFileOptions | false;
    /** Controls at the footer's start, after the attach button: a model picker, a toggle. */
    tools?: Child;
    /** Sent with Enter or the send button. The text and files then clear; when the promise
     *  it returns rejects, they come back. */
    onSubmit?: (message: AiPromptMessage) => void | Promise<unknown>;
    /** A press on the send button while a response is on its way. */
    onStop?: () => void;
    onValueChange?: (value: string) => void;
    /** Files the options refused. */
    onFileReject?: (rejections: AiPromptFileRejection[]) => void;
    /** Submitted with a form under this name. */
    name?: string;
    i18n?: Translator | null;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface AiPromptInputHandle {
    readonly el: HTMLFormElement;
    readonly textarea: HTMLTextAreaElement;
    /** The element that holds the host's tools. */
    readonly tools: HTMLElement;
    readonly value: string;
    readonly status: AiChatStatus;
    /** The files attached and not sent yet. */
    readonly files: readonly AiAttachment[];
    /** New text, without calling `onValueChange`. */
    setValue(value: string): void;
    setStatus(status: AiChatStatus): void;
    setDisabled(disabled: boolean): void;
    /** Attach files as if the user had picked them (they go through the same checks). */
    addFiles(files: readonly File[]): void;
    /** Drop the text and the files. */
    clear(): void;
    focus(): void;
    /** Send what is written, as Enter does. */
    submit(): void;
    destroy(): void;
}
declare function createAiPromptInput(props?: AiPromptInputProps): AiPromptInputHandle;

export { type AiChatStatus, type AiPromptFileOptions, type AiPromptFileRejection, type AiPromptInputHandle, type AiPromptInputProps, type AiPromptMessage, aiPromptInputDef, createAiPromptInput };
