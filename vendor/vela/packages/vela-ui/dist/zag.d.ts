import { spreadProps as spreadProps$1 } from '@zag-js/vanilla';
export { normalizeProps } from '@zag-js/vanilla';
import { Machine, MachineSchema, Service } from '@zag-js/core';

/**
 * Zag's `spreadProps`, without the style keys a part leaves unset. Zag's own spread removes
 * those from the element, which wipes what Zag writes there itself: from 1.47 a positioner's
 * style carries `zIndex: undefined` while the popper sets its z-index inline, so every
 * re-render dropped an open menu under the page. A key the part set and then clears is still
 * removed: that runs off the previous style.
 */
declare function spreadProps(...[node, attrs, machineId]: Parameters<typeof spreadProps$1>): ReturnType<typeof spreadProps$1>;
/** The MachineHandle for a given machine definition (package schemas aren't exported —
 *  infer them from the machine value: `HandleOf<typeof tooltip.machine>`). */
type HandleOf<M> = M extends Machine<infer T extends MachineSchema> ? MachineHandle<T> : never;
interface MachineHandle<T extends MachineSchema> {
    service: Service<T>;
    /** Re-run the view projection now (e.g. after external DOM swaps). */
    flush(): void;
    stop(): void;
}
/** Start a machine and keep `render(service)` in sync with every transition.
 *  `render` runs once immediately (initial projection) and on each machine notification. */
declare function runMachine<T extends MachineSchema>(machine: Machine<T>, props: Partial<T['props']> | (() => Partial<T['props']>), render: (service: Service<T>) => void): MachineHandle<T>;
/** Unique ids for machine instances (Zag keys its DOM lookups on them). */
declare function nextUid(prefix: string): string;

export { type HandleOf, type MachineHandle, nextUid, runMachine, spreadProps };
