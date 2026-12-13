import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const kbdDef: ComponentDef<"kbd", "root", "shadow" | "radius">;
interface KbdProps {
    /** The key's label (`Alt`, `⌘`, `K`). */
    text: string;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface KbdHandle {
    readonly el: HTMLElement;
    destroy(): void;
}
declare function createKbd(props: KbdProps): KbdHandle;
/** A shortcut (`Alt+A`) as a row of keycaps, one per key. */
declare function shortcutKeys(shortcut: string): HTMLElement[];

export { type KbdHandle, type KbdProps, createKbd, kbdDef, shortcutKeys };
