import { V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import './t.js';

type NumberSize = 'sm' | 'md';
type NumberCommit = 'blur' | 'live';
interface NumberInputControllerOptions {
    value: number;
    min?: number;
    max?: number;
    step?: number;
    integer?: boolean;
    size?: NumberSize;
    /** `blur` clamps on commit (indicator dialog). `live` emits on every keystroke
     *  (chart settings). Steppers default on for `blur`; pass `steppers: true` to
     *  keep them with live commit. */
    commit?: NumberCommit;
    steppers?: boolean;
    clamp?: boolean;
    disabled?: boolean;
    onChange?: (value: number) => void;
}
declare function clampNumber(n: number, opts: {
    min?: number;
    max?: number;
    integer?: boolean;
}): number;
/** Trim binary-float noise after stepper arithmetic (`1.7 + 0.1` → `1.8`, not
 *  `1.7999999999999998`): round to the decimals the base value and step imply. */
declare function snapToStep(n: number, base: number, step: number): number;
interface NumberInputController {
    value: number;
    min?: number;
    max?: number;
    step: number;
    integer: boolean;
    size: NumberSize;
    commit: NumberCommit;
    steppers: boolean;
    clamp: boolean;
    disabled: boolean;
    apply(raw: number): number | null;
    /** Write the displayed value without emitting (vela-sync / external refresh). */
    sync(raw: number): number;
    nudge(dir: 1 | -1): number | null;
}
/** The field's clamping, rounding and commit rules, without DOM. */
declare function numberInputController(opts: NumberInputControllerOptions): NumberInputController;
declare const numberInputDef: ComponentDef<"number-input", "root" | "input" | "step" | "steps", "radius" | "focus-ring" | "step-radius">;
declare const numberInputVariants: VariantFn<{
    readonly size: readonly ["md", "sm"];
}>;
interface NumberInputOptions extends NumberInputControllerOptions {
    id?: string;
    title?: string;
    /** Chart-settings placeholder mode: empty field means `emptyValue` (the default). */
    placeholder?: string;
    emptyValue?: number;
    /** Submitted with its form under this name. */
    name?: string;
    required?: boolean;
    compact?: boolean;
    /** Stretch to the parent. Defaults to on for `md`, off for `sm`. Chart settings
     *  passes `false` so the field stays a 100px kit column instead of filling the pane. */
    fill?: boolean;
    /** The translator of the steppers' names (default: the kit build's, else English). */
    i18n?: Translator | null;
}
type NumberInputProps = NumberInputOptions;
declare const NUMBER_STYLE_ID = "vela-ui-number-3";
declare const NUMBER_CSS: string;
declare class NumberInput {
    readonly el: HTMLElement;
    readonly input: HTMLInputElement;
    private readonly ctrl;
    private readonly placeholderMode;
    private readonly emptyValue;
    private readonly i18n;
    private readonly machine;
    private readonly mid;
    private readonly release;
    /** The user is typing a value the field commits on blur: the machine's reports of it
     *  are not commits. */
    private typing;
    constructor(opts: NumberInputOptions);
    get value(): number;
    setValue(v: number): void;
    destroy(): void;
    /** Show `n` in the field: through the machine, so its next render keeps it. */
    private show;
    private render;
    private up;
    private down;
    private buildSteppers;
}
declare function createNumberInput(props: NumberInputProps): NumberInput;

export { NUMBER_CSS, NUMBER_STYLE_ID, type NumberCommit, NumberInput, type NumberInputController, type NumberInputControllerOptions, type NumberInputOptions, type NumberInputProps, type NumberSize, clampNumber, createNumberInput, numberInputController, numberInputDef, numberInputVariants, snapToStep };
