import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import './t.js';

declare const aiSourcesDef: ComponentDef<"ai-sources", "root" | "content" | "label" | "title" | "icon" | "trigger" | "host" | "item" | "list" | "chevron", "radius">;
interface AiSource {
    url: string;
    /** The page's title (default: the address). */
    title?: string;
}
interface AiSourcesProps {
    sources: readonly AiSource[];
    /** The header's text (default "Used N sources"). */
    label?: string;
    /** Open when created (default closed). */
    defaultOpen?: boolean;
    /** Opened or closed by the user. */
    onOpenChange?: (open: boolean) => void;
    /** A press on a source; call `preventDefault` to handle it yourself. */
    onSelect?: (source: AiSource, e: MouseEvent) => void;
    i18n?: Translator | null;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface AiSourcesHandle {
    readonly el: HTMLElement;
    readonly open: boolean;
    /** Open or close it without calling `onOpenChange`. */
    setOpen(open: boolean): void;
    setSources(sources: readonly AiSource[]): void;
    destroy(): void;
}
declare function createAiSources(props: AiSourcesProps): AiSourcesHandle;

export { type AiSource, type AiSourcesHandle, type AiSourcesProps, aiSourcesDef, createAiSources };
