import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import './t.js';

declare const aiModelSelectorDef: ComponentDef<"ai-model-selector", "root" | "content" | "empty" | "input" | "search" | "name" | "check" | "group" | "heading" | "hint" | "item" | "list" | "logo" | "providers", "width" | "list-height" | "item-radius" | "logo-size">;
interface AiModel {
    /** What a pick reports: the id a request names the model by. */
    id: string;
    name: string;
    /** The maker it lists under ("Anthropic"). Models without one list first, ungrouped. */
    group?: string;
    /** The maker's logo key, handed to `logo` ("anthropic"). */
    provider?: string;
    /** Logo keys of the services that serve it, drawn stacked at the row's end. */
    providers?: readonly string[];
    /** Muted text after the name: a context size, a price tier. */
    hint?: string;
    /** More words the search finds it by. */
    keywords?: string;
    disabled?: boolean;
}
interface AiModelSelectorProps {
    models: readonly AiModel[];
    /** The id of the model picked to start with. Without it, nothing is picked. */
    defaultValue?: string;
    /** Picked by the user. */
    onValueChange?: (id: string, model: AiModel) => void;
    /** The logo of a maker or a service, by its key: an address (drawn as a one-color mark in
     *  the text's color), an element of your own, or null for the key's initial. */
    logo?: (key: string) => string | Node | null | undefined;
    /** The button's text while nothing is picked (default "Select a model"). */
    placeholder?: string;
    /** Where the dialog mounts (default: the button's kit host, read when it first opens). */
    host?: HTMLElement;
    disabled?: boolean;
    /** Opened or closed. */
    onOpenChange?: (open: boolean) => void;
    i18n?: Translator | null;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface AiModelSelectorHandle {
    readonly el: HTMLElement;
    /** The button that opens the palette. */
    readonly trigger: HTMLButtonElement;
    /** The id of the model picked, or `''`. */
    readonly value: string;
    readonly open: boolean;
    /** Pick a model without calling `onValueChange`. */
    setValue(id: string): void;
    setModels(models: readonly AiModel[]): void;
    setDisabled(disabled: boolean): void;
    show(): void;
    hide(): void;
    destroy(): void;
}
declare function createAiModelSelector(props: AiModelSelectorProps): AiModelSelectorHandle;

export { type AiModel, type AiModelSelectorHandle, type AiModelSelectorProps, aiModelSelectorDef, createAiModelSelector };
