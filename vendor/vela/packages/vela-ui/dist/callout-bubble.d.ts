import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { PlacementProps } from './placement.js';
import { ChartTheme } from './tokens.js';
import { PopoverBoundary } from './popover.js';
import './t.js';

/** One block of a deployed callout panel — plain text, or a button running a caller action. */
type CalloutPanelItem = {
    type: 'text';
    text: string;
} | {
    type: 'button';
    label: string;
    /** Emphasized (selection-colored) button — the panel's main action. */
    primary?: boolean;
    /** Close the panel after `run` (default true — an action answers the panel). */
    close?: boolean;
    run(): void;
};
/** The deployed panel: an optional heading over ordered text/button blocks. */
interface CalloutPanel {
    title?: string;
    items: CalloutPanelItem[];
}
/** What dresses the bubble itself (the panel is what the click deploys). */
interface CalloutBubbleSpec {
    /** Icon id in the icon registry (`registerIcon`), centered in the bubble. */
    icon: string;
    /** Bubble fill — any CSS color, token expressions included. */
    background: string;
    /** Icon ink (default: `currentColor` inherited from the slot). */
    color?: string;
    /** Accessible name. Callers typically show the same text in their own tooltip. */
    label: string;
    /** Deployed panel — presence makes the bubble clickable. */
    panel?: CalloutPanel;
}
/** Whether activating a panel button also closes the panel (defaults to yes). */
declare function closesPanel(item: Extract<CalloutPanelItem, {
    type: 'button';
}>): boolean;
/** A panel row as the view lays it out: one text block, or a run of adjacent buttons. */
type CalloutPanelRow = {
    type: 'text';
    text: string;
} | {
    type: 'buttons';
    buttons: Array<Extract<CalloutPanelItem, {
        type: 'button';
    }>>;
};
/**
 * Group a panel's ordered items into layout rows: consecutive buttons share one row
 * (the common "text above, actions below" shape falls out naturally), text blocks
 * stand alone. Pure — unit-tested apart from the DOM.
 */
declare function calloutPanelRows(items: CalloutPanelItem[]): CalloutPanelRow[];
declare const calloutBubbleDef: ComponentDef<"callout-bubble", "root" | "button" | "title" | "text" | "actions" | "panel", "panel-radius" | "button-radius">;
/** The panel opens where the placement props say (default below and start-aligned, 6px away,
 *  flipping above near the bottom edge). */
interface CalloutBubbleOptions extends CalloutBubbleSpec, PlacementProps {
    /** Bubble diameter in px (default 16; the icon renders 4px smaller). */
    size?: number;
    /** Where the deployed panel portals (default: the document body). Pass the chart
     *  or widget root so the panel lives inside the host's DOM. */
    host?: HTMLElement;
    /** Live theme, for a panel deployed OUTSIDE a `.vela-ui` token host (renderer
     *  chrome on a bare chart passes its theme getter; widget chrome may omit it). */
    theme?: () => ChartTheme;
    /** @deprecated Use `collisionBoundary`. */
    boundary?: PopoverBoundary;
}
type CalloutBubbleProps = CalloutBubbleOptions;
declare const CALLOUT_STYLE_ID = "vela-ui-callout-bubble";
declare const CALLOUT_CSS: string;
/** A part of the deployed panel, as {@link calloutPart} gives it. */
type CalloutPanelPart = Exclude<(typeof calloutBubbleDef.parts)[number], 'root'>;
/** Make `el` a part of a deployed panel, with the panel's look: for a panel built without a
 *  bubble, such as a chart's timeline-mark popup. Returns `el`. */
declare function calloutPart<E extends HTMLElement>(el: E, part: CalloutPanelPart): E;
declare class CalloutBubble {
    readonly el: HTMLElement;
    private spec;
    private readonly size;
    private readonly host;
    private readonly theme;
    private readonly placement;
    private pop;
    constructor(opts: CalloutBubbleOptions);
    /** Re-dress the bubble (a status change: new icon, tint, label, panel). */
    set(spec: Partial<CalloutBubbleSpec>): void;
    /** Whether the deployed panel is currently open. */
    get open(): boolean;
    /** Close the deployed panel, if any. The bubble itself stays. */
    hidePanel(): void;
    destroy(): void;
    private dress;
    private toggle;
    private buildPanel;
}
declare function createCalloutBubble(props: CalloutBubbleProps): CalloutBubble;

export { CALLOUT_CSS, CALLOUT_STYLE_ID, CalloutBubble, type CalloutBubbleOptions, type CalloutBubbleProps, type CalloutBubbleSpec, type CalloutPanel, type CalloutPanelItem, type CalloutPanelPart, type CalloutPanelRow, calloutBubbleDef, calloutPanelRows, calloutPart, closesPanel, createCalloutBubble };
