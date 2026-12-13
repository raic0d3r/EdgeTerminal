import { Translator } from './i18n.js';

/** Run `build` with `i18n` as the translator of every kit control it creates. */
declare function withKitTranslator<T>(i18n: Translator | null | undefined, build: () => T): T;
/** The translator of the kit build in progress, or null (English) outside one. */
declare function kitTranslator(): Translator | null;

export { kitTranslator, withKitTranslator };
