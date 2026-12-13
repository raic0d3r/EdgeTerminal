import { aiActionsDef } from './ai-actions.js';
import { aiAttachmentsDef } from './ai-attachments.js';
import { aiCodeBlockDef } from './ai-code-block.js';
import { aiConversationDef } from './ai-conversation.js';
import { aiLoaderDef } from './ai-loader.js';
import { aiMessageDef } from './ai-message.js';
import { aiModelSelectorDef } from './ai-model-selector.js';
import { aiPromptInputDef } from './ai-prompt-input.js';
import { aiReasoningDef } from './ai-reasoning.js';
import { aiResponseDef } from './ai-response.js';
import { aiShimmerDef } from './ai-shimmer.js';
import { aiSourcesDef } from './ai-sources.js';
import { aiSuggestionsDef } from './ai-suggestions.js';
import { aiToolDef } from './ai-tool.js';
import { badgeDef } from './badge.js';
import { barChartDef } from './bar-chart.js';
import { buttonDef } from './button.js';
import { calloutBubbleDef } from './callout-bubble.js';
import { cardDef } from './card.js';
import { colorPickerDef } from './color-picker.js';
import { dataTableDef } from './data-table.js';
import { datePickerDef } from './date-picker.js';
import { dialogDef } from './dialog.js';
import { donutDef } from './donut.js';
import { drawerDef } from './drawer.js';
import { emptyDef } from './empty.js';
import { fieldDef } from './field.js';
import { glyphSelectDef } from './glyph-select.js';
import { hoverCardDef } from './hover-card.js';
import { kbdDef } from './kbd.js';
import { lineChartDef } from './line-chart.js';
import { dropdownMenuDef } from './dropdown-menu.js';
import { numberInputDef } from './number-input.js';
import { popoverDef } from './popover.js';
import { scatterChartDef } from './scatter-chart.js';
import { selectDef } from './select.js';
import { sparklineDef } from './sparkline.js';
import { figureDef } from './figure.js';
import { checkboxDef } from './checkbox.js';
import { collapsibleDef } from './collapsible.js';
import { tabsDef } from './tabs.js';
import { textAreaDef } from './text-area.js';
import { inputDef } from './input.js';
import { inputGroupDef } from './input-group.js';
import { itemDef } from './item.js';
import { monthGridDef } from './month-grid.js';
import { sliderDef } from './slider.js';
import { sortButtonDef } from './sort-button.js';
import { switchDef } from './switch.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { toggleGroupDef } from './toggle-group.js';
import { tooltipDef } from './tooltip.js';
import { treemapDef } from './treemap.js';
import { ChartTheme } from './tokens.js';
import { Translator } from './i18n.js';

