import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const emptyDef: ComponentDef<"empty", "root" | "title" | "icon" | "description", "icon-radius">;
interface EmptyProps {
    /** Icon id from the kit's registry, shown in a tile above the title. */
    icon?: string;
    title: string;
    description?: string;
    /** A control under the text (a button that adds the first item). */
    action?: HTMLElement;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface EmptyHandle {
    readonly el: HTMLElement;
    destroy(): void;
}
declare function createEmpty(props: EmptyProps): EmptyHandle;

export { type EmptyHandle, type EmptyProps, createEmpty, emptyDef };
