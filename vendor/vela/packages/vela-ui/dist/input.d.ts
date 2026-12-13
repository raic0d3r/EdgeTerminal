import { V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

type InputSize = 'sm' | 'md';
interface InputControllerOptions {
    value?: string;
    /** The text it starts with when `value` is not given. */
    defaultValue?: string;
    size?: InputSize;
    fill?: boolean;
    disabled?: boolean;
    onChange?: (value: string) => void;
}
interface InputController {
    value: string;
    size: InputSize;
    fill: boolean;
    disabled: boolean;
    commit(next: string): string | null;
    /** Write without emitting (external refresh). */
    sync(next: string): void;
}
/** The field's last committed string, without DOM. */
declare function inputController(opts?: InputControllerOptions): InputController;
declare const inputDef: ComponentDef<"input", "root" | "control", "radius" | "focus-ring">;
declare const inputVariants: VariantFn<{
    readonly size: readonly ["md", "sm"];
}>;
type InputType = 'text' | 'search' | 'email' | 'password' | 'url' | 'tel';
interface InputOptions extends InputControllerOptions {
    /** The kind of text it takes (default `text`). */
    type?: InputType;
    placeholder?: string;
    /** Submitted with its form under this name. */
    name?: string;
    required?: boolean;
    id?: string;
}
type InputProps = InputOptions;
declare const TEXT_STYLE_ID = "vela-ui-text-2";
declare const TEXT_CSS: string;
declare class Input {
    readonly el: HTMLElement;
    readonly input: HTMLInputElement;
    private readonly ctrl;
    constructor(opts?: InputOptions);
    get value(): string;
    setValue(v: string): void;
    destroy(): void;
}
declare function createInput(props?: InputProps): Input;

export { Input, type InputController, type InputControllerOptions, type InputOptions, type InputProps, type InputSize, type InputType, TEXT_CSS, TEXT_STYLE_ID, createInput, inputController, inputDef, inputVariants };
