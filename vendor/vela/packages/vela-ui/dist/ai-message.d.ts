import { C as Child } from './h-Bl37qUis.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const aiMessageDef: ComponentDef<"ai-message", "root" | "content" | "attachments" | "actions", "gap" | "bubble-radius" | "bubble-background" | "bubble-max-width">;
type AiMessageRole = 'user' | 'assistant' | 'system';
interface AiMessageProps {
    from: AiMessageRole;
    /** What the message holds: text, or the components of the turn. */
    content?: Child;
    /** Above the content: the files sent with the message (an AiAttachments). */
    attachments?: Child;
    /** Below the content: its buttons (an AiActions). */
    actions?: Child;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface AiMessageHandle {
    readonly el: HTMLElement;
    /** The element that holds the content, to add the parts of a turn as they arrive. */
    readonly content: HTMLElement;
    /** Add to the content. */
    append(...children: Child[]): void;
    /** Replace the actions row; null removes it. */
    setActions(actions: Child | null): void;
    /** Replace the attachments; null removes them. */
    setAttachments(attachments: Child | null): void;
    /** Release every control inside the message, and remove it. */
    destroy(): void;
}
declare function createAiMessage(props: AiMessageProps): AiMessageHandle;

export { type AiMessageHandle, type AiMessageProps, type AiMessageRole, aiMessageDef, createAiMessage };
