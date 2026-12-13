import { V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

type InputGroupSize = 'sm' | 'md';
type InputGroupAlign = 'inline-start' | 'inline-end' | 'block-start' | 'block-end';
type InputGroupType = 'text' | 'search' | 'email' | 'password' | 'url' | 'tel';
interface InputGroupAddon {
    /** Where it sits (default `inline-start`). */
    align?: InputGroupAlign;
    /** An icon from the kit's registry. */
    icon?: string;
    /** A short text: a unit, a prefix. */
    text?: string;
    /** A button: its accessible name, its icon or text, and what a press does. */
    button?: {
        label: string;
        icon?: string;
        text?: string;
        onClick: (e: MouseEvent) => void;
    };
}
declare const inputGroupDef: ComponentDef<"input-group", "root" | "text" | "control" | "addon", "radius" | "height" | "height-sm" | "focus-ring">;
declare const inputGroupVariants: VariantFn<{
    readonly size: readonly ["md", "sm"];
}>;
interface InputGroupProps {
    addons?: readonly InputGroupAddon[];
    type?: InputGroupType;
    value?: string;
    /** The text it starts with when `value` is not given. */
    defaultValue?: string;
    placeholder?: string;
    /** Submitted with its form under this name. */
    name?: string;
    required?: boolean;
    disabled?: boolean;
    /** The id of its input, so a `<label for>` reaches it. */
    id?: string;
    size?: InputGroupSize;
    /** Its accessible name, when no `<label>` names it. */
    label?: string;
    /** Called on every keystroke. */
    onValueChange?: (value: string) => void;
}
declare class InputGroup {
    readonly el: HTMLElement;
    readonly input: HTMLInputElement;
    constructor(props?: InputGroupProps);
    get value(): string;
    setValue(v: string): void;
    focus(): void;
    destroy(): void;
}
declare function createInputGroup(props?: InputGroupProps): InputGroup;

export { InputGroup, type InputGroupAddon, type InputGroupAlign, type InputGroupProps, type InputGroupSize, type InputGroupType, createInputGroup, inputGroupDef, inputGroupVariants };
