import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import './t.js';

declare const aiActionsDef: ComponentDef<"ai-actions", "root", "gap">;
interface AiAction {
    /** Stable: what `setPressed` and `setDisabled` name. */
    id: string;
    /** Icon id from the kit's registry. */
    icon: string;
    /** The button's name: its tooltip and what a screen reader reads. */
    label: string;
    onClick?: (e: MouseEvent) => void;
    /** Makes it a copy button: the text a press copies, read at each press. */
    copy?: () => string;
    /** Makes it a toggle and sets its first state; `iconPressed` is its icon while on. */
    pressed?: boolean;
    iconPressed?: string;
    onPressedChange?: (pressed: boolean) => void;
    disabled?: boolean;
}
interface AiActionsProps {
    items: readonly AiAction[];
    /** The toolbar's accessible name. */
    label?: string;
    /** Where the tooltips mount. Give it when the row is built before it is in the
     *  document; otherwise each tooltip is created on first use, in the row's own host. */
    host?: HTMLElement;
    i18n?: Translator | null;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface AiActionsHandle {
    readonly el: HTMLElement;
    setPressed(id: string, pressed: boolean): void;
    setDisabled(id: string, disabled: boolean): void;
    destroy(): void;
}
declare function createAiActions(props: AiActionsProps): AiActionsHandle;

export { type AiAction, type AiActionsHandle, type AiActionsProps, aiActionsDef, createAiActions };
