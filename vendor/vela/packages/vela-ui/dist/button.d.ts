import { a as VariantProps, V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const buttonDef: ComponentDef<"button", "root" | "icon" | "keys", "font-size-sm" | "radius" | "height" | "height-xs" | "height-sm" | "height-lg" | "font-size" | "font-size-xs">;
declare const buttonVariants: VariantFn<{
    readonly variant: readonly ["default", "outline", "secondary", "ghost", "destructive", "link", "up", "down", "favorite"];
    readonly size: readonly ["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"];
}>;
type ButtonVariant = (typeof buttonVariants.spec.variant)[number];
type ButtonSize = (typeof buttonVariants.spec.size)[number];
interface ButtonProps extends VariantProps<typeof buttonVariants> {
    /** The visible text (the `icon*` sizes show none; `label` names them). */
    text?: string;
    /** Icon id from the kit's registry, before the text (the icon of an `icon*` size).
     *  `favorite` defaults to `star`. */
    icon?: string;
    /** The icon while pressed (`star-filled` for `star`). `favorite` defaults to `star-filled`. */
    iconPressed?: string;
    /** Icon id after the text (a menu trigger's chevron). */
    iconEnd?: string;
    /** Key caps before the text, one per key (`['↑', '↓']`). */
    keys?: readonly string[];
    /** Key caps after the text. */
    keysEnd?: readonly string[];
    /** Accessible name; required for the `icon*` sizes, defaults to `text`. */
    label?: string;
    /** A controlled toggle's state (`aria-pressed`): a press only calls `onPressedChange`, and
     *  `setPressed` moves it. Omitted with `defaultPressed` and `onPressedChange`: not a toggle. */
    pressed?: boolean;
    /** An uncontrolled toggle's first state: a press flips it and calls `onPressedChange`. */
    defaultPressed?: boolean;
    /** A press asked for this state (a toggle without `pressed` or `defaultPressed` starts
     *  unpressed). */
    onPressedChange?: (pressed: boolean) => void;
    disabled?: boolean;
    onClick?: (e: MouseEvent) => void;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface ButtonHandle {
    readonly el: HTMLButtonElement;
    readonly pressed: boolean | undefined;
    /** Show a toggle's state, without calling `onPressedChange`. */
    setPressed(pressed: boolean): void;
    setDisabled(disabled: boolean): void;
    /** New text (or, for an `icon*` size, a new accessible name). */
    setText(text: string): void;
    destroy(): void;
}
declare const BUTTON_STYLE_ID = "vela-ui-button";
declare const BUTTON_CSS: string;
declare function createButton(props?: ButtonProps): ButtonHandle;

export { BUTTON_CSS, BUTTON_STYLE_ID, type ButtonHandle, type ButtonProps, type ButtonSize, type ButtonVariant, buttonDef, buttonVariants, createButton };
