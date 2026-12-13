import { V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

type SwitchSize = 'default' | 'sm';
type SwitchVariant = 'default' | 'destructive';
declare const switchDef: ComponentDef<"switch", "root" | "thumb" | "control", "height" | "height-sm" | "width" | "thumb-size" | "width-sm" | "thumb-size-sm">;
declare const switchVariants: VariantFn<{
    readonly size: readonly ["default", "sm"];
    readonly variant: readonly ["default", "destructive"];
}>;
interface SwitchProps {
    /** On or off. Given, the switch is controlled: it moves only through `setChecked`. */
    checked?: boolean;
    /** The state it starts in when `checked` is not given. */
    defaultChecked?: boolean;
    /** Called when the user toggles it, with the state asked for. */
    onCheckedChange?: (checked: boolean) => void;
    disabled?: boolean;
    /** Submitted with its form under this name while on. */
    name?: string;
    /** What it submits while on (default `on`). */
    value?: string;
    /** A form does not submit while it is off. */
    required?: boolean;
    /** The id of its focusable control, so a `<label for>` reaches it. */
    id?: string;
    /** Its accessible name, when no `<label>` names it. */
    label?: string;
    size?: SwitchSize;
    variant?: SwitchVariant;
}
declare class Switch {
    readonly el: HTMLLabelElement;
    private readonly input;
    private readonly machine;
    private readonly mid;
    private readonly release;
    private readonly control;
    private readonly thumb;
    /** The state as the switch's users see it, at once: the machine settles a beat later. */
    private current;
    private disabled;
    constructor(opts?: SwitchProps);
    get checked(): boolean;
    setChecked(v: boolean): void;
    setDisabled(disabled: boolean): void;
    destroy(): void;
    private api;
    private render;
}
declare function createSwitch(props?: SwitchProps): Switch;

export { Switch, type SwitchProps, type SwitchSize, type SwitchVariant, createSwitch, switchDef, switchVariants };
