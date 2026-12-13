import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { PlacementProps } from './placement.js';
import * as tooltip from '@zag-js/tooltip';
import './t.js';

interface TooltipControllerOptions extends PlacementProps {
    /** @deprecated Use `side` and `align`. */
    placement?: tooltip.Placement;
    /** ms before opening on hover (default 0 — the reference tooltips are instant). */
    openDelay?: number;
    closeDelay?: number;
    /** Keep open while the pointer is over the content (rich tooltips). */
    interactive?: boolean;
    /** Share the trigger's DOM id with other machines composed on the SAME element
     *  (each Zag machine otherwise stamps its own id — last one wins and breaks the rest). */
    triggerId?: string;
}
type TooltipService = tooltip.Service;
type TooltipApi = tooltip.Api;
interface TooltipController {
    machine: typeof tooltip.machine;
    props: Partial<tooltip.Props>;
    connect(service: TooltipService): TooltipApi;
}
/** Zag's tooltip machine with the options mapped onto it, for any view layer. */
declare function tooltipController(opts?: TooltipControllerOptions): TooltipController;
declare const tooltipDef: ComponentDef<"tooltip", "content" | "positioner", "radius">;
interface TooltipOptions extends TooltipControllerOptions {
    content: string | Node | (() => Node);
    host?: HTMLElement;
}
interface TooltipProps extends TooltipOptions {
    trigger: HTMLElement;
}
declare class Tooltip {
    private readonly positioner;
    private readonly content;
    private readonly handle;
    private readonly trigger;
    private readonly release;
    constructor(trigger: HTMLElement, opts: TooltipOptions);
    setContent(content: string | Node | (() => Node)): void;
    destroy(): void;
}
declare function createTooltip(props: TooltipProps): Tooltip;

export { Tooltip, type TooltipApi, type TooltipController, type TooltipControllerOptions, type TooltipOptions, type TooltipProps, type TooltipService, createTooltip, tooltipController, tooltipDef };
