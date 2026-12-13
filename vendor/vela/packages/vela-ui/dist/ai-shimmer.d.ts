import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const aiShimmerDef: ComponentDef<"ai-shimmer", "root", "highlight" | "color">;
type AiShimmerTag = 'span' | 'p' | 'div' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
interface AiShimmerProps {
    text: string;
    /** The element it is (default `span`). */
    as?: AiShimmerTag;
    /** Seconds one crossing takes (default: about 2). */
    duration?: number;
    /** The highlight's half-width, in px per character of the text (default 2). */
    spread?: number;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface AiShimmerHandle {
    readonly el: HTMLElement;
    /** New text; the highlight's width follows its length. */
    setText(text: string): void;
    destroy(): void;
}
declare function createAiShimmer(props: AiShimmerProps): AiShimmerHandle;

export { type AiShimmerHandle, type AiShimmerProps, type AiShimmerTag, aiShimmerDef, createAiShimmer };