declare const toastDef: ComponentDef<"toast", "root" | "content" | "title" | "icon" | "cancel" | "close" | "action" | "description" | "item" | "list", "border" | "shadow" | "error" | "info" | "radius" | "width" | "background" | "foreground" | "description-color" | "success" | "warning">;
type ToastType = 'default' | 'success' | 'info' | 'warning' | 'error' | 'loading';
type ToasterPosition = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
type SwipeDirection = 'top' | 'right' | 'bottom' | 'left';
type ToastId = string | number;
/** Text, an element, or a function returning either (read when the toast renders). */
type ToastContent = string | Node | (() => string | Node);
interface ToastAction {
    label: string;
    /** Runs on a press. The toast then closes, unless the handler calls `preventDefault()`. */
    onClick: (event: MouseEvent) => void;
}
/** A toast's options: the second argument of `toast()`. */
interface ExternalToast {
    /** Reuse an id to update that toast in place (a loading toast turned into its result). */
    id?: ToastId;
    /** The muted line under the title. */
    description?: ToastContent;
    /** An icon id from the registry or an element; null hides the kind's icon. */
    icon?: string | Node | null;
    /** How long it stays, in milliseconds (default the toaster's). `Infinity` keeps it until dismissed. */
    duration?: number;
    /** A button at the end: a label and a handler, or an element. */
    action?: ToastAction | Node;
    /** A muted button before the action; a press runs its handler and closes the toast. */
    cancel?: ToastAction | Node;
    /** A close button on the toast's corner (default the toaster's). */
    closeButton?: boolean;
    /** False: no close button, no swipe, and `toast.dismiss` is the only way out (default true). */
    dismissible?: boolean;
    /** Tint the toast with its kind's color (default the toaster's). */
    richColors?: boolean;
    /** Swap the toast's background and text colors (default the toaster's). */
    invert?: boolean;
    /** Show it on a toaster's other corner. */
    position?: ToasterPosition;
    /** Show it only on the toaster created with this `id`. */
    toasterId?: string;
    /** Extra class names (layout hooks). */
    className?: string;
    /** Called when the toast is closed: the close button, a swipe, an action or `toast.dismiss`. */
    onDismiss?: (toast: ToastT) => void;
    /** Called when the toast's time runs out. */
    onAutoClose?: (toast: ToastT) => void;
}
/** A toast as the queue holds it. */
interface ToastT extends ExternalToast {
    id: ToastId;
    type: ToastType;
    title?: ToastContent;
}
type PromiseSource<T> = Promise<T> | (() => Promise<T>);
interface PromiseData<T> extends Omit<ExternalToast, 'description'> {
    /** Shown while the promise runs; without it the toast appears once the promise settles. */
    loading?: ToastContent;
    success?: ToastContent | ((data: T) => ToastContent);
    error?: ToastContent | ((error: unknown) => ToastContent);
    description?: ToastContent | ((result: T | unknown) => ToastContent);
    /** Runs once the promise settles, either way. */
    finally?: () => void;
}
interface ToastPromise<T> {
    /** The toast's id, or undefined while no `loading` toast shows. */
    readonly id: ToastId | undefined;
    /** The promise itself, to await its value after the toast. */
    unwrap(): Promise<T>;
}
type ToastFn = (message: ToastContent, data?: ExternalToast) => ToastId;
interface ToastFunction extends ToastFn {
    /** A plain toast (the same as calling `toast()`). */
    message: ToastFn;
    success: ToastFn;
    info: ToastFn;
    warning: ToastFn;
    error: ToastFn;
    /** A toast with a spinner that stays until it is updated or dismissed. */
    loading: ToastFn;
    /** A loading toast that turns into the promise's success or error. */
    promise<T>(promise: PromiseSource<T>, data?: PromiseData<T>): ToastPromise<T>;
    /** Close one toast, or every toast without an id. */
    dismiss(id?: ToastId): ToastId | undefined;
    /** The toasts on the page now. */
    getToasts(): ToastT[];
}
/** Raise a toast. Every toaster on the page shows it (or the one named by `toasterId`). */
declare const toast: ToastFunction;
type ToastOffset = number | string | {
    top?: number | string;
    right?: number | string;
    bottom?: number | string;
    left?: number | string;
};
interface ToasterProps {
    /** Where the toaster mounts (default the document's body). */
    host?: HTMLElement;
    /** Stack in the host's corners instead of the viewport's; the host must be positioned. */
    contained?: boolean;
    /** The corner the toasts stack in (default `bottom-right`). */
    position?: ToasterPosition;
    /** Keep the stack spread out instead of folding the older toasts behind the newest. */
    expand?: boolean;
    /** Tint each toast with its kind's color. */
    richColors?: boolean;
    /** A close button on every toast. */
    closeButton?: boolean;
    /** Swap the toasts' background and text colors. */
    invert?: boolean;
    /** How long a toast stays, in milliseconds (default 4000). */
    duration?: number;
    /** Space between spread toasts, in pixels (default 14). */
    gap?: number;
    /** How many toasts show at once (default 3). */
    visibleToasts?: number;
    /** Distance from the edges: one value, or one per side (default 24px, 16px contained). */
    offset?: ToastOffset;
    /** The keys that spread the stack and focus it: event flags and codes (default `['altKey', 'KeyT']`). */
    hotkey?: string[];
    /** The writing direction of the toasts (default the page's). */
    dir?: 'ltr' | 'rtl' | 'auto';
    /** Swipe directions that close a toast (default its corner's edges). */
    swipeDirections?: SwipeDirection[];
    /** Icons in place of the kinds' own: registry ids or elements. */
    icons?: Partial<Record<Exclude<ToastType, 'default'> | 'close', string | Node>>;
    /** Defaults for every toast of this toaster. */
    toastOptions?: Pick<ExternalToast, 'className' | 'duration' | 'closeButton' | 'richColors' | 'invert' | 'dismissible'>;
    /** The region's accessible name (default "Notifications"). */
    containerAriaLabel?: string;
    /** Name the toaster, to show only the toasts raised with this `toasterId`. */
    id?: string;
    /** A kit theme, for a toaster mounted outside a themed host. */
    theme?: Parameters<typeof ensureUIHost>[1];
    /** Translates the close button's and the region's names (default the kit's). */
    i18n?: Translator | null;
    /** Extra class names on the region (layout hooks). */
    className?: string;
}
interface ToasterHandle {
    readonly el: HTMLElement;
    /** Re-read the region's and the close buttons' names from the translator, after its language changed. */
    relabel(): void;
    destroy(): void;
}
declare function createToaster(props?: ToasterProps): ToasterHandle;

