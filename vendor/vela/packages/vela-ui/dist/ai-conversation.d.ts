import { C as Child } from './h-Bl37qUis.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import { EmptyProps } from './empty.js';
import './t.js';

declare const aiConversationDef: ComponentDef<"ai-conversation", "root" | "viewport" | "content" | "empty", "max-width" | "gap" | "padding" | "scroll-shadow">;
interface AiConversationProps {
    /** The conversation's accessible name. */
    label?: string;
    /** What shows while there is no message: the props of an Empty, or an element. */
    empty?: EmptyProps | HTMLElement;
    /** How close to the end, in px, a reader who scrolls back down must come for the column to follow again (default 24). */
    threshold?: number;
    /** The column left its end, or returned to it. */
    onStickChange?: (atEnd: boolean) => void;
    i18n?: Translator | null;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface AiConversationHandle {
    readonly el: HTMLElement;
    /** The element that scrolls. */
    readonly viewport: HTMLElement;
    /** The column the messages go in. */
    readonly content: HTMLElement;
    /** Whether the column is following its end. */
    readonly atEnd: boolean;
    /** Add messages at the end. */
    append(...children: Child[]): void;
    /** Remove every message, releasing the controls inside them. */
    clear(): void;
    scrollToEnd(behavior?: ScrollBehavior): void;
    destroy(): void;
}
declare function createAiConversation(props?: AiConversationProps): AiConversationHandle;

export { type AiConversationHandle, type AiConversationProps, aiConversationDef, createAiConversation };
