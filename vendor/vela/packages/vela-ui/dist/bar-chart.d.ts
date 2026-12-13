import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const barChartDef: ComponentDef<"bar-chart", "root" | "label" | "marker" | "grid" | "bar" | "tip", "tip-radius" | "tip-shadow" | "tip-z" | "tip-bg">;
interface BarDatum {
    label: string;
    value: number;
    /** The bar's tone (default: by its sign). */
    tone?: 'profit' | 'loss' | 'muted';
}
interface BarChartProps {
    /** The hover readout of a bar. */
    format?: (d: BarDatum) => string | Node;
    /** Label every Nth bar under the axis (default: as many as fit). */
    labelEvery?: number;
    /** A value axis on the start side, with gridlines. */
    axes?: boolean;
    /** The value axis's title, written up its side. */
    axisTitle?: string;
    /** Slant the bar labels (long labels on many bars). */
    slantLabels?: boolean;
    yFormat?: (v: number) => string;
    /** What a bar's label reads under the axis (default: the label itself). */
    labelFormat?: (label: string) => string;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface BarChartHandle {
    readonly el: HTMLElement;
    /** `markers` are dashed vertical lines at fractional bar positions (0: the first bar's
     *  start edge), each in its own ink. */
    setData(data: readonly BarDatum[], markers?: ReadonlyArray<{
        at: number;
        color: string;
    }>): void;
    destroy(): void;
}
declare function createBarChart(props?: BarChartProps): BarChartHandle;

export { type BarChartHandle, type BarChartProps, type BarDatum, barChartDef, createBarChart };
