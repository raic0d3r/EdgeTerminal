import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import './t.js';

declare const aiToolDef: ComponentDef<"ai-tool", "root" | "content" | "body" | "label" | "section" | "icon" | "error" | "name" | "trigger" | "status" | "chevron", "radius" | "status-radius">;
type AiToolState = 'pending' | 'running' | 'completed' | 'error';
interface AiToolProps {
    /** The tool's name, or a title for the call. */
    name: string;
    /** Where the call stands (default `pending`). */
    state?: AiToolState;
    /** What the tool was called with: data shows as JSON, a string as written (arguments
     *  that are still streaming). */
    input?: unknown;
    /** What it returned: data shows as JSON, a string as text, an element as it is. */
    output?: unknown;
    /** Why it failed. */
    error?: string;
    /** Icon id from the kit's registry (default a wrench). */
    icon?: string;
    /** Open when created (default closed). */
    defaultOpen?: boolean;
    /** Opened or closed by the user. */
    onOpenChange?: (open: boolean) => void;
    i18n?: Translator | null;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface AiToolHandle {
    readonly el: HTMLElement;
    readonly open: boolean;
    readonly state: AiToolState;
    /** Open or close it without calling `onOpenChange`. */
    setOpen(open: boolean): void;
    setState(state: AiToolState): void;
    setName(name: string): void;
    setInput(input: unknown): void;
    /** The result; it moves a `pending` or `running` call to `completed`. */
    setOutput(output: unknown): void;
    /** The failure; it moves the call to `error`. Null clears it. */
    setError(error: string | null): void;
    destroy(): void;
}
declare function createAiTool(props: AiToolProps): AiToolHandle;

export { type AiToolHandle, type AiToolProps, type AiToolState, aiToolDef, createAiTool };
