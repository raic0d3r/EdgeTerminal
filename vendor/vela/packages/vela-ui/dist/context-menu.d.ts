import { Translator } from './i18n.js';
import { CollisionBoundary } from './placement.js';
import { MenuItemDescriptor, DropdownMenuApi } from './dropdown-menu.js';
import './define-D5u3F5Dj.js';
import './t.js';
import '@zag-js/menu';

/** The rows, or a function of the opening event that returns them (null: no menu here). */
type ContextMenuItems = readonly MenuItemDescriptor[] | ((event: MouseEvent | PointerEvent) => readonly MenuItemDescriptor[] | null);
interface ContextMenuProps {
    /** What a right-click, a long press or the context-menu key opens the menu on. */
    target: HTMLElement;
    /** The rows, or a function asked with the event at every opening (rows that depend on the
     *  spot: a list's row, a chart's zone). A function returning null or no rows opens nothing
     *  and leaves the event to the page. */
    items: ContextMenuItems;
    onSelect?: (id: string) => void;
    onOpenChange?: (open: boolean) => void;
    /** Where the list mounts (default: the target's kit host, found when the menu first opens). */
    host?: HTMLElement;
    /** Open on a long press on touch screens (default true). Turn it off where a long press
     *  already means something, like a chart's touch crosshair. */
    longPress?: boolean;
    /** Checked rows show a leading ✓ (default true), see the dropdown menu's `checkmarks`. */
    checkmarks?: boolean;
    /** See the dropdown menu's `iconBadges`. */
    iconBadges?: boolean;
    /** Override the list's min-width. */
    minWidth?: string;
    /** Star-toggle reports from rows carrying `favorite`. */
    onFavorite?: (id: string, on: boolean) => void;
    /** Room kept from the collision area's edges, in px. */
    collisionPadding?: number;
    /** The area the list stays inside (default: the viewport and the target's clipping containers). */
    collisionBoundary?: CollisionBoundary;
    /** The translator of the menu's own words (a star's name). Default: the kit build's, else English. */
    i18n?: Translator | null;
}
declare class ContextMenu {
    readonly target: HTMLElement;
    private readonly props;
    private readonly i18n;
    private readonly longPress;
    private items;
    private menu;
    private press;
    /** A long press opened the menu: the click its release makes, and the native context menu
     *  some touch browsers send, are its own. */
    private pressOpened;
    private readonly release;
    constructor(props: ContextMenuProps);
    /** Zag's menu api (the list is built if it was not yet). */
    get api(): DropdownMenuApi;
    get open(): boolean;
    /** Open at a viewport point. A function `items` is asked with `event`, else with a
     *  synthetic `contextmenu` at that point. Returns whether a menu opened. */
    openAt(x: number, y: number, event?: MouseEvent | PointerEvent): boolean;
    close(): void;
    /** Replace the rows (or the function that gives them). An open menu shows rows at once. */
    setItems(items: ContextMenuItems): void;
    destroy(): void;
    private ensureMenu;
    private readonly onContextMenu;
    private readonly onPointerDown;
    private readonly onPointerMove;
    private readonly cancelPress;
    private readonly onClick;
    private teardown;
}
declare function createContextMenu(props: ContextMenuProps): ContextMenu;

export { ContextMenu, type ContextMenuItems, type ContextMenuProps, createContextMenu };
