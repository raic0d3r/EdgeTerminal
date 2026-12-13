import { V as VariantFn, a as VariantProps } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const figureDef: ComponentDef<"figure", "root" | "label" | "sub" | "value", never>;
declare const figureVariants: VariantFn<{
    readonly tone: readonly ["neutral", "profit", "loss"];
}>;
type FigureTone = (typeof figureVariants.spec.tone)[number];
interface FigureProps extends VariantProps<typeof figureVariants> {
    label: string;
    /** The figure (default `—`). */
    value?: string;
    /** A line under the figure (a count, a percentage). */
    sub?: string;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface FigureHandle {
    readonly el: HTMLElement;
    /** A new figure, its tone and its line (`null` hides the line). */
    set(value: string, tone?: FigureTone, sub?: string | null): void;
    destroy(): void;
}
/** The tone of a signed figure: a gain, a loss, or neither. */
declare function toneOf(n: number): FigureTone;
declare function createFigure(props: FigureProps): FigureHandle;

export { type FigureHandle, type FigureProps, type FigureTone, createFigure, figureDef, figureVariants, toneOf };
