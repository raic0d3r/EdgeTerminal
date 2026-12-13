import { C as ComponentDef } from './define-D5u3F5Dj.js';
import './t.js';

declare const sliderDef: ComponentDef<"slider", "root" | "track" | "thumb" | "control" | "range", "radius" | "focus-ring" | "track-height" | "thumb-size">;
interface SliderProps {
    /** The value it starts with (default `min`). */
    defaultValue?: number;
    /** Default 0. */
    min?: number;
    /** Default 100. */
    max?: number;
    /** Default 1. */
    step?: number;
    /** Every move: while dragging, and on each key. */
    onValueChange?: (value: number) => void;
    /** Once a move settles: the pointer lifted, or a key pressed. */
    onValueCommit?: (value: number) => void;
    /** Its accessible name, when no `<label>` names it. */
    label?: string;
    /** What a screen reader says for a value (`11 Jun 2024`, `35%`). Default: the number. */
    valueText?: (value: number) => string;
    /** Default `horizontal`. A vertical slider takes its height from its parent. */
    orientation?: 'horizontal' | 'vertical';
    /** The text direction the keys and the track follow (default `ltr`). */
    dir?: 'ltr' | 'rtl';
    disabled?: boolean;
    /** Submitted with its form under this name. */
    name?: string;
    /** The id of its thumb, so a `<label for>` reaches it. */
    id?: string;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface SliderHandle {
    readonly el: HTMLElement;
    readonly value: number;
    /** While the thumb is held. */
    readonly dragging: boolean;
    /** Move it without reporting. */
    setValue(value: number): void;
    setDisabled(disabled: boolean): void;
    destroy(): void;
}
declare function createSlider(props?: SliderProps): SliderHandle;

export { type SliderHandle, type SliderProps, createSlider, sliderDef };
