import { a as VariantProps, V as VariantFn } from './variants-B4stUBnY.js';
import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const aiSuggestionsDef: ComponentDef<"ai-suggestions", "root", "gap" | "radius">;
declare const aiSuggestionsVariants: VariantFn<{
    readonly layout: readonly ["scroll", "wrap"];
}>;
interface AiSuggestion {
    /** The pill's text. */
    label: string;
    /** What a press reports (default: the label). */
    value?: string;
    /** Icon id from the kit's registry, before the text. */
    icon?: string;
}
interface AiSuggestionsProps extends VariantProps<typeof aiSuggestionsVariants> {
    items: ReadonlyArray<string | AiSuggestion>;
    onSelect?: (value: string, e: MouseEvent) => void;
    /** The row's accessible name. */
    label?: string;
    disabled?: boolean;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface AiSuggestionsHandle {
    readonly el: HTMLElement;
    setItems(items: ReadonlyArray<string | AiSuggestion>): void;
    setDisabled(disabled: boolean): void;
    destroy(): void;
}
declare function createAiSuggestions(props: AiSuggestionsProps): AiSuggestionsHandle;

export { type AiSuggestion, type AiSuggestionsHandle, type AiSuggestionsProps, aiSuggestionsDef, aiSuggestionsVariants, createAiSuggestions };
