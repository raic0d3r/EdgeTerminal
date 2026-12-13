import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { PlacementProps } from './placement.js';
import { Translator } from './i18n.js';
import * as zagMenu from '@zag-js/menu';
import './t.js';

/** One menu entry. `id` is the selection value reported to `onSelect`. */
interface MenuItemDescriptor {
    id: string;
    label: string;
    disabled?: boolean;
    /** The row's tooltip, e.g. why a disabled row is unavailable. */
    title?: string;
    /** Draw a separator line above this item. */
    separatorBefore?: boolean;
    /** Right-aligned hint (e.g. a shortcut display from KeymapManager). */
    hint?: string;
    /** Selected state (undefined = plain item). A plain checked item renders as a
     *  highlighted row (brighter surface + bright ink) — or, in a menu built with
     *  `checkmarks`, as a leading ✓ with the row surface left free for hover. */
    checked?: boolean;
    /** Render as a SWITCH row (a right-aligned toggle pill reflecting `checked`)
     *  instead of the selected-row highlight, and keep the menu OPEN on selection —
     *  the shape for boolean settings living inside a dropdown. */
    toggle?: boolean;
    /** Icon id (see the `vela/ui` icon registry) rendered before the label. A level where
     *  any row has one gives its iconless rows an empty slot, so the labels align. */
    icon?: string;
    /** Favorite-star affordance at the row's right edge: `false` renders an outline
     *  star revealed on row hover, `true` a filled star that stays visible. Clicking
     *  it reports through the menu's `onFavorite` WITHOUT selecting (or closing) the
     *  row — undefined rows carry no star at all. */
    favorite?: boolean;
    /** Nested entries — the row becomes a submenu trigger opening its own list to the side.
     *  A branch is not selectable itself: `onSelect` only ever reports leaf ids. */
    submenu?: readonly MenuItemDescriptor[];
}
interface DropdownMenuControllerOptions extends PlacementProps {
    items: readonly MenuItemDescriptor[];
    onSelect?: (id: string) => void;
    /** @deprecated Use `side` and `align`. */
    placement?: zagMenu.Props['positioning'] extends infer P | undefined ? (P extends {
        placement?: infer PL;
    } ? PL : never) : never;
    onOpenChange?: (open: boolean) => void;
    /** Pin the floating list to this rect (viewport coords). Used to keep an open
     *  menu still when its trigger moves — starring a timeframe adds a chip and
     *  would otherwise drag the list with the caret. `null` falls through to the
     *  live trigger. */
    getAnchorRect?: () => {
        x: number;
        y: number;
        width: number;
        height: number;
    } | null;
    /** Share the trigger's DOM id with other machines composed on the same element. */
    triggerId?: string;
    /** Pin the machine's own id instead of taking a fresh one. A parent registers its
     *  submenus under this key, so rebuilding a branch replaces its entry rather than
     *  piling a new one on top. */
    id?: string;
}
type DropdownMenuService = zagMenu.Service;
type DropdownMenuApi = zagMenu.Api;
interface DropdownMenuController {
    machine: typeof zagMenu.machine;
    props: Partial<zagMenu.Props>;
    connect(service: DropdownMenuService): DropdownMenuApi;
}
/** Zag's menu machine with the options mapped onto it, for any view layer. */
declare function dropdownMenuController(opts: DropdownMenuControllerOptions): DropdownMenuController;
declare const dropdownMenuDef: ComponentDef<"dropdown-menu", "content" | "label" | "mark" | "icon" | "switch" | "star" | "hint" | "item" | "badge" | "arrow" | "separator", "radius" | "switch-radius">;
type DropdownMenuProps = DropdownMenuOptions;
interface DropdownMenuOptions extends DropdownMenuControllerOptions {
    /** Element that opens the menu on click (gets the machine's trigger props). */
    trigger?: HTMLElement;
    host?: HTMLElement;
    /** Override the root list's min-width (the stylesheet default suits full-word labels;
     *  compact lists like the timeframe dropdown pass something snug). Submenus keep the
     *  default. */
    minWidth?: string;
    /** Star-toggle reports from items carrying `favorite` (the menu stays open — starring
     *  is a side action on a row, never a selection). */
    onFavorite?: (id: string, on: boolean) => void;
    /** Mark checked items with a leading ✓ instead of the selected-row background wash —
     *  the shape for pointer-anchored action menus (right-click context menus), where a
     *  washed row reads as hover state. A level holding checkable rows reserves the mark
     *  column on all its rows so labels align; an all-action level keeps its natural left
     *  edge. Submenus inherit the mode. Dropdown menus (a trigger button opening a
     *  picker) keep the default wash. */
    checkmarks?: boolean;
    /** Sit each row's icon in a squared badge (a 24px rounded tile with a faint fill and a soft
     *  border) instead of a bare glyph: its glyph brightens on a hovered row, and the tile
     *  inverts on the selected one. A
     *  level where some rows carry an icon reserves the badge column on all its rows so
     *  labels align; a level with no icon keeps its natural left edge. With `checkmarks`,
     *  the mark column leads and the badge follows. Submenus inherit the mode. */
    iconBadges?: boolean;
    /** The translator of the menu's own words (a star's name). Default: the kit build's, else English. */
    i18n?: Translator | null;
}
declare class DropdownMenu {
    private readonly root;
    constructor(opts: DropdownMenuOptions);
    get api(): zagMenu.Api;
    open(): void;
    /** Open anchored to a viewport point (context menus). */
    openAt(clientX: number, clientY: number): void;
    /** Open against a rectangle in viewport coordinates, such as the box of a button the menu
     *  does not own as its trigger (`button.getBoundingClientRect()`): on the menu's side of
     *  it, with its alignment and offsets, and on the rectangle's other side when that one
     *  lacks room. */
    openAt(rect: {
        x: number;
        y: number;
        width: number;
        height: number;
    }): void;
    close(): void;
    /** Swap the item descriptors (e.g. checked states) and re-project. */
    setItems(items: readonly MenuItemDescriptor[]): void;
    destroy(): void;
}
declare function createDropdownMenu(props: DropdownMenuProps): DropdownMenu;

export { DropdownMenu, type DropdownMenuApi, type DropdownMenuController, type DropdownMenuControllerOptions, type DropdownMenuOptions, type DropdownMenuProps, type DropdownMenuService, type MenuItemDescriptor, createDropdownMenu, dropdownMenuController, dropdownMenuDef };
