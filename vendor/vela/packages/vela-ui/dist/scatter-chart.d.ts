import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const scatterChartDef: ComponentDef<"scatter-chart", "root" | "focus" | "label" | "grid" | "tip" | "point" | "trend", "tip-radius" | "tip-shadow" | "tip-z" | "tip-bg">;
interface ScatterPoint {
    x: number;
    y: number;
    /** The dot's ink: a token's `var()` (`t.profit.var`) or a color. */
    color: string;
}
interface ScatterChartProps {
    /** Written under the x axis. */
    xTitle?: string;
    /** Written up the y axis. */
    yTitle?: string;
    /** The hover readout of a point. */
    format?: (p: ScatterPoint, index: number) => string | Node;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface ScatterChartHandle {
    readonly el: HTMLElement;
    /** `trend` is drawn as a dashed line through its points (the ends of a fitted line). */
    setData(points: readonly ScatterPoint[], trend?: ReadonlyArray<{
        x: number;
        y: number;
    }>): void;
    destroy(): void;
}
declare function createScatterChart(props?: ScatterChartProps): ScatterChartHandle;

export { type ScatterChartHandle, type ScatterChartProps, type ScatterPoint, createScatterChart, scatterChartDef };
