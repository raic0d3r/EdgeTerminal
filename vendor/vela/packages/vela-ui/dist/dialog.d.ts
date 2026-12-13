import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import * as dialog from '@zag-js/dialog';
import './t.js';

interface DialogControllerOptions {
    /** Trap focus + backdrop (default true). Non-modal = floating panel. */
    modal?: boolean;
    closeOnEscape?: boolean;
    closeOnInteractOutside?: boolean;
    /** Element to focus on open (default: the machine's first-tabbable pick). */
    initialFocusEl?: () => HTMLElement | null;
    onOpenChange?: (open: boolean) => void;
}
type DialogService = dialog.Service;
type DialogApi = dialog.Api;
interface DialogController {
    machine: typeof dialog.machine;
    props: Partial<dialog.Props>;
    connect(service: DialogService): DialogApi;
}
/** Zag's dialog machine with the options mapped onto it, for any view layer. */
declare function dialogController(opts?: DialogControllerOptions): DialogController;
declare const dialogDef: ComponentDef<"dialog", "content" | "backdrop" | "body" | "footer" | "header" | "title" | "close" | "positioner", "radius">;
type DialogVariant = 'default' | 'settings' | 'form';
interface DialogOptions extends DialogControllerOptions {
    title?: string;
    content?: Node | ((body: HTMLElement) => void);
    host?: HTMLElement;
    /** Drag the dialog by its header (the reference dialogs move; search stays fixed). */
    draggable?: boolean;
    /** Darken the page behind the dialog (default false — the chart stays readable while
     *  dialogs edit live content). Pass true for a dimming scrim; the backdrop still
     *  catches interact-outside dismissal either way. */
    dimBackdrop?: boolean;
    /** Vertical placement of the card. Default `top` (current 10vh pad). */
    align?: 'top' | 'center';
    /** Pin the overlay to `host` (absolute) instead of the viewport (fixed). */
    contained?: boolean;
    /** Footer pinned below the scrollable body. */
    footer?: Node | ((el: HTMLElement) => void);
    /** Extra nodes before the title (e.g. a mobile section burger). */
    headerStart?: Node;
    /** Skip default body padding — the caller owns the body layout. */
    flush?: boolean;
    /** `settings`: the chart settings card; `form`: the indicator and drawing settings card. */
    variant?: DialogVariant;
    /** Extra class on the panel. */
    className?: string;
    /** Close when the backdrop itself is pressed (not when a portaled popover is). */
    closeOnBackdrop?: boolean;
    /** The translator of the close button's name ("Close"). Default: the kit build's, else
     *  English. */
    i18n?: Translator;
}
type DialogProps = DialogOptions;
declare class Dialog {
    /** Caller-owned content area — append your form/panel here. */
    readonly body: HTMLElement;
    readonly panel: HTMLElement;
    readonly titleEl: HTMLElement;
    readonly positioner: HTMLElement;
    readonly backdrop: HTMLElement;
    readonly footer: HTMLElement | null;
    private readonly closeButton;
    private readonly handle;
    private readonly ctrl;
    constructor(opts?: DialogOptions);
    private opener;
    private wasOpen;
    /** The panel and scrim's exit animation after a close; a reopen cancels it. */
    private exit;
    private destroyed;
    private setShown;
    /** Keep the just-closed dialog up through its exit animation, then hide it — or
     *  remove it, when it was destroyed meanwhile. `spreadProps` re-applies the close
     *  props' `hidden` only when its value changes, so lifting it keeps the panel and
     *  scrim up until the exit ends. The positioner spans the viewport: inert, it lets
     *  clicks through to the page while the panel animates out. */
    private holdExit;
    private detach;
    /** Closing hands focus back to whatever opened it (Escape, the ✕, hide(), or a
     *  teardown that outruns the machine's close notification). */
    private restoreOpener;
    private announce;
    /** Speak the dialog's own words (the close button's name) through `i18n`, for a language
     *  that changes while the dialog lives; null is English. */
    setI18n(i18n: Translator | null): void;
    get open(): boolean;
    show(): void;
    hide(): void;
    contains(node: Node | null): boolean;
    destroy(): void;
}
declare function createDialog(props?: DialogProps): Dialog;

export { Dialog, type DialogApi, type DialogController, type DialogControllerOptions, type DialogOptions, type DialogProps, type DialogService, type DialogVariant, createDialog, dialogController, dialogDef };
