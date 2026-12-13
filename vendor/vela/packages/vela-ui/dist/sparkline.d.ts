import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const sparklineDef: ComponentDef<"sparkline", "root" | "line" | "area" | "baseline", "stroke-width">;
interface SparklineProps {
    values: readonly number[];
    /** px (default 56 × 20). */
    width?: number;
    height?: number;
    /** A soft area under the line. */
    area?: boolean;
    /** A dotted line at this value; the tone compares the last value with it. */
    baseline?: number | null;
}
interface SparklineHandle {
    readonly el: SVGSVGElement;
    setValues(values: readonly number[], baseline?: number | null): void;
    destroy(): void;
}
declare function createSparkline(props: SparklineProps): SparklineHandle;

export { type SparklineHandle, type SparklineProps, createSparkline, sparklineDef };
