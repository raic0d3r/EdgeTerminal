// src/lib/calendar.ts
var EN_MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
var EN_MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
var EN_WEEKDAYS_MIN = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
var BIDI_MARKS = /[\u200e\u200f\u061c]/g;
var stripBidiMarks = (text) => text.replace(BIDI_MARKS, "");
function calendarSettings(i18n) {
  const locale = i18n?.locale ?? "en";
  let language = locale.split(/[-_]/)[0] ?? locale;
  try {
    language = new Intl.Locale(locale).language;
  } catch {
  }
  return { locale, numberingSystem: i18n?.numberingSystem ?? "latn", english: language.toLowerCase() === "en" };
}
var dateFormats = /* @__PURE__ */ new Map();
function dateFormat(settings, options) {
  const key = `${settings.locale}|${settings.numberingSystem}|${JSON.stringify(options)}`;
  let dtf = dateFormats.get(key);
  if (!dtf) {
    try {
      dtf = new Intl.DateTimeFormat(settings.locale, { ...options, timeZone: "UTC", calendar: "gregory", numberingSystem: settings.numberingSystem });
    } catch {
      dtf = new Intl.DateTimeFormat("en", { ...options, timeZone: "UTC", calendar: "gregory" });
    }
    dateFormats.set(key, dtf);
  }
  return dtf;
}
var digitTables = /* @__PURE__ */ new Map();
function localizeDigits(text, settings) {
  const key = `${settings.locale}|${settings.numberingSystem}`;
  let digits = digitTables.get(key);
  if (digits === void 0) {
    let nf;
    try {
      nf = new Intl.NumberFormat(settings.locale, { numberingSystem: settings.numberingSystem, useGrouping: false, maximumFractionDigits: 0 });
    } catch {
      nf = new Intl.NumberFormat("en", { useGrouping: false, maximumFractionDigits: 0 });
    }
    const table = Array.from({ length: 10 }, (_, d) => stripBidiMarks(nf.format(d)));
    digits = table.every((d, i) => d === String(i)) ? null : table;
    digitTables.set(key, digits);
  }
  if (!digits) return text;
  const map = digits;
  return text.replace(/[0-9]/g, (d) => map[Number(d)]);
}
function monthNames(settings, width) {
  if (settings.english) return [...width === "long" ? EN_MONTHS_LONG : EN_MONTHS_SHORT];
  const dtf = dateFormat(settings, { month: width });
  return Array.from({ length: 12 }, (_, m) => stripBidiMarks(dtf.format(Date.UTC(2e3, m, 15))));
}
function weekdayNames(settings) {
  if (settings.english) return [...EN_WEEKDAYS_MIN];
  const dtf = dateFormat(settings, { weekday: "short" });
  return Array.from({ length: 7 }, (_, d) => stripBidiMarks(dtf.format(Date.UTC(2e3, 0, 2 + d))));
}
function longDate(settings, year, month, day) {
  return stripBidiMarks(dateFormat(settings, { weekday: "long", year: "numeric", month: "long", day: "numeric" }).format(Date.UTC(year, month, day)));
}
function yearLabel(settings, year) {
  if (settings.english) return localizeDigits(String(year), settings);
  return stripBidiMarks(dateFormat(settings, { year: "numeric" }).format(Date.UTC(year, 6, 1)));
}
function plainInteger(settings, n) {
  return localizeDigits(String(Math.trunc(n)), settings);
}
var yearFirstCache = /* @__PURE__ */ new Map();
function yearBeforeMonth(settings) {
  if (settings.english) return false;
  const key = `${settings.locale}|${settings.numberingSystem}`;
  let first = yearFirstCache.get(key);
  if (first === void 0) {
    const types = dateFormat(settings, { year: "numeric", month: "long" }).formatToParts(Date.UTC(2026, 8, 15)).map((p) => p.type);
    first = types.indexOf("year") < types.indexOf("month");
    yearFirstCache.set(key, first);
  }
  return first;
}

export { calendarSettings, longDate, monthNames, plainInteger, weekdayNames, yearBeforeMonth, yearLabel };
