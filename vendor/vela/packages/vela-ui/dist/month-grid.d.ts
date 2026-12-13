import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import './t.js';

declare const monthGridDef: ComponentDef<"month-grid", "root" | "value" | "day" | "weekday" | "date" | "blank" | "detail", "gap" | "radius" | "day-height" | "selected-ring">;
type MonthGridTone = 'profit' | 'loss' | 'neutral';
interface MonthGridDay {
    /** The day's figure (`+1,240.50`). */
    value?: string;
    /** A line under the figure (`3 trades · 67%`). */
    detail?: string;
    /** Tints the cell and colors the figure. */
    tone?: MonthGridTone;
    /** What a screen reader hears for the day (default: the date, the figure and the line). */
    label?: string;
}
interface MonthGridProps {
    /** The month shown (`2026-11`). */
    month: string;
    /** The days with something to show, by date (`2026-11-06`). */
    days?: Readonly<Record<string, MonthGridDay>>;
    /** The selected day (`2026-11-06`), ringed. */
    selected?: string | null;
    /** Today (`2026-11-06`), its date bright and bold. */
    today?: string | null;
    /** A day was chosen: a click, Enter or Space. Without it the days are not buttons. */
    onSelect?: (date: string) => void;
    /** The translator whose locale names the weekdays, picks the first day of the week and
     *  the digits. Default: the kit build's, else English with weeks starting on Sunday. */
    i18n?: Translator;
    /** Extra class names (layout hooks). */
    className?: string;
}
interface MonthGridHandle {
    readonly el: HTMLElement;
    /** The month shown (`2026-11`). */
    readonly month: string;
    setMonth(month: string): void;
    setDays(days: Readonly<Record<string, MonthGridDay>>): void;
    setSelected(date: string | null): void;
    destroy(): void;
}
declare function createMonthGrid(props: MonthGridProps): MonthGridHandle;

export { type MonthGridDay, type MonthGridHandle, type MonthGridProps, type MonthGridTone, createMonthGrid, monthGridDef };
