import { Token } from './t.js';

interface ComponentDef<N extends string, P extends string, S extends string> {
    readonly name: N;
    readonly parts: readonly P[];
    /** A part's `data-slot`: the bare name for `root`, `name-part` otherwise. */
    slot(part: P): string;
    /** Each setting as `var(--vela-<name>-<setting>, <default>)`, for the component's CSS. */
    readonly vars: {
        readonly [K in S]: string;
    };
}
declare function defineComponent<const N extends string, const P extends string, const S extends string = never>(def: {
    name: N;
    parts: readonly P[];
    settings?: {
        readonly [K in S]: Token | string;
    };
}): ComponentDef<N, P, S>;

export { type ComponentDef as C, defineComponent as d };
