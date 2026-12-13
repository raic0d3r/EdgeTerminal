import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import './t.js';

declare const aiLoaderDef: ComponentDef<"ai-loader", "root" | "dot", "gap" | "size" | "color">;
interface AiLoaderProps {
    /** The accessible name (default "Loading"). */
    label?: string;
    i18n?: Translator | null;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface AiLoaderHandle {
    readonly el: HTMLElement;
    destroy(): void;
}
declare function createAiLoader(props?: AiLoaderProps): AiLoaderHandle;

export { type AiLoaderHandle, type AiLoaderProps, aiLoaderDef, createAiLoader };