/** The built-in dark chart theme. */
declare const DARK_CHART: ChartTheme;
/** The built-in light chart theme. Candle hues are shared across themes: switching themes
 *  recolors surfaces and text, never the series. */
declare const LIGHT_CHART: ChartTheme;
/** Every token, by name without the `--vela-` prefix. A test checks the list against what
 *  `createTheme` writes. */
declare const TOKEN_NAMES: readonly ["space-1", "space-2", "space-3", "space-4", "radius-sm", "radius-md", "radius-lg", "z-tooltip", "z-menu", "z-dialog", "z-popover", "ease", "dur-fast", "dur-med", "font-size-sm", "font-size-md", "font-size-lg", "scroll-size", "font", "bg", "fg", "fg-muted", "fg-faint", "fg-bright", "surface", "surface-elev", "surface-overlay", "surface-sunken", "border", "border-strong", "border-soft", "border-faint", "hover", "active", "hover-strong", "focus", "focus-soft", "separator-hover-band", "separator-hover-line", "scroll", "accent", "accent-bright", "highlight", "selected-bg", "selected-fg", "fg-on-fill", "up", "down", "profit", "loss", "danger", "shadow", "shadow-dialog", "backdrop"];
type TokenName = (typeof TOKEN_NAMES)[number];
/** The components a theme can set, by name: each one's declaration. A package with
 *  components of its own adds them here by declaration merging. */
