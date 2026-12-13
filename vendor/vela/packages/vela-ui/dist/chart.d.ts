/** A round step for `range` in about `ticks` steps: 1, 2 or 5 times a power of ten. */
declare function niceStep(range: number, ticks: number): number;
/**
 * A value axis spanning `lo..hi` in about `count` round steps: its bounds widened to whole
 * steps, and its ticks from bound to bound with zero among them. One step serves both, so no
 * tick falls outside the plot.
 */
declare function valueAxis(lo: number, hi: number, count: number): {
    min: number;
    max: number;
    step: number;
    ticks: number[];
};
/** `1.2k`, `-3.4M`, `0.25`. */
declare function compactNumber(v: number): string;
declare function escapeXml(s: string): string;
/** Fill the tip with a readout and place it beside the point at (x, y), inside the box. */
declare function showTip(tip: HTMLElement, content: string | Node, box: {
    w: number;
    h: number;
}, x: number, y: number): void;
/** A chart's root (sized by its parent), its SVG and its tip, redrawn as the root resizes. */
declare function chartFrame(rootSlot: string, tipSlot: string, className: string | undefined, draw: () => void): {
    el: HTMLElement;
    svg: SVGSVGElement;
    tip: HTMLElement;
    disconnect(): void;
};

export { chartFrame, compactNumber, escapeXml, niceStep, showTip, valueAxis };
