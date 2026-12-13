import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const donutDef: ComponentDef<"donut", "root" | "caption" | "figure" | "label" | "legend" | "track" | "value" | "item" | "swatch" | "ring" | "segment", "swatch-radius">;
interface DonutSegment {
    value: number;
    label: string;
    /** The segment's ink: a token's `var()` (`t.profit.var`) or a color. */
    color: string;
}
interface DonutProps {
    segments: readonly DonutSegment[];
    /** The figure in the middle. */
    center: string;
    /** A line under the figure. */
    caption?: string;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface DonutHandle {
    readonly el: HTMLElement;
    set(segments: readonly DonutSegment[], center: string, caption?: string): void;
    destroy(): void;
}
declare function createDonut(props: DonutProps): DonutHandle;

export { type DonutHandle, type DonutProps, type DonutSegment, createDonut, donutDef };
