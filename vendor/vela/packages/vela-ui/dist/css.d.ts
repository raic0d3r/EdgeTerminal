export { LAYER_ORDER, injectLayerOrder } from './styles.js';
import './color.js';

/** Joins a template into its CSS text. Interpolations are tokens (`t.*`) and component
 *  settings, which print as `var(--vela-…)`. */
declare function css(strings: TemplateStringsArray, ...values: unknown[]): string;
/** Whether a CSS text was written with the {@link css} tag, or accepted as if it were. */
declare function isWrittenCss(text: string): boolean;
/** Accept a CSS text from data as if code wrote it (a host's explicit `allowCss`). */
declare function acceptCss(text: string): void;
/** A component's stylesheet: call the result with the root it renders in, at creation, never
 *  at import (a component nobody creates injects nothing). Its rules apply inside kit hosts,
 *  their floating layers and themed hosts only: the page's own elements may carry the same
 *  part names. */
declare function defineStyles(id: string, text: string): (root?: Document | ShadowRoot) => void;

export { acceptCss, css, defineStyles, isWrittenCss };
