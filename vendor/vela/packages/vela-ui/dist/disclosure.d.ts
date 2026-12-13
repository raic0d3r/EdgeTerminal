interface DisclosureOptions {
    /** Takes `data-state`. */
    root: HTMLElement;
    /** A button: a press toggles the content. */
    trigger: HTMLElement;
    /** Hidden while closed. */
    content: HTMLElement;
    defaultOpen?: boolean;
    disabled?: boolean;
    /** Opened or closed by the user. */
    onOpenChange?: (open: boolean) => void;
}
interface Disclosure {
    /** Where it is, or where `setOpen` has just sent it. */
    readonly open: boolean;
    /** Open or close it without calling `onOpenChange`. */
    setOpen(open: boolean): void;
    stop(): void;
}
declare function createDisclosure(opts: DisclosureOptions): Disclosure;

export { type Disclosure, type DisclosureOptions, createDisclosure };
