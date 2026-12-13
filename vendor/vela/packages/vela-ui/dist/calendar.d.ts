import { Translator } from './i18n.js';

interface CalendarSettings {
    readonly locale: string;
    readonly numberingSystem: string;
    /** The locale's language is English: the picker's own tables apply. */
    readonly english: boolean;
}
/** The calendar settings of a translator (English, Latin digits, without one). */
declare function calendarSettings(i18n: Translator | null | undefined): CalendarSettings;
/** Twelve month names, January first. */
declare function monthNames(settings: CalendarSettings, width: 'long' | 'short'): string[];
/** Seven short weekday names, Sunday first (index = `Date#getDay()`). */
declare function weekdayNames(settings: CalendarSettings): string[];
/** A day in words, for a screen reader (`Friday, November 6, 2026`). `month` counts from 0. */
declare function longDate(settings: CalendarSettings, year: number, month: number, day: number): string;
/** A year as a header label (`2026`, `2026年`). */
declare function yearLabel(settings: CalendarSettings, year: number): string;
/** An integer in the settings' digits, without grouping (`2026`, `٢٠٢٦`). */
declare function plainInteger(settings: CalendarSettings, n: number): string;
/** Whether the locale writes the year before the month (`2026年9月`, not `September 2026`). */
declare function yearBeforeMonth(settings: CalendarSettings): boolean;

export { type CalendarSettings, calendarSettings, longDate, monthNames, plainInteger, weekdayNames, yearBeforeMonth, yearLabel };