interface ComponentDefs {
    'ai-actions': typeof aiActionsDef;
    'ai-attachments': typeof aiAttachmentsDef;
    'ai-code-block': typeof aiCodeBlockDef;
    'ai-conversation': typeof aiConversationDef;
    'ai-loader': typeof aiLoaderDef;
    'ai-message': typeof aiMessageDef;
    'ai-model-selector': typeof aiModelSelectorDef;
    'ai-prompt-input': typeof aiPromptInputDef;
    'ai-reasoning': typeof aiReasoningDef;
    'ai-response': typeof aiResponseDef;
    'ai-shimmer': typeof aiShimmerDef;
    'ai-sources': typeof aiSourcesDef;
    'ai-suggestions': typeof aiSuggestionsDef;
    'ai-tool': typeof aiToolDef;
    badge: typeof badgeDef;
    'bar-chart': typeof barChartDef;
    button: typeof buttonDef;
    'callout-bubble': typeof calloutBubbleDef;
    card: typeof cardDef;
    checkbox: typeof checkboxDef;
    collapsible: typeof collapsibleDef;
    'color-picker': typeof colorPickerDef;
    'data-table': typeof dataTableDef;
    'date-picker': typeof datePickerDef;
    dialog: typeof dialogDef;
    donut: typeof donutDef;
    drawer: typeof drawerDef;
    'dropdown-menu': typeof dropdownMenuDef;
    empty: typeof emptyDef;
    field: typeof fieldDef;
    figure: typeof figureDef;
    'glyph-select': typeof glyphSelectDef;
    'hover-card': typeof hoverCardDef;
    'input-group': typeof inputGroupDef;
    input: typeof inputDef;
    item: typeof itemDef;
    kbd: typeof kbdDef;
    'line-chart': typeof lineChartDef;
    'month-grid': typeof monthGridDef;
    'number-input': typeof numberInputDef;
    popover: typeof popoverDef;
    'scatter-chart': typeof scatterChartDef;
    select: typeof selectDef;
    slider: typeof sliderDef;
    'sort-button': typeof sortButtonDef;
    sparkline: typeof sparklineDef;
    switch: typeof switchDef;
    tabs: typeof tabsDef;
    'text-area': typeof textAreaDef;
    toast: typeof toastDef;
    'toggle-group': typeof toggleGroupDef;
    tooltip: typeof tooltipDef;
    treemap: typeof treemapDef;
}
type SettingsOf<D> = D extends ComponentDef<string, string, infer S> ? S : never;
type PartsOf<D> = D extends ComponentDef<string, infer P, string> ? P : never;
/** Settings by component, then by setting (`{ button: { radius: '2px' } }`), each written
 *  as `--vela-<component>-<setting>`. `css` restyles the component's parts completely: each
 *  part's CSS, written with the `css` tag, applies to that part under the theme, after every
 *  other layer of the kit. */
type ComponentSettings = {
    [K in keyof ComponentDefs]?: {
        [S in SettingsOf<ComponentDefs[K]>]?: string;
    } & {
        css?: {
            [P in PartsOf<ComponentDefs[K]>]?: string;
        };
    };
};
interface CreateThemeOptions {
    /** Apply part CSS that was not written with the `css` tag (a theme loaded from data).
     *  Off by default: CSS from someone else can restyle the page to mislead, and load
     *  remote images that leak what the page shows. */
    allowCss?: boolean;
}
/** A theme's settings beyond the chart's colors. */
interface ThemeSettings {
    /** The brand color; its readable ink derives from it. */
    accent?: string;
    /** Scales every radius token: `none`, `sm`, `md` (default), `lg`. */
    radius?: 'none' | 'sm' | 'md' | 'lg';
    font?: string;
    /** Any token, by name. */
    tokens?: Partial<Record<TokenName, string>>;
    components?: ComponentSettings;
}
/** The choices a theme is built from. Every field is optional: `createTheme()` is the dark theme. */
interface ThemeInput extends ThemeSettings {
    /** The theme to start from: `dark` (default), `light`, or a chart theme's seven fields. */
    base?: 'dark' | 'light' | ChartTheme;
    /** A theme from colors alone: everything else derives from them, light or dark read
     *  from the background. */
    colors?: {
        background?: string;
        text?: string;
        grid?: string;
        border?: string;
        up?: string;
        down?: string;
        accent?: string;
    };
}
/** A theme built by {@link createTheme}. */
interface UiTheme {
    /** Derived from the values: equal themes share one rule. */
    readonly id: string;
    /** The chart's colors and font. */
    readonly chart: ChartTheme;
    /** Every token, by custom property (`--vela-accent`). */
    readonly tokens: Readonly<Record<string, string>>;
    /** Component settings, by component then setting. */
    readonly components: Readonly<Record<string, Readonly<Record<string, string>>>>;
    /** Part CSS, by component then part. */
    readonly css: Readonly<Record<string, Readonly<Record<string, string>>>>;
    /** Its settings beyond the chart's colors: with {@link chart}, they rebuild the theme. */
    readonly settings: Readonly<ThemeSettings>;
}
/** A chart theme with optional settings: its seven fields seed the UI theme and `ui`
 *  adjusts it. Chrome that recolors its surface (an overlay following the plot's
 *  background) keeps the settings. */
