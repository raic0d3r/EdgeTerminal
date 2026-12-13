export { withAlpha } from './color.js';

/** The kit's scrollbar on `selector`, for a scroller outside a kit host (inside one, every
 *  scroller already has it). `width` overrides the `--vela-scroll-size` token, in px. */
declare function overlayScrollbarCss(selector: string, width?: number): string;
/** Focus ring shared by typeable fields (combo inputs, textareas). */
declare const FIELD_FOCUS_CSS = "outline:none;transition:border-color .12s ease,box-shadow .12s ease;";
declare const FIELD_FOCUS_RING = "border-color:var(--vela-focus);box-shadow:0 0 0 3px var(--vela-focus-soft);";
/** The kit's cascade layers, lowest first. Declared before any layered sheet, so a host's
 *  own unlayered CSS beats every one of them without `!important`. */
declare const LAYER_ORDER = "@layer vela.theme, vela.ui, vela.chrome, vela.pro, vela.custom;";
/**
 * Declare the layer order in a root, ahead of every Vela sheet already there: a layer's rank
 * is its first appearance. It goes before the first `vela…` sheet rather than first in the
 * head, so layers a host declared earlier (a framework's base styles) stay below Vela's.
 */
declare function injectLayerOrder(root?: Document | ShadowRoot): void;
/** Inject a stylesheet once per root (document or shadow root). Idempotent by id; returns
 *  the sheet's element. */
declare function injectStyles(id: string, css: string, root?: Document | ShadowRoot): HTMLStyleElement | null;

export { FIELD_FOCUS_CSS, FIELD_FOCUS_RING, LAYER_ORDER, injectLayerOrder, injectStyles, overlayScrollbarCss };
