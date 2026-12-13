interface CopyOptions {
    /** What a press copies, read at each press. */
    value: () => string;
    /** The button's accessible name in each state. */
    label: (copied: boolean) => string;
    /** ms the button stays in its copied state (default 2000). */
    timeout?: number;
    /** Icon ids from the kit's registry (default `clone` and `check`). */
    icon?: string;
    iconCopied?: string;
    /** A press copied this text. */
    onCopy?: (value: string) => void;
    /** The button entered or left its copied state. */
    onStatusChange?: (copied: boolean) => void;
}
interface CopyHandle {
    readonly copied: boolean;
    /** Stop the machine and leave the button as it is. */
    stop(): void;
}
/** Make `trigger` (a kit button with an icon) copy `value()` when pressed. */
declare function attachCopy(trigger: HTMLElement, opts: CopyOptions): CopyHandle;

export { type CopyHandle, type CopyOptions, attachCopy };
