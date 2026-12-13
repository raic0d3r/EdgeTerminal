import { a as VariantProps, V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import './t.js';

declare const sortButtonDef: ComponentDef<"sort-button", "root" | "icon" | "state", "radius">;
declare const sortButtonVariants: VariantFn<{
    readonly align: readonly ["start", "end"];
}>;
type SortDirection = 'asc' | 'desc';
interface SortButtonProps extends VariantProps<typeof sortButtonVariants> {
    /** The column's name. */
    label: string;
    /** The sort it starts with (default none). */
    direction?: SortDirection | null;
    /** What the first press sorts by (default `desc`: the largest first). */
    firstDirection?: SortDirection;
    /** A press after both directions clears the sort (default true). */
    clearable?: boolean;
    /** A press changed the sort; null: unsorted. */
    onSortChange?: (direction: SortDirection | null) => void;
    /** A tooltip (`Sort by Last`). */
    title?: string;
    disabled?: boolean;
    /** The translator of the words a screen reader hears ("sorted ascending"). Default: the
     *  kit build's, else English. */
    i18n?: Translator;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface SortButtonHandle {
    readonly el: HTMLButtonElement;
    readonly direction: SortDirection | null;
    /** Show a sort without calling `onSortChange`. */
    setDirection(direction: SortDirection | null): void;
    setDisabled(disabled: boolean): void;
    destroy(): void;
}
declare function createSortButton(props: SortButtonProps): SortButtonHandle;

export { type SortButtonHandle, type SortButtonProps, type SortDirection, createSortButton, sortButtonDef, sortButtonVariants };
