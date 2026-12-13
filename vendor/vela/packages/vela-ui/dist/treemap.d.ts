import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import './t.js';

declare const treemapDef: ComponentDef<"treemap", "root" | "legend" | "map" | "group" | "tip" | "crumbs" | "crumb" | "group-name" | "group-value" | "tile" | "tile-label" | "tile-value" | "legend-bar", "up" | "down" | "radius" | "tip-radius" | "tip-shadow" | "tip-z" | "tip-bg" | "tile-bg" | "tint-min" | "tint-max" | "hover-z">;
interface TreemapItem {
    /** Stable across updates: a tile keeps its element by id. */
    id: string;
    label: string;
    /** The tile's share of the area (default 1, equal tiles); zero or less leaves it out. A
     *  group's share is the sum of its items'. */
    weight?: number;
    /** What the tile is tinted by and shows; null while it is unknown. */
    value?: number | null;
    /** The tile's ink instead of its value's tone: a token's `var()` (`t.accent.var`) or a color. */
    color?: string;
    /** The group's items: the item becomes a group. */
    children?: readonly TreemapItem[];
}
/** How a group's header sums up its items' values, or a function of them. */
type TreemapGroupValue = 'median' | 'mean' | 'sum' | 'none' | ((values: readonly number[], group: TreemapItem) => number | null);
interface TreemapProps {
    items?: readonly TreemapItem[];
    /** The size of a value whose tint is full. Default: the largest one on the map. */
    domain?: number;
    /** A value as the tiles, the headers, the readout and the legend write it. Default: signed,
     *  two decimals. */
    format?: (value: number) => string;
    /** A group header's figure (default the median of its items' values). */
    groupValue?: TreemapGroupValue;
    /** The readout beside a hovered or focused tile, or `false` for none. Default: its label,
     *  value and groups. */
    tip?: ((item: TreemapItem, path: readonly TreemapItem[]) => string | Node) | false;
    /** A tile's click, Enter or Space. `path` lists its groups, outermost first. */
    onSelect?: (item: TreemapItem, path: readonly TreemapItem[]) => void;
    /** The id of the tile drawn as selected. */
    selected?: string | null;
    /** Group headers zoom into their group, and a breadcrumb above the map leads back. */
    drill?: boolean;
    /** A zoom changed: `path` is the zoomed group's path (empty at the top). */
    onDrill?: (path: readonly TreemapItem[]) => void;
    /** The breadcrumb's first entry (default "All"). */
    rootLabel?: string;
    /** A scale under the map, from the negative to the positive domain. */
    legend?: boolean;
    /** Space between tiles, in pixels (default 3). */
    gap?: number;
    /** The map's accessible name. */
    label?: string;
    /** The translator of the treemap's own words. Default: the kit build's, else English. */
    i18n?: Translator | null;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface TreemapHandle {
    readonly el: HTMLElement;
    /** New items: lays the map out again. A zoom stays on its group while the group exists. */
    setData(items: readonly TreemapItem[]): void;
    /** New values by id: repaints the tints, figures and readout without a new layout. */
    setValues(values: ReadonlyMap<string, number | null> | Readonly<Record<string, number | null>>): void;
    setSelected(id: string | null): void;
    /** Zoom into a group by id, or back to the top with null. */
    drillTo(id: string | null): void;
    destroy(): void;
}
interface TreemapRect {
    x: number;
    y: number;
    w: number;
    h: number;
}
/** Lay weighted items into `bounds` as tiles close to square (the squarified layout): areas
 *  follow the weights and fill the bounds exactly, heaviest first. Items weighing nothing are
 *  left out. */
declare function squarify<T extends {
    weight: number;
}>(items: readonly T[], bounds: TreemapRect): Array<T & TreemapRect>;
declare function createTreemap(props?: TreemapProps): TreemapHandle;

export { type TreemapGroupValue, type TreemapHandle, type TreemapItem, type TreemapProps, type TreemapRect, createTreemap, squarify, treemapDef };
