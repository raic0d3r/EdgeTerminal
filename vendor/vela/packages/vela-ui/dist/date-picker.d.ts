import { C as ComponentDef } from './define-D5u3F5Dj.js';
import { Translator } from './i18n.js';
import './t.js';

type DatePickerPanel = 'date' | 'month' | 'year';
interface DatePickerControllerOptions {
    /** The selected date (`YYYY-MM-DD`); the calendar opens on its month. */
    value?: string;
    /** "Today" for the today ring and the initial month when nothing is selected. */
    today?: Date;
    /** The translator whose locale names the months and weekdays, picks the first day of
     *  the week and the digits: `chart.i18n` inside a chart, `createTranslator(...)`
     *  elsewhere. Default: English, weeks starting on Sunday. */
    i18n?: Translator;
}
/** One cell of the current panel. `blank` cells pad the first week of a month. */
interface DatePickerCell {
    label: string;
    /** The day (`YYYY-MM-DD`) on the date panel; the month index or the year otherwise. */
    value: string | number;
    checked: boolean;
    today: boolean;
    /** A padding year outside the decade on the year panel. */
    outside?: boolean;
    blank?: boolean;
}
interface DatePickerController {
    readonly panel: DatePickerPanel;
    readonly year: number;
    readonly month: number;
    readonly value: string | null;
    /** Whether the locale writes the year before the month (the header's switch order). */
    readonly yearFirst: boolean;
    /** The weekday column labels, starting on the locale's first day of the week. */
    weekdays(): string[];
    /** Header text: the month switch (hidden off the date panel) and the year switch. */
    header(): {
        month: string;
        monthVisible: boolean;
        year: string;
        yearDisabled: boolean;
    };
    /** What the arrows step on the current panel. */
    navLabels(): {
        prev: string;
        next: string;
    };
    cells(): DatePickerCell[];
    /** One month, one year or ten, depending on the panel. */
    step(dir: 1 | -1): void;
    showMonths(): void;
    showYears(): void;
    /** Activate a cell: a day returns its date (the pick); a month or year only navigates. */
    choose(cell: DatePickerCell): string | null;
    /** Rewrite the selection without emitting (and open on its month). */
    setValue(value: string | null): void;
}
/** `YYYY-MM-DD` for a local date. */
declare function isoDate(d: Date): string;
/** Accept `YYYY-MM-DD` or `YYYY-M-D` and return a padded ISO date, or null if unusable. */
declare function normalizeDateInput(raw: string): string | null;
/** The calendar's panels, navigation and selection, without DOM. */
declare function datePickerController(opts?: DatePickerControllerOptions): DatePickerController;
declare const datePickerDef: ComponentDef<"date-picker", "root" | "head" | "nav" | "title" | "switch" | "grid" | "cell" | "day" | "week" | "cells" | "blank", "radius" | "today-ring">;
interface DatePickerOptions extends DatePickerControllerOptions {
    /** A day was picked (`YYYY-MM-DD`). */
    onPick?: (value: string) => void;
}
type DatePickerProps = DatePickerOptions;
declare class DatePicker {
    private readonly opts;
    readonly el: HTMLDivElement;
    private readonly ctrl;
    private readonly prev;
    private readonly next;
    private readonly monthBtn;
    private readonly yearBtn;
    private readonly week;
    private readonly grid;
    constructor(opts?: DatePickerOptions);
    get value(): string | null;
    /** Rewrite the selection without emitting (the calendar opens on its month). */
    setValue(value: string | null): void;
    destroy(): void;
    private paint;
    private cellEl;
}
declare function createDatePicker(props?: DatePickerProps): DatePicker;

export { DatePicker, type DatePickerCell, type DatePickerController, type DatePickerControllerOptions, type DatePickerOptions, type DatePickerPanel, type DatePickerProps, createDatePicker, datePickerController, datePickerDef, isoDate, normalizeDateInput };
