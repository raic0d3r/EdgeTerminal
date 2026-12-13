import { V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

type TextAreaSize = 'sm' | 'md';
interface TextAreaControllerOptions {
    value?: string;
    /** The text it starts with when `value` is not given. */
    defaultValue?: string;
    size?: TextAreaSize;
    rows?: number;
    disabled?: boolean;
    onChange?: (value: string) => void;
}
interface TextAreaController {
    value: string;
    size: TextAreaSize;
    rows: number;
    disabled: boolean;
    commit(next: string): string | null;
    sync(next: string): void;
}
/** The text area's last committed string, without DOM. */
declare function textAreaController(opts?: TextAreaControllerOptions): TextAreaController;
declare const textAreaDef: ComponentDef<"text-area", "root" | "input", "radius" | "focus-ring">;
declare const textAreaVariants: VariantFn<{
    readonly size: readonly ["md", "sm"];
}>;
interface TextAreaOptions extends TextAreaControllerOptions {
    /** Submitted with its form under this name. */
    name?: string;
    required?: boolean;
    id?: string;
    placeholder?: string;
    /** Grow with content up to `maxLines`, then scroll. */
    autoGrow?: boolean;
    maxLines?: number;
}
type TextAreaProps = TextAreaOptions;
declare class TextArea {
    readonly el: HTMLElement;
    readonly input: HTMLTextAreaElement;
    private readonly ctrl;
    private readonly autoGrow;
    private readonly maxLines;
    constructor(opts?: TextAreaOptions);
    get value(): string;
    setValue(v: string): void;
    destroy(): void;
    private grow;
}
declare function createTextArea(props?: TextAreaProps): TextArea;

export { TextArea, type TextAreaController, type TextAreaControllerOptions, type TextAreaOptions, type TextAreaProps, type TextAreaSize, createTextArea, textAreaController, textAreaDef, textAreaVariants };
