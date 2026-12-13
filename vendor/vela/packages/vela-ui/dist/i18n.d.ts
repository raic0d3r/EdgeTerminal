interface MessageDescriptor {
    readonly id: string;
    readonly defaultMessage: string;
}
interface Translator {
    t(message: MessageDescriptor | string): string;
    /** The locale tag (default English). Names months and weekdays in the date picker. */
    readonly locale?: string;
    /** The numbering system of digits (default `latn`). */
    readonly numberingSystem?: string;
    /** The first day of the week in date pickers (0 Sunday, 1 Monday, 6 Saturday). */
    readonly weekStart?: 0 | 1 | 6;
}
/** Declare a message. The build extracts every call with literal arguments into the English
 *  catalog, so keep both arguments string literals. */
declare function msg(id: string, defaultMessage: string): MessageDescriptor;
/** A message in the translator's language, or its English text without one. */
declare function textOf(i18n: Translator | null | undefined, message: MessageDescriptor | string): string;

export { type MessageDescriptor, type Translator, msg, textOf };
