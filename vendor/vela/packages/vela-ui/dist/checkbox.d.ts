import { V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

type CheckboxSize = 'sm' | 'md';
/** `bright` = settings-dialog fill (`--vela-fg-bright`); `selected` = `--vela-selected-bg`. */
type CheckboxTone = 'bright' | 'selected';
interface CheckboxControllerOptions {
    checked?: boolean;
    /** The state it starts in when `checked` is not given. */
    defaultChecked?: boolean;
    disabled?: boolean;
    size?: CheckboxSize;
    tone?: CheckboxTone;
    /** Called when the user toggles it. */
    onCheckedChange?: (checked: boolean) => void;
    /** @deprecated Use `onCheckedChange`. */
    onChange?: (checked: boolean) => void;
}
interface CheckboxController {
    checked: boolean;
    disabled: boolean;
    size: CheckboxSize;
    tone: CheckboxTone;
    setChecked(v: boolean): void;
    toggle(): boolean;
}
/** The switch's state without DOM: checked, and the option mapping. */
declare function checkboxController(opts?: CheckboxControllerOptions): CheckboxController;
declare const checkboxDef: ComponentDef<"checkbox", "root" | "icon", "radius">;
declare const checkboxVariants: VariantFn<{
    readonly size: readonly ["md", "sm"];
    readonly tone: readonly ["bright", "selected"];
}>;
interface CheckboxOptions extends CheckboxControllerOptions {
    id?: string;
    /** Submitted with its form under this name (`on` when checked). */
    name?: string;
    /** A form does not submit while it is off. */
    required?: boolean;
}
type CheckboxProps = CheckboxOptions;
declare class Checkbox {
    readonly el: HTMLLabelElement;
    private readonly input;
    private readonly machine;
    private readonly mid;
    private readonly release;
    /** The state as the switch's users see it, at once: the machine settles a beat later. */
    private current;
    constructor(opts?: CheckboxOptions);
    get checked(): boolean;
    setChecked(v: boolean): void;
    destroy(): void;
    private api;
    private render;
}
declare function createCheckbox(props?: CheckboxProps): Checkbox;

export { Checkbox, type CheckboxController, type CheckboxControllerOptions, type CheckboxOptions, type CheckboxProps, type CheckboxSize, type CheckboxTone, checkboxController, checkboxDef, checkboxVariants, createCheckbox };