type ThemedChart = ChartTheme & {
    readonly ui?: ThemeSettings;
};
/** What is wrong with a theme's input: unknown tokens, components, settings and parts, colors
 *  the theme cannot derive from, text with too little contrast on its background, and part
 *  CSS that is left out or reaches past the component's contract. `createTheme` warns about
 *  each. */
declare function checkTheme(input?: ThemeInput, options?: CreateThemeOptions): string[];
/** Build a theme. Without overrides, `dark` and `light` give exactly the built-in tokens. */
declare function createTheme(input?: ThemeInput, options?: CreateThemeOptions): UiTheme;
/** The theme's rules: every token and component setting, by default on the hosts that carry
 *  its id; and the part CSS, on those parts inside them, in the last layer. */
declare function themeCss(theme: UiTheme, selector?: string): string;
/** Theme a host and everything inside it. A chart theme's seven fields build the theme on
 *  the way, keeping the choices of the UI theme it carries. */
declare function applyTheme(host: HTMLElement, theme: UiTheme | ThemedChart): UiTheme;
/** Theme a host from a chart theme's seven fields.
 *  @deprecated Use {@link applyTheme}, which also takes a theme from {@link createTheme}. */
declare function applyThemeTokens(el: HTMLElement, t: ThemedChart): void;
/** Re-token a chart-overlay host (statusline, watermark, toast — chrome floating OVER
 *  the plot) from the LIVE plot surface: a config edit can recolor the plot background
 *  independently of the app theme (a white plot typed into settings on the dark theme),
 *  and the overlay ink must stay readable either way. `config` is the renderer's
 *  `getConfig()` snapshot; a missing/shapeless one falls back to the base app theme.
 *  Floating menus and dropdowns do NOT use this — they mount on {@link floatingLayerHost}
 *  so their surface follows the app theme alone. */
declare function applyPlotOverlayTokens(host: HTMLElement, base: ThemedChart, config: unknown): void;
/** Mount floating kit layers (menus, select lists) on the nearest `.vela-ui` so they
 *  inherit the app-theme tokens. A plot-overlay host (the cell) retokens from
 *  `layout.background`; chrome panels must not follow that. Falls back to `fallback`
 *  (typically `document.body`) when no kit host is an ancestor. */
declare function floatingLayerHost(from: HTMLElement, fallback?: HTMLElement): HTMLElement;
/** Mark an element as a kit host (the `.vela-ui` class and the shared sheet), themed when
 *  a theme is given. */
declare function ensureUIHost(el: HTMLElement, theme?: UiTheme | ThemedChart): void;

export { ensureUIHost as A, floatingLayerHost as B, type ComponentDefs as C, DARK_CHART as D, type ExternalToast as E, themeCss as F, LIGHT_CHART as L, type PromiseData as P, type SwipeDirection as S, TOKEN_NAMES as T, type UiTheme as U, type ComponentSettings as a, type CreateThemeOptions as b, type ThemeInput as c, type ThemeSettings as d, type ThemedChart as e, type TokenName as f, applyTheme as g, checkTheme as h, createTheme as i, type PromiseSource as j, type ToastAction as k, type ToastContent as l, type ToastFunction as m, type ToastId as n, type ToastOffset as o, type ToastPromise as p, type ToastT as q, type ToastType as r, type ToasterHandle as s, type ToasterPosition as t, type ToasterProps as u, createToaster as v, toast as w, toastDef as x, applyPlotOverlayTokens as y, applyThemeTokens as z };
