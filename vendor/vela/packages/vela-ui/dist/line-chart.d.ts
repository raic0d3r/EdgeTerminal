import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const lineChartDef: ComponentDef<"line-chart", "root" | "line" | "area" | "label" | "dot" | "tip", "tip-radius" | "tip-shadow" | "tip-z" | "tip-bg" | "stroke-width">;
interface LinePoint {
    x: number;
    y: number;
}
interface LineChartProps {
    /** Axis label size in px (default 10). */
    axisFont?: number;
    /** The hover readout of a point. */
    format?: (p: LinePoint, index: number) => string | Node;
    /** The area fills down (or up) to this value (default 0). */
    baseline?: number;
    /** Label the x axis under the plot and the y axis beside it. */
    axes?: boolean;
    xFormat?: (x: number) => string;
    yFormat?: (y: number) => string;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface LineChartHandle {
    readonly el: HTMLElement;
    setData(points: readonly LinePoint[]): void;
    /** Show or drop the axis labels; dropped, the plot takes their room. */
    setAxes(on: boolean): void;
    destroy(): void;
}
declare function createLineChart(props?: LineChartProps): LineChartHandle;

export { type LineChartHandle, type LineChartProps, type LinePoint, createLineChart, lineChartDef };
