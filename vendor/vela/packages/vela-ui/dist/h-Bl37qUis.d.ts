type Child = Node | string | number | null | undefined | false | readonly Child[];
type AttrValue = string | number | boolean | null | undefined;
interface ElementProps {
    className?: string;
    /** The part's `data-slot` (take it from the component's `defineComponent`). */
    slot?: string;
    /** `data-*` attributes (`{ icon: 'inline-start' }` → `data-icon="inline-start"`). `true`
     *  writes an empty value; `false`, `null` and `undefined` write nothing. */
    data?: Record<string, AttrValue>;
    /** Plain attributes, with the same value rules as `data`. */
    attrs?: Record<string, AttrValue>;
    style?: string;
    text?: string;
    on?: {
        [K in keyof HTMLElementEventMap]?: (e: HTMLElementEventMap[K]) => void;
    };
}
declare function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: ElementProps, ...children: Child[]): HTMLElementTagNameMap[K];
declare function append(el: Node, children: readonly Child[]): void;
/** Add a part to an element's slot, keeping the ones it has: a shell one component owns and
 *  another builds on carries both (`data-slot="popover-content select-content"`). */
declare function addSlot(el: Element, slot: string): void;

export { type Child as C, type ElementProps as E, addSlot as a, append as b, h };
