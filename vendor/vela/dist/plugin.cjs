'use strict';

var palette = require('@luxalgo/vela-ui/palette');
var icons = require('@luxalgo/vela-ui/icons');
require('@luxalgo/vela-ui/surface-events');
require('@luxalgo/vela-ui/surface-exit');
var css = require('@luxalgo/vela-ui/css');
var t = require('@luxalgo/vela-ui/t');

// src/core/i18n/message.ts
function msg(id, defaultMessage) {
  return Object.freeze({ id, defaultMessage });
}
function withValues(message, values) {
  return Object.freeze({ id: message.id, defaultMessage: message.defaultMessage, values: { ...message.values, ...values } });
}

// src/core/format/numbers.ts
var BIDI_MARKS = /[‎‏؜]/g;
function stripBidiMarks(text) {
  return text.replace(BIDI_MARKS, "");
}
var numberFormats = /* @__PURE__ */ new Map();
function numberFormat(settings, options) {
  const key = `${settings.locale}|${settings.numberingSystem}|${JSON.stringify(options)}`;
  let nf = numberFormats.get(key);
  if (!nf) {
    try {
      nf = new Intl.NumberFormat(settings.locale, { ...options, numberingSystem: settings.numberingSystem });
    } catch {
      nf = new Intl.NumberFormat("en", options);
    }
    numberFormats.set(key, nf);
  }
  return nf;
}
var symbolCache = /* @__PURE__ */ new Map();
function numberSymbols(settings) {
  const key = `${settings.locale}|${settings.numberingSystem}`;
  let sym = symbolCache.get(key);
  if (sym) return sym;
  const parts = numberFormat(settings, { useGrouping: false, minimumFractionDigits: 1, maximumFractionDigits: 1 }).formatToParts(-1.5);
  const decimal = stripBidiMarks(parts.find((p) => p.type === "decimal")?.value ?? ".") || ".";
  const minus = stripBidiMarks(parts.find((p) => p.type === "minusSign")?.value ?? "-") || "-";
  const plain = numberFormat(settings, { useGrouping: false, maximumFractionDigits: 0 });
  const digits = Array.from({ length: 10 }, (_, d) => stripBidiMarks(plain.format(d)));
  const ascii = decimal === "." && minus === "-" && digits.every((d, i) => d === String(i));
  sym = { ascii, decimal, minus, digits };
  symbolCache.set(key, sym);
  return sym;
}
function localizeAscii(text, settings) {
  const sym = numberSymbols(settings);
  if (sym.ascii) return text;
  let out = "";
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 48 && code <= 57) out += sym.digits[code - 48];
    else if (ch === ".") out += sym.decimal;
    else if (ch === "-") out += sym.minus;
    else out += ch;
  }
  return out;
}
function localizeDigits(text, settings) {
  const sym = numberSymbols(settings);
  if (sym.digits.every((d, i) => d === String(i))) return text;
  return text.replace(/[0-9]/g, (d) => sym.digits[Number(d)]);
}
var clampDecimals = (d) => Number.isFinite(d) ? Math.max(0, Math.min(20, Math.trunc(d))) : 2;
function tickDecimals(tick) {
  if (!(tick > 0) || !Number.isFinite(tick)) return 2;
  for (let d = 0; d <= 8; d += 1) {
    if (Math.abs(Number(tick.toFixed(d)) - tick) <= tick * 1e-6) return d;
  }
  return 8;
}
function formatFixed(value, decimals, settings) {
  return localizeAscii(value.toFixed(clampDecimals(decimals)), settings);
}
function formatGrouped(value, decimals, settings) {
  const d = clampDecimals(decimals);
  return stripBidiMarks(numberFormat(settings, { minimumFractionDigits: d, maximumFractionDigits: d }).format(value));
}
function formatMessageNumber(value, settings, style) {
  if (style === "integer") return stripBidiMarks(numberFormat(settings, { maximumFractionDigits: 0 }).format(value));
  if (style === "percent") return stripBidiMarks(numberFormat(settings, { style: "percent" }).format(value));
  return stripBidiMarks(numberFormat(settings, {}).format(value));
}
function formatPercent(value, options, settings) {
  const d = clampDecimals(options?.decimals ?? 2);
  const signed = options?.signed ?? true;
  if (settings.english) {
    const text = signed ? `${value >= 0 ? "+" : "-"}${Math.abs(value).toFixed(d)}%` : `${value.toFixed(d)}%`;
    return localizeAscii(text, settings);
  }
  const nf = numberFormat(settings, { style: "percent", minimumFractionDigits: d, maximumFractionDigits: d, signDisplay: signed ? "always" : "auto" });
  return stripBidiMarks(nf.format(value / 100));
}
function formatPrice(value, options, settings) {
  const mode = options.mode ?? "price";
  if (mode === "percent") return formatPercent(value, { decimals: options.decimals, signed: true }, settings);
  if (mode === "indexed" || !options.grouping) return formatFixed(value, options.decimals, settings);
  return formatGrouped(value, options.decimals, settings);
}
var COMPACT_STEPS = [
  [1e9, "B"],
  [1e6, "M"],
  [1e3, "K"]
];
function formatCompact(value, options, settings) {
  const d = clampDecimals(options?.decimals ?? 2);
  const trim = options?.trimZeros ?? true;
  if (settings.english) {
    const a = Math.abs(value);
    let div = 1;
    let suffix = "";
    for (const [step, s] of COMPACT_STEPS) {
      if (a >= step) {
        div = step;
        suffix = s;
        break;
      }
    }
    const scaled = value / div;
    const text = trim ? Number(scaled.toFixed(d)).toString() : scaled.toFixed(d);
    return localizeAscii(text, settings) + suffix;
  }
  const nf = numberFormat(settings, { notation: "compact", compactDisplay: "short", maximumFractionDigits: d, minimumFractionDigits: trim ? 0 : d });
  return stripBidiMarks(nf.format(value));
}

// src/core/format/dates.ts
var EN_MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
var EN_WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var pad2 = (n) => n < 10 ? `0${n}` : String(n);
var DAY_MS = 864e5;
var zoneParsers = /* @__PURE__ */ new Map();
function zoneOffsetMs(ms, timeZone) {
  if (!timeZone || timeZone === "UTC") return 0;
  let dtf = zoneParsers.get(timeZone);
  if (dtf === void 0) {
    try {
      dtf = new Intl.DateTimeFormat("en-US", {
        timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      });
    } catch {
      dtf = null;
    }
    zoneParsers.set(timeZone, dtf);
  }
  if (!dtf) return 0;
  try {
    const parts = dtf.formatToParts(new Date(ms));
    const get = (t2) => Number(parts.find((p) => p.type === t2)?.value);
    const asUTC = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"), get("second"));
    return asUTC - ms;
  } catch {
    return 0;
  }
}
var dateFormats = /* @__PURE__ */ new Map();
function dateFormat(settings, options) {
  const key = `${settings.locale}|${settings.numberingSystem}|${JSON.stringify(options)}`;
  let dtf = dateFormats.get(key);
  if (!dtf) {
    const full = { ...options, timeZone: "UTC", calendar: "gregory", numberingSystem: settings.numberingSystem };
    try {
      dtf = new Intl.DateTimeFormat(settings.locale, full);
    } catch {
      dtf = new Intl.DateTimeFormat("en", { ...options, timeZone: "UTC", calendar: "gregory" });
    }
    dateFormats.set(key, dtf);
  }
  return dtf;
}
function clockOptions(settings, withSeconds = false) {
  const sec = withSeconds ? { second: "2-digit" } : {};
  if (settings.hourCycle === "h23") return { hour: "2-digit", minute: "2-digit", ...sec, hourCycle: "h23" };
  if (settings.hourCycle === "h12") return { hour: "numeric", minute: "2-digit", ...sec, hourCycle: "h12" };
  return { hour: "numeric", minute: "2-digit", ...sec };
}
function englishClock(wall, settings, withSeconds = false) {
  if (settings.hourCycle === "h23") {
    const base = `${pad2(wall.getUTCHours())}:${pad2(wall.getUTCMinutes())}`;
    return localizeAscii(withSeconds ? `${base}:${pad2(wall.getUTCSeconds())}` : base, settings);
  }
  return stripBidiMarks(dateFormat(settings, clockOptions(settings, withSeconds)).format(wall));
}
var TICK_OPTIONS = {
  year: { year: "numeric" },
  month: { month: "short" },
  day: { month: "short", day: "numeric" }
};
var isClockUnit = (unit) => unit === "hour" || unit === "minute" || unit === "second";
function formatTimeTick(ms, options, settings) {
  const wall = new Date(ms + (options.offsetMs ?? 0));
  const unit = options.unit;
  const withSeconds = unit === "second";
  if (settings.english) {
    if (isClockUnit(unit)) return englishClock(wall, settings, withSeconds);
    const month = EN_MONTHS_SHORT[wall.getUTCMonth()];
    if (unit === "year") return localizeAscii(String(wall.getUTCFullYear()), settings);
    if (unit === "month") return month;
    return localizeAscii(`${month} ${wall.getUTCDate()}`, settings);
  }
  const opts = isClockUnit(unit) ? clockOptions(settings, withSeconds) : TICK_OPTIONS[unit];
  return stripBidiMarks(dateFormat(settings, opts).format(wall));
}
function formatTimeStamp(ms, options, settings) {
  const wall = new Date(ms + zoneOffsetMs(ms, options?.timeZone ?? "UTC"));
  const withTime = options?.withTime ?? true;
  const withSeconds = options?.withSeconds === true;
  if (settings.english) {
    const date = localizeAscii(
      `${EN_WEEKDAYS_SHORT[wall.getUTCDay()]} ${wall.getUTCDate()} ${EN_MONTHS_SHORT[wall.getUTCMonth()]} '${pad2(wall.getUTCFullYear() % 100)}`,
      settings
    );
    return withTime ? `${date} ${englishClock(wall, settings, withSeconds)}` : date;
  }
  const opts = { weekday: "short", day: "numeric", month: "short", year: "2-digit", ...withTime ? clockOptions(settings, withSeconds) : {} };
  return stripBidiMarks(dateFormat(settings, opts).format(wall));
}
function countdownText(ms) {
  const total = Math.max(0, Math.ceil(ms / 1e3));
  const s = total % 60;
  const m = Math.floor(total / 60) % 60;
  const h = Math.floor(total / 3600);
  const pad = (v) => String(v).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
function spanParts(ms) {
  const m = Math.abs(ms);
  const HR = 36e5;
  const MIN2 = 6e4;
  if (m >= DAY_MS) {
    const d = Math.floor(m / DAY_MS);
    const h = Math.round(m % DAY_MS / HR);
    return h ? [[d, "day"], [h, "hour"]] : [[d, "day"]];
  }
  if (m >= HR) {
    const h = Math.floor(m / HR);
    const mn = Math.round(m % HR / MIN2);
    return mn ? [[h, "hour"], [mn, "minute"]] : [[h, "hour"]];
  }
  if (m >= MIN2) return [[Math.round(m / MIN2), "minute"]];
  return [[Math.round(m / 1e3), "second"]];
}
var EN_UNIT = { day: "d", hour: "h", minute: "m", second: "s" };
function formatDuration(ms, options, settings) {
  if ((options?.style ?? "countdown") === "countdown") return localizeDigits(countdownText(ms), settings);
  const parts = spanParts(ms);
  if (settings.english) return localizeDigits(parts.map(([n, u]) => `${n}${EN_UNIT[u]}`).join(" "), settings);
  return parts.map(([n, unit]) => stripBidiMarks(numberFormat(settings, { style: "unit", unit, unitDisplay: "narrow" }).format(n))).join(" ");
}
var clockFormats = /* @__PURE__ */ new Map();
function formatClock(ms, options, settings) {
  const timeZone = options?.timeZone ?? "UTC";
  const seconds = options?.seconds ?? true;
  const english2 = settings.english && settings.hourCycle === "h23";
  const key = `${english2 ? "en-GB" : settings.locale}|${settings.numberingSystem}|${settings.hourCycle}|${timeZone}|${seconds}`;
  let dtf = clockFormats.get(key);
  if (dtf === void 0) {
    const base = { hour: "2-digit", minute: "2-digit", ...seconds ? { second: "2-digit" } : {}, timeZone };
    try {
      dtf = english2 ? new Intl.DateTimeFormat("en-GB", { ...base, hour12: false }) : new Intl.DateTimeFormat(settings.locale, {
        ...base,
        calendar: "gregory",
        numberingSystem: settings.numberingSystem,
        ...settings.hourCycle === "locale" ? {} : { hourCycle: settings.hourCycle }
      });
    } catch {
      dtf = null;
    }
    clockFormats.set(key, dtf);
  }
  if (!dtf) return "";
  try {
    return stripBidiMarks(dtf.format(new Date(ms)));
  } catch {
    return "";
  }
}

// src/core/format/formatters.ts
function builtinFormatters(settings) {
  return {
    price: (value, options) => formatPrice(value, options, settings),
    percent: (value, options) => formatPercent(value, options, settings),
    compact: (value, options) => formatCompact(value, options, settings),
    timeTick: (ms, options) => formatTimeTick(ms, options, settings),
    timeStamp: (ms, options) => formatTimeStamp(ms, options, settings),
    duration: (ms, options) => formatDuration(ms, options, settings),
    clock: (ms, options) => formatClock(ms, options, settings)
  };
}
var ENGLISH_SETTINGS = Object.freeze({ locale: "en", numberingSystem: "latn", hourCycle: "h23", english: true });
var warned = false;
function viaHost(host, value, ctx, fallback) {
  try {
    const out = host(value, ctx);
    if (typeof out === "string") return out;
  } catch (err) {
    if (!warned) {
      warned = true;
      console.warn("[vela] a host formatter threw; the built-in formatting is used instead.", err);
    }
  }
  return fallback();
}
function resolveFormatters(settings, overrides) {
  const base = builtinFormatters(settings);
  if (!overrides) return base;
  const ctx = (surface, defaultSurface, timeZone, fallback) => ({
    locale: settings.locale,
    timeZone: timeZone ?? "UTC",
    surface: surface ?? defaultSurface,
    fallback
  });
  const o = overrides;
  return {
    price(value, options) {
      const fallback = () => base.price(value, options);
      if (typeof o.price !== "function") return fallback();
      return viaHost(o.price, value, { ...ctx(options.surface, "priceAxis", void 0, fallback), decimals: options.decimals, mintick: options.mintick, mode: options.mode ?? "price", paneId: options.paneId, grouping: options.grouping ?? false }, fallback);
    },
    percent(value, options) {
      const fallback = () => base.percent(value, options);
      if (typeof o.percent !== "function") return fallback();
      return viaHost(o.percent, value, { ...ctx(options?.surface, "statusLine", void 0, fallback), decimals: options?.decimals ?? 2, signed: options?.signed ?? true }, fallback);
    },
    compact(value, options) {
      const fallback = () => base.compact(value, options);
      if (typeof o.compact !== "function") return fallback();
      return viaHost(o.compact, value, { ...ctx(options?.surface, "priceAxis", void 0, fallback), decimals: options?.decimals ?? 2, trimZeros: options?.trimZeros ?? true }, fallback);
    },
    timeTick(ms, options) {
      const fallback = () => base.timeTick(ms, options);
      if (typeof o.timeTick !== "function") return fallback();
      return viaHost(o.timeTick, ms, { ...ctx(options.surface, "timeAxis", options.timeZone, fallback), unit: options.unit, major: options.major, offsetMs: options.offsetMs ?? 0 }, fallback);
    },
    timeStamp(ms, options) {
      const fallback = () => base.timeStamp(ms, options);
      if (typeof o.timeStamp !== "function") return fallback();
      return viaHost(o.timeStamp, ms, { ...ctx(options?.surface, "crosshair", options?.timeZone, fallback), withTime: options?.withTime ?? true, ...options?.withSeconds !== void 0 ? { withSeconds: options.withSeconds } : {} }, fallback);
    },
    duration(ms, options) {
      const fallback = () => base.duration(ms, options);
      if (typeof o.duration !== "function") return fallback();
      return viaHost(o.duration, ms, { ...ctx(options?.surface, "lastPrice", void 0, fallback), style: options?.style ?? "countdown" }, fallback);
    },
    clock(ms, options) {
      const fallback = () => base.clock(ms, options);
      if (typeof o.clock !== "function") return fallback();
      return viaHost(o.clock, ms, { ...ctx(options?.surface, "clock", options?.timeZone, fallback), seconds: options?.seconds ?? true }, fallback);
    }
  };
}

// src/core/i18n/icu.ts
var Parser = class {
  constructor(src) {
    this.src = src;
    this.i = 0;
  }
  parse() {
    const nodes = this.message(false, 0);
    if (this.i < this.src.length) throw this.error("unmatched }");
    return nodes;
  }
  error(what) {
    return new SyntaxError(`[vela] message syntax: ${what} at ${this.i} in "${this.src}"`);
  }
  /** Text and arguments up to an unmatched `}` (left unread) or the end. */
  message(inPlural, depth) {
    if (depth > 8) throw this.error("nesting too deep");
    const src = this.src;
    const out = [];
    let text = "";
    const flush = () => {
      if (text) out.push(text);
      text = "";
    };
    while (this.i < src.length) {
      const ch = src[this.i];
      if (ch === "'") {
        const next = src[this.i + 1];
        if (next === "'") {
          text += "'";
          this.i += 2;
        } else if (next === "{" || next === "}" || inPlural && next === "#") {
          this.i += 1;
          while (this.i < src.length) {
            const c = src[this.i];
            if (c === "'") {
              if (src[this.i + 1] === "'") {
                text += "'";
                this.i += 2;
                continue;
              }
              this.i += 1;
              break;
            }
            text += c;
            this.i += 1;
          }
        } else {
          text += "'";
          this.i += 1;
        }
      } else if (ch === "{") {
        flush();
        this.i += 1;
        out.push(this.argument(depth));
      } else if (ch === "}") {
        break;
      } else if (ch === "#" && inPlural) {
        flush();
        out.push({ kind: "pound" });
        this.i += 1;
      } else {
        text += ch;
        this.i += 1;
      }
    }
    flush();
    return out;
  }
  skipSpace() {
    while (this.i < this.src.length && /\s/.test(this.src[this.i])) this.i += 1;
  }
  word() {
    this.skipSpace();
    const start = this.i;
    while (this.i < this.src.length && !/[\s,{}]/.test(this.src[this.i])) this.i += 1;
    return this.src.slice(start, this.i);
  }
  expect(ch) {
    this.skipSpace();
    if (this.src[this.i] !== ch) throw this.error(`expected "${ch}"`);
    this.i += 1;
  }
  /** After a `{`: the argument through its closing `}`. */
  argument(depth) {
    const name = this.word();
    if (!name) throw this.error("empty argument name");
    this.skipSpace();
    if (this.src[this.i] === "}") {
      this.i += 1;
      return { kind: "arg", name };
    }
    this.expect(",");
    const type = this.word();
    this.skipSpace();
    if (type === "number") {
      let style;
      if (this.src[this.i] === ",") {
        this.i += 1;
        style = this.word() || void 0;
      }
      this.expect("}");
      return { kind: "arg", name, format: "number", style };
    }
    if (type === "plural" || type === "selectordinal" || type === "select") {
      this.expect(",");
      let offset = 0;
      this.skipSpace();
      if (type !== "select" && this.src.startsWith("offset:", this.i)) {
        this.i += "offset:".length;
        offset = Number(this.word());
        if (!Number.isFinite(offset)) throw this.error("bad offset");
      }
      const options = {};
      for (; ; ) {
        this.skipSpace();
        if (this.src[this.i] === "}") {
          this.i += 1;
          break;
        }
        const key = this.word();
        if (!key) throw this.error("expected a selector");
        this.expect("{");
        options[key] = this.message(type !== "select", depth + 1);
        this.expect("}");
      }
      if (!options.other) throw this.error(`"${name}" has no "other" option`);
      return type === "select" ? { kind: "select", name, options } : { kind: "plural", name, ordinal: type === "selectordinal", offset, options };
    }
    throw this.error(`unknown argument type "${type}"`);
  }
};
var parsed = /* @__PURE__ */ new Map();
var PARSE_CACHE_CAP = 2e3;
function parseMessage(source) {
  let nodes = parsed.get(source);
  if (!nodes) {
    nodes = new Parser(source).parse();
    if (parsed.size >= PARSE_CACHE_CAP) parsed.clear();
    parsed.set(source, nodes);
  }
  return nodes;
}
var pluralRules = /* @__PURE__ */ new Map();
function rulesFor(locale, ordinal) {
  const key = `${locale}|${ordinal ? "o" : "c"}`;
  let pr = pluralRules.get(key);
  if (!pr) {
    try {
      pr = new Intl.PluralRules(locale, { type: ordinal ? "ordinal" : "cardinal" });
    } catch {
      pr = new Intl.PluralRules("en", { type: ordinal ? "ordinal" : "cardinal" });
    }
    pluralRules.set(key, pr);
  }
  return pr;
}
function render(nodes, values, rt, pound) {
  let out = "";
  for (const node of nodes) {
    if (typeof node === "string") {
      out += node;
      continue;
    }
    if (node.kind === "pound") {
      out += pound == null ? "#" : rt.formatNumber(pound);
      continue;
    }
    const raw = values?.[node.name];
    if (node.kind === "arg") {
      if (raw === void 0) out += `{${node.name}}`;
      else if (typeof raw === "number") out += rt.formatNumber(raw, node.format === "number" ? node.style : void 0);
      else if (node.format === "number" && raw.trim() !== "" && Number.isFinite(Number(raw))) out += rt.formatNumber(Number(raw), node.style);
      else out += raw;
      continue;
    }
    if (node.kind === "select") {
      const branch2 = node.options[String(raw)] ?? node.options.other;
      out += render(branch2, values, rt, pound);
      continue;
    }
    const n = typeof raw === "number" ? raw : Number(raw);
    let branch;
    if (Number.isFinite(n)) {
      branch = node.options[`=${n}`] ?? node.options[rulesFor(rt.locale, node.ordinal).select(n - node.offset)];
    }
    out += render(branch ?? node.options.other, values, rt, Number.isFinite(n) ? n - node.offset : null);
  }
  return out;
}
function formatMessage(source, values, rt) {
  if (source.indexOf("{") < 0 && source.indexOf("'") < 0) return source;
  return render(parseMessage(source), values, rt, null);
}

// src/core/format/calendar.ts
var SUNDAY_REGIONS = /* @__PURE__ */ new Set([
  "AG",
  "AS",
  "BD",
  "BR",
  "BS",
  "BT",
  "BW",
  "BZ",
  "CA",
  "CN",
  "CO",
  "DM",
  "DO",
  "ET",
  "GT",
  "GU",
  "HK",
  "HN",
  "ID",
  "IL",
  "IN",
  "JM",
  "JP",
  "KE",
  "KH",
  "KR",
  "LA",
  "MH",
  "MM",
  "MO",
  "MT",
  "MX",
  "MZ",
  "NI",
  "NP",
  "PA",
  "PE",
  "PH",
  "PK",
  "PR",
  "PT",
  "PY",
  "SA",
  "SG",
  "SV",
  "TH",
  "TT",
  "TW",
  "UM",
  "US",
  "VE",
  "VI",
  "WS",
  "YE",
  "ZA",
  "ZW"
]);
var SATURDAY_REGIONS = /* @__PURE__ */ new Set(["AE", "AF", "BH", "DJ", "DZ", "EG", "IQ", "IR", "JO", "KW", "LY", "OM", "QA", "SD", "SY"]);
function localeWeekStart(locale) {
  let loc;
  try {
    loc = new Intl.Locale(locale);
  } catch {
    return 1;
  }
  try {
    const wl = loc;
    const info = typeof wl.getWeekInfo === "function" ? wl.getWeekInfo() : wl.weekInfo;
    const firstDay = info?.firstDay;
    if (typeof firstDay === "number") return firstDay === 7 ? 0 : firstDay === 6 ? 6 : 1;
  } catch {
  }
  let region = loc.region;
  if (!region) {
    try {
      region = loc.maximize().region;
    } catch {
      region = void 0;
    }
  }
  if (region && SUNDAY_REGIONS.has(region)) return 0;
  if (region && SATURDAY_REGIONS.has(region)) return 6;
  return 1;
}

// src/core/i18n/locale.ts
function canonicalLocale(tag) {
  const raw = typeof tag === "string" ? tag.trim() : "";
  if (!raw) return "en";
  try {
    return Intl.getCanonicalLocales(raw)[0] ?? raw;
  } catch {
    return raw;
  }
}
function parseLocale(tag) {
  try {
    return new Intl.Locale(tag);
  } catch {
    return null;
  }
}
function languageOf(tag) {
  return (parseLocale(tag)?.language ?? tag.split(/[-_]/)[0] ?? tag).toLowerCase();
}
function fallbackChain(tag) {
  const out = [];
  const add = (t2) => {
    if (t2 && !out.includes(t2)) out.push(t2);
  };
  add(tag);
  const loc = parseLocale(tag);
  if (loc) {
    const base = loc.baseName;
    add(base);
    const parts = base.split("-");
    let impliedScript;
    if (!loc.script) {
      try {
        impliedScript = loc.maximize().script;
      } catch {
        impliedScript = void 0;
      }
    }
    for (let i = parts.length - 1; i >= 1; i -= 1) {
      if (i === 1 && impliedScript && loc.region) add(`${loc.language}-${impliedScript}`);
      add(parts.slice(0, i).join("-"));
    }
    if (impliedScript && !loc.region) add(`${loc.language}-${impliedScript}`);
    try {
      const usual = new Intl.Locale(loc.language).maximize();
      if (usual.region && usual.script === (loc.script ?? impliedScript)) add(`${loc.language}-${usual.region}`);
    } catch {
    }
  }
  add("en");
  return out;
}
var RTL_SCRIPTS = /* @__PURE__ */ new Set(["Arab", "Hebr", "Thaa", "Syrc", "Nkoo", "Adlm", "Rohg", "Mand", "Samr", "Yezi"]);
var RTL_LANGUAGES = /* @__PURE__ */ new Set(["ar", "he", "iw", "fa", "ur", "ps", "sd", "ug", "yi", "dv", "ckb", "ks"]);
function localeDirection(tag) {
  const loc = parseLocale(tag);
  if (loc) {
    try {
      const tl = loc;
      const info = typeof tl.getTextInfo === "function" ? tl.getTextInfo() : tl.textInfo;
      if (info?.direction === "rtl" || info?.direction === "ltr") return info.direction;
    } catch {
    }
    try {
      const script = loc.script ?? loc.maximize().script;
      if (script) return RTL_SCRIPTS.has(script) ? "rtl" : "ltr";
    } catch {
    }
  }
  return RTL_LANGUAGES.has(languageOf(tag)) ? "rtl" : "ltr";
}
var numberingCache = /* @__PURE__ */ new Map();
function resolveNumberingSystem(tag, requested) {
  const key = `${tag}|${requested ?? ""}`;
  const cached = numberingCache.get(key);
  if (cached) return cached;
  let nu = "latn";
  try {
    if (requested === "locale") nu = new Intl.NumberFormat(tag).resolvedOptions().numberingSystem;
    else if (requested) nu = new Intl.NumberFormat(tag, { numberingSystem: requested }).resolvedOptions().numberingSystem;
    else {
      const ext = parseLocale(tag)?.numberingSystem;
      if (ext) nu = new Intl.NumberFormat(tag).resolvedOptions().numberingSystem;
    }
  } catch {
    nu = "latn";
  }
  numberingCache.set(key, nu);
  return nu;
}

// src/core/i18n/registry.ts
var entries = [];
var version = 0;
var merged = /* @__PURE__ */ new Map();
function registerLocale(pack2) {
  if (!pack2 || typeof pack2.locale !== "string" || !pack2.messages || typeof pack2.messages !== "object") {
    throw new TypeError("[vela] registerLocale expects { locale: string, messages: Record<string, string> }");
  }
  const entry = { tag: canonicalLocale(pack2.locale), messages: pack2.messages };
  entries.push(entry);
  version += 1;
  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    const i = entries.indexOf(entry);
    if (i >= 0) {
      entries.splice(i, 1);
      version += 1;
    }
  };
}
function registeredLocales() {
  return [...new Set(entries.map((e) => e.tag))];
}
function messagesFor(chain) {
  const key = chain.join("|");
  const hit = merged.get(key);
  if (hit && hit.version === version) return hit.map;
  const map = /* @__PURE__ */ new Map();
  for (let c = chain.length - 1; c >= 0; c -= 1) {
    const tag = chain[c];
    for (const e of entries) {
      if (e.tag !== tag) continue;
      for (const [id, text] of Object.entries(e.messages)) {
        if (typeof text === "string") map.set(id, text);
      }
    }
  }
  merged.set(key, { version, map });
  return map;
}

// src/core/i18n/translator.ts
function isMessageDescriptor(m) {
  return typeof m === "object" && m !== null && typeof m.id === "string" && typeof m.defaultMessage === "string";
}
var warnedSyntax = false;
function resolveArgs(args, resolve) {
  if (!args) return void 0;
  let out = null;
  for (const key of Object.keys(args)) {
    const v = args[key];
    if (typeof v === "object" && v !== null) {
      out ?? (out = { ...args });
      out[key] = resolve(v);
    }
  }
  return out ?? args;
}
var LocaleState = class {
  constructor(options = {}) {
    this.runtime = {
      locale: "en",
      formatNumber: (value, style) => formatMessageNumber(value, this.settings, style)
    };
    this.opts = { ...options };
    this.resolve();
  }
  /** The options as last set (unresolved). */
  get options() {
    return this.opts;
  }
  /** Whether the host chose a locale; Vela stamps `lang` only then. */
  get localeExplicit() {
    return this.opts.locale !== void 0;
  }
  /** Whether the host chose a direction; Vela stamps `dir` only then. */
  get directionExplicit() {
    return this.opts.direction !== void 0;
  }
  /** Apply a change: fields present in `next` replace (an explicit `undefined` restores
   *  the default), absent fields keep their current value. */
  update(next) {
    const patch = typeof next === "string" ? { locale: next } : next;
    this.opts = { ...this.opts, ...patch };
    for (const key of Object.keys(this.opts)) {
      if (this.opts[key] === void 0) delete this.opts[key];
    }
    this.resolve();
  }
  resolve() {
    const o = this.opts;
    const locale = canonicalLocale(o.locale);
    const numberingSystem = resolveNumberingSystem(locale, o.numberingSystem);
    const hourCycle = o.hourCycle === "h12" || o.hourCycle === "locale" ? o.hourCycle : "h23";
    this.settings = { locale, numberingSystem, hourCycle, english: languageOf(locale) === "en" };
    this.chain = fallbackChain(locale);
    this.resolvedDirection = o.direction === "rtl" || o.direction === "ltr" ? o.direction : o.direction === "auto" ? localeDirection(locale) : "ltr";
    this.resolvedWeekStart = o.weekStart === 0 || o.weekStart === 1 || o.weekStart === 6 ? o.weekStart : localeWeekStart(locale);
    this.runtime.locale = locale;
    this.formatters = resolveFormatters(this.settings, o.formatters);
  }
  get locale() {
    return this.settings.locale;
  }
  get direction() {
    return this.resolvedDirection;
  }
  get numberingSystem() {
    return this.settings.numberingSystem;
  }
  get hourCycle() {
    return this.settings.hourCycle;
  }
  get weekStart() {
    return this.resolvedWeekStart;
  }
  get format() {
    return this.formatters;
  }
  /** The resolved settings the built-in formatters and calendar helpers read. */
  get formatSettings() {
    return this.settings;
  }
  t(message, args) {
    if (typeof message === "string") return message;
    if (!isMessageDescriptor(message)) return message == null ? "" : String(message);
    const { id, defaultMessage } = message;
    const bound = message.values;
    const values = resolveArgs(bound ? args ? { ...bound, ...args } : bound : args, (m) => this.t(m));
    const override = this.opts.messages?.[id];
    const source = typeof override === "string" ? override : messagesFor(this.chain).get(id) ?? defaultMessage;
    try {
      return formatMessage(source, values, this.runtime);
    } catch (err) {
      if (!warnedSyntax) {
        warnedSyntax = true;
        console.warn(`[vela] message "${id}" could not be formatted; the English text is used instead.`, err);
      }
      if (source === defaultMessage) return defaultMessage;
      try {
        return formatMessage(defaultMessage, values, this.runtime);
      } catch {
        return defaultMessage;
      }
    }
  }
};
function createTranslator(options) {
  return new LocaleState(options);
}
var english = null;
function englishTranslator() {
  english ?? (english = new LocaleState());
  return english;
}
function formatSettingsOf(i18n) {
  if (i18n instanceof LocaleState) return i18n.formatSettings;
  if (!i18n) return englishTranslator().formatSettings;
  return { locale: i18n.locale, numberingSystem: i18n.numberingSystem, hourCycle: i18n.hourCycle, english: languageOf(i18n.locale) === "en" };
}

// src/core/i18n/text.ts
var ENGLISH_RUNTIME = {
  locale: "en",
  formatNumber: (value, style) => formatMessageNumber(value, ENGLISH_SETTINGS, style)
};
function sourceText(message, values) {
  if (message == null) return "";
  if (typeof message === "string") return message;
  if (!isMessageDescriptor(message)) return String(message);
  const bound = message.values;
  const all = resolveArgs(bound ? bound : values, (m) => sourceText(m));
  try {
    return formatMessage(message.defaultMessage, all, ENGLISH_RUNTIME);
  } catch {
    return message.defaultMessage;
  }
}
function textOf(i18n, message, values) {
  return (i18n ?? englishTranslator()).t(message, values);
}
function localizeNumberText(text, i18n) {
  return localizeAscii(text, formatSettingsOf(i18n));
}

// src/chart-types/registry.ts
var RANGE_MIN = msg("chart.settings.rangeMin", "{label} — min");
var RANGE_MAX = msg("chart.settings.rangeMax", "{label} — max");
function normalizeSettingsRow(r) {
  switch (r.kind) {
    case "row":
      return { label: r.label, toggle: r.toggle, controls: r.controls, when: r.when };
    case "toggle": {
      const controls = [];
      if (r.number) controls.push({ kind: "number", ...r.number });
      for (const c of r.colors ?? []) controls.push({ kind: "color", ...c });
      if (r.width) controls.push({ kind: "width", ...r.width });
      return { label: r.label, toggle: { key: r.key, defval: r.defval }, controls, when: r.when };
    }
    case "number":
      return { label: r.label, controls: [{ kind: "number", key: r.key, label: r.label, defval: r.defval, min: r.min, max: r.max, step: r.step }], when: r.when };
    case "color":
      return { label: r.label, controls: [{ kind: "color", key: r.key, label: r.label, defval: r.defval }], when: r.when };
    case "select":
      return { label: r.label, controls: [{ kind: "select", key: r.key, label: r.label, options: r.options, defval: r.defval }], when: r.when };
    case "range":
      return {
        label: r.label,
        controls: [
          { kind: "number", key: r.minKey, label: withValues(RANGE_MIN, { label: r.label }), defval: r.defval, min: r.min, max: r.max, step: r.step, placeholder: r.placeholder },
          { kind: "hint", text: "–" },
          { kind: "number", key: r.maxKey, label: withValues(RANGE_MAX, { label: r.label }), defval: r.defval, min: r.min, max: r.max, step: r.step, placeholder: r.placeholder }
        ],
        when: r.when
      };
  }
}
function settingsRowValueKeys(r) {
  if (r.kind === "heading" || r.kind === "header") return [];
  const n = normalizeSettingsRow(r);
  const keys = [];
  if (n.toggle) keys.push({ key: n.toggle.key, type: "boolean", defval: n.toggle.defval });
  for (const c of n.controls) {
    if (c.kind === "hint") continue;
    if (c.kind === "color" || c.kind === "select") keys.push({ key: c.key, type: "string", defval: c.defval });
    else keys.push({ key: c.key, type: "number", defval: c.defval });
  }
  return keys;
}
var registry = /* @__PURE__ */ new Map();
function registerChartType(def) {
  registry.set(def.id, def);
}
function unregisterChartType(id) {
  registry.delete(id);
}
function chartType(id) {
  return typeof id === "string" ? registry.get(id) : void 0;
}
function chartTypes() {
  return [...registry.values()];
}
function tickerModifierIds() {
  return [...registry.values()].filter((d) => d.tickerModifier ?? d.barTransform != null).map((d) => d.id);
}

// src/chart-types/applicability.ts
var OHLC_BUILTINS = /* @__PURE__ */ new Set(["candles", "bars"]);
var PRICE_STYLE_FALLBACKS = ["linemarkers", "line"];
function priceStyleApplies(style, facts) {
  if (!facts) return true;
  const supports = chartType(style)?.supports;
  if (supports) {
    try {
      return supports(facts) !== false;
    } catch {
      return true;
    }
  }
  return !(facts.ohlc === false && OHLC_BUILTINS.has(style));
}
function shownPriceStyle(style, facts, known) {
  if (priceStyleApplies(style, facts)) return style;
  for (const id of PRICE_STYLE_FALLBACKS) if (known.includes(id) && priceStyleApplies(id, facts)) return id;
  return style;
}

// src/core/renderer-defaults.ts
var defaults = /* @__PURE__ */ new Map();
function registerRendererDefaults(values) {
  const applied = Object.entries(values);
  for (const [key, value] of applied) defaults.set(key, value);
  return () => {
    for (const [key, value] of applied) if (defaults.get(key) === value) defaults.delete(key);
  };
}
function unregisterRendererDefaults(...keys) {
  if (keys.length === 0) defaults.clear();
  else for (const key of keys) defaults.delete(key);
}
function rendererDefaults() {
  return Object.fromEntries(defaults);
}

// src/widget/shell-defaults.ts
var defaults2 = /* @__PURE__ */ new Map();
function registerShellDefaults(values) {
  const applied = Object.entries(values);
  for (const [key, value] of applied) defaults2.set(key, value);
  return () => {
    for (const [key, value] of applied) if (defaults2.get(key) === value) defaults2.delete(key);
  };
}
function unregisterShellDefaults(...keys) {
  if (keys.length === 0) defaults2.clear();
  else for (const key of keys) defaults2.delete(key);
}
function shellDefaults() {
  return Object.fromEntries(defaults2);
}

// src/core/native-indicators/NativeIndicator.ts
var REGISTRY = /* @__PURE__ */ new Map();
function registerNativeIndicator(descriptor) {
  REGISTRY.set(descriptor.type, descriptor);
}
function unregisterNativeIndicator(type) {
  REGISTRY.delete(type);
}
function resolved(d, i18n) {
  if (typeof d.title === "string" && (d.shortTitle === void 0 || typeof d.shortTitle === "string")) return d;
  const names = { title: textOf(i18n, d.title) };
  if (d.shortTitle !== void 0) names.shortTitle = textOf(i18n, d.shortTitle);
  return Object.assign(Object.create(d), names);
}
function getNativeIndicator(type, i18n) {
  const d = REGISTRY.get(type);
  return d ? resolved(d, i18n) : void 0;
}
function nativeIndicatorTypes() {
  return [...REGISTRY.keys()];
}

// src/renderers/native/layers.ts
var registry2 = /* @__PURE__ */ new Map();
function registerRendererLayer(def) {
  registry2.set(def.id, def);
}
function unregisterRendererLayer(id) {
  registry2.delete(id);
}
function rendererLayers() {
  return [...registry2.values()];
}

// src/heatmap/grid.ts
var HEAT_EMPTY = Math.fround(-3e38);
var HEAT_EMPTY_BELOW = -1e38;
var MAX_COLUMN_ROWS = 1 << 16;
var JOURNAL_SIZE = 64;
var SAMPLE_SIZE = 1 << 16;
function isEmpty(v) {
  return v < HEAT_EMPTY_BELOW;
}
function poolPair(a, b, how) {
  if (isEmpty(a)) return b;
  if (isEmpty(b)) return a;
  if (how === "last") return b;
  if (how === "mean") return (a + b) / 2;
  return Math.abs(b) > Math.abs(a) ? b : a;
}
var HeatmapGrid = class {
  constructor(options = {}) {
    this.step = 1;
    this.origin = 0;
    this.edges = null;
    this.bucket = "sum";
    this.aggregate = "max";
    this.maxColumns = Infinity;
    this.cols = [];
    /** The index of `cols[0]`. Indices are stable: older history arriving lowers it, and
     *  dropping the oldest columns raises it, without renumbering the columns kept. */
    this.base = 0;
    this.pooled = [];
    this.journal = [];
    this.listeners = /* @__PURE__ */ new Set();
    this.ver = 0;
    this.struct = 0;
    this.rowLo = Infinity;
    this.rowHi = -Infinity;
    this.sampled = null;
    this.warnedSpan = false;
    this.configure(options);
  }
  /** Apply options. Changing `rows` empties the grid: stored columns are bound to their lattice. */
  configure(options) {
    if (options.bucket) this.bucket = options.bucket;
    if (options.aggregate && options.aggregate !== this.aggregate) {
      this.aggregate = options.aggregate;
      this.pooled = [];
      this.touchAll();
    }
    if (options.maxColumns !== void 0) this.maxColumns = options.maxColumns > 0 ? Math.floor(options.maxColumns) : Infinity;
    if ("columnMs" in options) this.columnMs = options.columnMs && options.columnMs > 0 ? options.columnMs : void 0;
    if (options.rows) this.setRows(options.rows);
  }
  setRows(rows) {
    if ("edges" in rows) {
      const e = Float64Array.from(rows.edges);
      if (e.length < 2) throw new Error("[vela] heatmap rows: `edges` needs at least two prices");
      for (let i = 1; i < e.length; i += 1) {
        if (!(e[i] > e[i - 1])) throw new Error("[vela] heatmap rows: `edges` must be ascending");
      }
      if (this.edges && this.edges.length === e.length && this.edges.every((v, i) => v === e[i])) return;
      this.edges = e;
    } else {
      if (!(rows.step > 0) || !Number.isFinite(rows.step)) throw new Error("[vela] heatmap rows: `step` must be a positive number");
      const origin = rows.origin ?? 0;
      if (!this.edges && this.step === rows.step && this.origin === origin) return;
      this.edges = null;
      this.step = rows.step;
      this.origin = origin;
    }
    this.clear();
  }
  // ── the row lattice ──
  /** The number of rows with `edges`; `null` for stepped rows, which are unbounded. */
  get rowCount() {
    return this.edges ? this.edges.length - 1 : null;
  }
  /** The row a price falls in. With `edges`, -1 outside them. */
  rowOf(price) {
    const e = this.edges;
    if (!e) return Math.floor((price - this.origin) / this.step + 1e-9);
    const n = e.length - 1;
    if (!(price >= e[0]) || price > e[n]) return -1;
    if (price === e[n]) return n - 1;
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) {
      const mid = lo + hi >> 1;
      if (e[mid] <= price) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  /** A price as a continuous row coordinate: its integer part is the row, its fraction
   *  how far up the row the price sits. With `edges`, -1 outside them. */
  rowCoord(price) {
    const e = this.edges;
    if (!e) return (price - this.origin) / this.step;
    const r = this.rowOf(price);
    if (r < 0) return -1;
    return r + (price - e[r]) / (e[r + 1] - e[r]);
  }
  /** The low price of a row (the high price of row `r` is `rowLow(r + 1)`). */
  rowLow(row) {
    const e = this.edges;
    if (!e) return this.origin + row * this.step;
    return e[Math.max(0, Math.min(e.length - 1, row))];
  }
  /** The rows that hold a value in at least one column, both ends included, or `null` when empty. */
  rowExtent() {
    return this.rowLo <= this.rowHi ? [this.rowLo, this.rowHi] : null;
  }
  // ── writing ──
  /** Replace every column. */
  set(columns) {
    const built = columns.map((c) => this.build(c)).filter((c) => c !== null);
    built.sort((a, b) => a.time - b.time);
    const out = [];
    for (const c of built) {
      if (out.length > 0 && out[out.length - 1].time === c.time) out[out.length - 1] = c;
      else out.push(c);
    }
    this.cols = out;
    this.base = 0;
    this.rowLo = Infinity;
    this.rowHi = -Infinity;
    for (const c of out) this.grow(c);
    this.trim();
    this.touchAll();
  }
  /**
   * Add columns, each at its place by `time`: a later one is appended, an earlier one
   * joins the history, and one whose `time` is already held replaces that column. A live
   * feed calls this for every snapshot — a repeated `time` updates the forming column.
   */
  add(columns) {
    const list = Array.isArray(columns) ? columns : [columns];
    if (list.length === 0) return;
    const built = list.map((c) => this.build(c)).filter((c) => c !== null);
    if (built.length === 0) return;
    built.sort((a, b) => a.time - b.time);
    let changed2 = false;
    let all = false;
    const front = [];
    for (const c of built) {
      const n = this.cols.length;
      this.grow(c);
      if (n === 0 || c.time > this.cols[n - 1].time) {
        this.cols.push(c);
        this.mark(this.base + n, this.base + n);
        changed2 = true;
      } else if (c.time < this.cols[0].time) {
        if (front.length > 0 && front[front.length - 1].time === c.time) front[front.length - 1] = c;
        else front.push(c);
      } else {
        const i = this.at(c.time);
        if (this.cols[i].time === c.time) {
          this.cols[i] = c;
          this.mark(this.base + i, this.base + i);
          changed2 = true;
        } else {
          this.cols.splice(i + 1, 0, c);
          all = true;
        }
      }
    }
    if (front.length > 0) {
      const oldBase = this.base;
      this.cols = front.concat(this.cols);
      this.base -= front.length;
      this.mark(this.base, oldBase);
      changed2 = true;
    }
    const trimmed = this.trim();
    if (all) this.touchAll();
    else if (changed2 || trimmed) this.notify();
  }
  /** Drop every column that starts before `time`. */
  trimBefore(time) {
    let n = 0;
    while (n < this.cols.length && this.cols[n].time < time) n += 1;
    if (this.drop(n)) this.notify();
  }
  clear() {
    this.cols = [];
    this.base = 0;
    this.rowLo = Infinity;
    this.rowHi = -Infinity;
    this.touchAll();
  }
  /** Be told after the grid changed. Returns the unsubscribe. */
  onChange(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  // ── reading ──
  /** The number of columns. */
  get size() {
    return this.cols.length;
  }
  /** Changes on every write. */
  get version() {
    return this.ver;
  }
  /** Changes when columns were replaced or renumbered wholesale, so that nothing read
   *  before can be patched. */
  get structure() {
    return this.struct;
  }
  /** The index of the oldest column (the newest is `firstIndex + size - 1`). */
  get firstIndex() {
    return this.base;
  }
  get options() {
    return { bucket: this.bucket, aggregate: this.aggregate };
  }
  /** When the column at an index starts. */
  timeAt(index) {
    return this.cols[index - this.base]?.time ?? NaN;
  }
  /**
   * When the column at an index ends: its own `end`, else the next column's start, else
   * (the newest column) its start plus one column's length. `fallbackMs` is that length
   * when the grid has neither `columnMs` nor two columns to measure.
   */
  endAt(index, fallbackMs = 0) {
    const i = index - this.base;
    const c = this.cols[i];
    if (!c) return NaN;
    if (c.end === c.end) return c.end;
    const next = this.cols[i + 1];
    if (next) return next.time;
    const prev2 = this.cols[i - 1];
    return c.time + (this.columnMs ?? (prev2 ? c.time - prev2.time : fallbackMs));
  }
  /** The index of the last column that starts at or before `time` (`firstIndex - 1` when none does). */
  indexAt(time) {
    return this.base + this.at(time);
  }
  /**
   * The cell holding a time and a price, or `null` outside the columns or the rows.
   * `fallbackMs` is how long the only column of a grid lasts when nothing says (see
   * `endAt`); by default it has no end.
   */
  cellAt(time, price, fallbackMs = Infinity) {
    const index = this.indexAt(time);
    const c = this.cols[index - this.base];
    if (!c) return null;
    const end = this.endAt(index, fallbackMs);
    if (!(time < end)) return null;
    const row = this.rowOf(price);
    if (this.edges && row < 0) return null;
    const v = c.values[row - c.row0];
    return { time: c.time, end, low: this.rowLow(row), high: this.rowLow(row + 1), value: v === void 0 || isEmpty(v) ? null : v };
  }
  /** The value at a time and a price, or `null` where there is none. */
  valueAt(time, price) {
    return this.cellAt(time, price)?.value ?? null;
  }
  /**
   * A column pooled over time: at `level` k, bucket `b` combines the columns of indices
   * `[b * 2^k, (b + 1) * 2^k)` as the grid's `aggregate` says. Level 0 is the stored
   * columns. `null` where no column exists.
   */
  column(level, bucket) {
    var _a;
    if (level <= 0) return this.cols[bucket - this.base] ?? null;
    const map = (_a = this.pooled)[level] ?? (_a[level] = /* @__PURE__ */ new Map());
    const hit = map.get(bucket);
    if (hit !== void 0) return hit;
    const a = this.column(level - 1, bucket * 2);
    const b = this.column(level - 1, bucket * 2 + 1);
    const out = a && b ? this.pool(a, b) : a ?? b;
    map.set(bucket, out);
    return out;
  }
  /**
   * What changed after `version`: `null` for nothing, the spans of column indices that
   * changed, or `'all'` when the change cannot be told apart (replaced data, or a version
   * too old for the journal).
   */
  changedSince(version2) {
    if (version2 === this.ver) return null;
    const j = this.journal;
    if (j.length === 0 || j[0].version > version2 + 1) return "all";
    const out = [];
    for (const e of j) {
      if (e.version <= version2) continue;
      if (e.lo === -Infinity) return "all";
      out.push([e.lo, e.hi]);
    }
    return out;
  }
  /** Up to 65,536 of the grid's values, spread evenly over the columns. Empty cells are left out. */
  sample() {
    if (this.sampled?.version === this.ver) return this.sampled.data;
    let total = 0;
    for (const c of this.cols) total += c.values.length;
    const stride = Math.max(1, Math.ceil(total / SAMPLE_SIZE));
    const out = new Float32Array(Math.min(total, Math.ceil(total / stride) + this.cols.length));
    let n = 0;
    let skip = 0;
    for (const c of this.cols) {
      const v = c.values;
      let i = skip;
      for (; i < v.length; i += stride) {
        const x = v[i];
        if (!isEmpty(x) && n < out.length) out[n++] = x;
      }
      skip = i - v.length;
    }
    const data = out.subarray(0, n);
    this.sampled = { version: this.ver, data };
    return data;
  }
  /** The distribution of the values, for a control that picks the scale's bounds. */
  histogram(bins = 64) {
    const s = this.sample();
    const counts = new Array(Math.max(1, Math.floor(bins))).fill(0);
    if (s.length === 0) return { min: 0, max: 0, counts };
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < s.length; i += 1) {
      const x = s[i];
      if (x < min) min = x;
      if (x > max) max = x;
    }
    const span = max - min;
    for (let i = 0; i < s.length; i += 1) {
      const b = span > 0 ? Math.min(counts.length - 1, Math.floor((s[i] - min) / span * counts.length)) : 0;
      counts[b] += 1;
    }
    return { min, max, counts };
  }
  // ── internals ──
  /** Position in `cols` of the last column starting at or before `time` (-1 when none). */
  at(time) {
    const cols = this.cols;
    let lo = -1;
    let hi = cols.length;
    while (hi - lo > 1) {
      const mid = lo + hi >> 1;
      if (cols[mid].time <= time) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  build(c) {
    if (!Number.isFinite(c.time)) return null;
    const end = c.end !== void 0 && c.end > c.time ? c.end : NaN;
    if (c.values) return this.buildDense(c.time, end, c.values, c.from);
    const pairs = c.levels;
    const prices = c.prices;
    const sizes = c.sizes;
    const n = pairs ? pairs.length >> 1 : prices && sizes ? Math.min(prices.length, sizes.length) : 0;
    const price = (i) => pairs ? pairs[i * 2] : prices[i];
    const size = (i) => pairs ? pairs[i * 2 + 1] : sizes[i];
    return this.buildSparse(c.time, end, n, price, size);
  }
  buildDense(time, end, src, from) {
    const count = this.rowCount;
    const len = Math.min(src.length, count ?? MAX_COLUMN_ROWS);
    if (count === null && src.length > MAX_COLUMN_ROWS && !this.warnedSpan) {
      this.warnedSpan = true;
      console.warn(`[vela] heatmap: a column holds more than ${MAX_COLUMN_ROWS} rows; the rows past that are dropped. Use a larger row step.`);
    }
    const values = new Float32Array(len);
    for (let i = 0; i < len; i += 1) {
      const v = src[i];
      values[i] = typeof v === "number" && v === v && Number.isFinite(v) ? v : HEAT_EMPTY;
    }
    const row0 = count !== null ? 0 : this.rowOf(from ?? this.origin);
    return { time, end, row0, values };
  }
  buildSparse(time, end, n, price, size) {
    const rows = new Int32Array(n);
    let lo = Infinity;
    let hi = -Infinity;
    let kept = 0;
    const bounded = this.edges !== null;
    for (let i = 0; i < n; i += 1) {
      const p = price(i);
      const v = size(i);
      if (!Number.isFinite(p) || !Number.isFinite(v)) {
        rows[i] = -2147483648;
        continue;
      }
      const r = this.rowOf(p);
      if (bounded && r < 0) {
        rows[i] = -2147483648;
        continue;
      }
      rows[i] = r;
      if (r < lo) lo = r;
      if (r > hi) hi = r;
      kept += 1;
    }
    if (kept === 0) return { time, end, row0: 0, values: new Float32Array(0) };
    if (hi - lo + 1 > MAX_COLUMN_ROWS) {
      const sorted = Array.from(rows).filter((r) => r !== -2147483648).sort((a, b) => a - b);
      const mid = sorted[sorted.length >> 1];
      lo = Math.max(lo, mid - MAX_COLUMN_ROWS / 2);
      hi = Math.min(hi, lo + MAX_COLUMN_ROWS - 1);
      if (!this.warnedSpan) {
        this.warnedSpan = true;
        console.warn(`[vela] heatmap: a column spans more than ${MAX_COLUMN_ROWS} rows; the rows farthest from its median price are dropped. Use a larger row step.`);
      }
    }
    const values = new Float32Array(hi - lo + 1).fill(HEAT_EMPTY);
    const how = this.bucket;
    for (let i = 0; i < n; i += 1) {
      const r = rows[i];
      if (r < lo || r > hi) continue;
      const v = size(i);
      const at = r - lo;
      const cur = values[at];
      if (isEmpty(cur) || how === "last") values[at] = v;
      else if (how === "sum") values[at] = cur + v;
      else if (Math.abs(v) > Math.abs(cur)) values[at] = v;
    }
    return { time, end, row0: lo, values };
  }
  pool(a, b) {
    if (a.values.length === 0) return b;
    if (b.values.length === 0) return a;
    const row0 = Math.min(a.row0, b.row0);
    const rowEnd = Math.max(a.row0 + a.values.length, b.row0 + b.values.length);
    const values = new Float32Array(rowEnd - row0).fill(HEAT_EMPTY);
    values.set(a.values, a.row0 - row0);
    const off = b.row0 - row0;
    const how = this.aggregate;
    const bv = b.values;
    for (let i = 0; i < bv.length; i += 1) values[off + i] = poolPair(values[off + i], bv[i], how);
    return { row0, values };
  }
  grow(c) {
    if (c.values.length === 0) return;
    if (c.row0 < this.rowLo) this.rowLo = c.row0;
    const hi = c.row0 + c.values.length - 1;
    if (hi > this.rowHi) this.rowHi = hi;
  }
  trim() {
    return this.cols.length > this.maxColumns ? this.drop(this.cols.length - this.maxColumns) : false;
  }
  /** Drop the `n` oldest columns. The columns kept keep their indices. */
  drop(n) {
    if (n <= 0) return false;
    const oldBase = this.base;
    this.cols.splice(0, n);
    this.base += n;
    for (let k = 1; k < this.pooled.length; k += 1) {
      const map = this.pooled[k];
      if (!map) continue;
      const edge = this.base >> k;
      for (const b of map.keys()) if (b <= edge) map.delete(b);
    }
    this.log(oldBase, this.base - 1);
    return true;
  }
  /** Record a change to the columns `[lo, hi]` and drop the pooled columns built from them. */
  mark(lo, hi) {
    for (let k = 1; k < this.pooled.length; k += 1) {
      const map = this.pooled[k];
      if (!map) continue;
      for (let b = lo >> k; b <= hi >> k; b += 1) map.delete(b);
    }
    this.log(lo, hi);
  }
  log(lo, hi) {
    this.ver += 1;
    this.journal.push({ version: this.ver, lo, hi });
    if (this.journal.length > JOURNAL_SIZE) this.journal.shift();
  }
  touchAll() {
    this.pooled = [];
    this.struct += 1;
    this.log(-Infinity, Infinity);
    this.notify();
  }
  notify() {
    for (const l of this.listeners) l();
  }
};

// src/renderers/native/core/plotDirection.ts
function beginPlotFrame(ctx, dpr) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.direction = "ltr";
}

// src/heatmap/frame.ts
var WINDOW_CELL_BUDGET = 6e6;
var nextWindowId = 1;
var HeatFramer = class {
  constructor() {
    this.win = null;
    this.xmap = new Float32Array(0);
    this.ymap = new Float32Array(0);
    this.xRuns = new Int32Array(0);
    /** The frame's columns that are followed by a stretch without one (see `compute`). */
    this.breaks = [];
  }
  /** Let go of the window and the buffers (the heatmap they were for is gone). */
  reset() {
    this.win = null;
    this.xmap = new Float32Array(0);
    this.ymap = new Float32Array(0);
    this.xRuns = new Int32Array(0);
  }
  /** The frame for the current view, or `null` when no cell is on screen. */
  compute(input) {
    const { grid, coords, scale, bounds } = input;
    const dpr = coords.dpr;
    const wPx = Math.round(coords.width * dpr);
    const topPx = Math.round(bounds.top * dpr);
    const hPx = Math.round((bounds.top + bounds.height) * dpr) - topPx;
    const extent = grid.rowExtent();
    if (wPx <= 0 || hPx <= 0 || coords.barCount === 0 || grid.size === 0 || !extent) return null;
    const first = grid.firstIndex;
    const last = first + grid.size - 1;
    const tLeft = coords.logicalToTime(coords.xToLogical(0) + 0.5);
    const tRight = coords.logicalToTime(coords.xToLogical(coords.width) + 0.5);
    const i0 = Math.max(first, grid.indexAt(tLeft));
    const i1 = Math.min(last, grid.indexAt(tRight));
    if (i1 < i0) return null;
    const maxSide = Math.max(256, input.maxSide);
    const slotX = (t2) => coords.logicalToX(coords.timeToLogical(t2) - 0.5) * dpr;
    const breaks = this.breaks;
    breaks.length = 0;
    let emptyPx = 0;
    for (let i = i0; i <= i1 && i < last; i += 1) {
      const end = grid.endAt(i, coords.barInterval);
      const next = grid.timeAt(i + 1);
      if (!(end < next)) continue;
      breaks.push(i);
      if (i === i1) continue;
      const width = Math.min(wPx, slotX(next)) - Math.max(0, slotX(end));
      if (width > 0) emptyPx += width;
    }
    const spanX = Math.min(wPx, slotX(grid.endAt(i1, coords.barInterval))) - Math.max(0, slotX(grid.timeAt(i0))) - emptyPx;
    const acrossPx = Number.isFinite(spanX) ? Math.max(1, Math.min(wPx, Math.ceil(spanX))) : wPx;
    let level = 0;
    while (Math.ceil((i1 - i0 + 1) / 2 ** level) + 1 > Math.max(2, Math.min(acrossPx, maxSide))) level += 1;
    const bv0 = i0 >> level;
    const bv1 = i1 >> level;
    const pA = coords.yToPrice(bounds.top, scale, bounds);
    const pB = coords.yToPrice(bounds.top + bounds.height, scale, bounds);
    const span = visibleRows(grid, Math.min(pA, pB), Math.max(pA, pB), extent);
    if (!span) return null;
    let rowFactor = 1;
    if (grid.rowCount === null) {
      const ya = coords.priceToY(grid.rowLow(span[0]), scale, bounds);
      const yb = coords.priceToY(grid.rowLow(span[1] + 1), scale, bounds);
      const bottom = bounds.top + bounds.height;
      const spanY = (Math.min(bottom, Math.max(ya, yb)) - Math.max(bounds.top, Math.min(ya, yb))) * dpr;
      const downPx = Number.isFinite(spanY) ? Math.max(1, Math.min(hPx, Math.ceil(spanY))) : hPx;
      const n = span[1] - span[0] + 1;
      while (n / rowFactor + 1 > Math.max(2, Math.min(downPx, maxSide))) rowFactor *= 2;
    }
    const pv0 = Math.floor(span[0] / rowFactor);
    const pv1 = Math.floor(span[1] / rowFactor);
    const win = this.window(grid, level, rowFactor, bv0, bv1, pv0, pv1, first, last, extent, maxSide);
    if (this.xmap.length < wPx * 2) {
      this.xmap = new Float32Array(wPx * 2);
      this.xRuns = new Int32Array(wPx * 3);
    }
    if (this.ymap.length < hPx * 2) this.ymap = new Float32Array(hPx * 2);
    const xmap = this.xmap;
    const ymap = this.ymap;
    xmap.fill(-1, 0, wPx * 2);
    const gx = input.gap[0] * dpr;
    const place = (c, g0, g1) => {
      let x0 = slotX(grid.timeAt(g0));
      let x1 = slotX(grid.endAt(g1, coords.barInterval));
      if (gx > 0 && x1 - x0 > gx * 3) {
        x0 += gx / 2;
        x1 -= gx / 2;
      }
      if (input.extendLast && g1 === last && x1 < wPx) x1 = wPx;
      const pa = Math.max(0, Math.round(x0));
      let pb = Math.min(wPx, Math.round(x1));
      if (pb <= pa && x1 > x0 && pa < wPx && x1 > 0) pb = pa + 1;
      const width = Math.max(1, x1 - x0);
      for (let px = pa; px < pb; px += 1) {
        xmap[px * 2] = c + Math.min(0.999, Math.max(0, (px + 0.5 - x0) / width));
        xmap[px * 2 + 1] = width;
      }
    };
    let br = 0;
    for (let b = bv0; b <= bv1; b += 1) {
      const g0 = Math.max(b * 2 ** level, first);
      const g1 = Math.min((b + 1) * 2 ** level - 1, last);
      if (g1 < g0) continue;
      const c = b - win.b0;
      while (br < breaks.length && breaks[br] < g0) br += 1;
      let from = g0;
      for (; br < breaks.length && breaks[br] < g1; br += 1) {
        place(c, from, breaks[br]);
        from = breaks[br] + 1;
      }
      place(c, from, g1);
    }
    const xRuns = this.xRuns;
    let xRunCount = 0;
    for (let x = 0; x < wPx; ) {
      const c = Math.floor(xmap[x * 2]);
      let e = x + 1;
      while (e < wPx && Math.floor(xmap[e * 2]) === c) e += 1;
      if (c >= 0) {
        xRuns[xRunCount * 3] = c;
        xRuns[xRunCount * 3 + 1] = x;
        xRuns[xRunCount * 3 + 2] = e;
        xRunCount += 1;
      }
      x = e;
    }
    const bounded = grid.rowCount !== null;
    const splitPrice = input.splitPrice;
    for (let py = 0; py < hPx; py += 1) {
      const price = coords.yToPrice(bounds.top + (py + 0.5) / dpr, scale, bounds);
      const rc = grid.rowCoord(price);
      const wc = bounded && rc < 0 ? -1 : rc / rowFactor - win.r0;
      ymap[py * 2] = wc >= 0 && wc < win.rows ? wc : -1;
      ymap[py * 2 + 1] = splitPrice !== null && price < splitPrice ? -1 : 1;
    }
    const gy = input.gap[1] * dpr;
    let heldRow = -1;
    let rowPx = 1;
    for (let py = 0; py < hPx; py += 1) {
      const wc = ymap[py * 2];
      const side = ymap[py * 2 + 1];
      if (wc < 0) continue;
      const r = Math.floor(wc);
      if (r !== heldRow) {
        heldRow = r;
        const g = (win.r0 + r) * rowFactor;
        const h = Math.abs(coords.priceToY(grid.rowLow(g), scale, bounds) - coords.priceToY(grid.rowLow(g + rowFactor), scale, bounds)) * dpr;
        if (h > 0 && Number.isFinite(h)) rowPx = h;
        else {
          const next = py + 1 < hPx ? ymap[py * 2 + 2] : -1;
          const d = next >= 0 ? Math.abs(next - wc) : 0;
          if (d > 1e-9) rowPx = 1 / d;
        }
      }
      ymap[py * 2 + 1] = side * rowPx;
      if (gy > 0 && rowPx > gy * 3) {
        const f = wc - Math.floor(wc);
        if (Math.min(f, 1 - f) * rowPx < gy / 2) ymap[py * 2] = -1;
      }
    }
    return { win, wPx, hPx, topPx, dpr, xmap, ymap, xRuns, xRunCount };
  }
  window(grid, level, rowFactor, bv0, bv1, pv0, pv1, first, last, extent, maxSide) {
    const w = this.win;
    const reuse = w !== null && w.grid === grid && w.structure === grid.structure && w.level === level && w.rowFactor === rowFactor && w.b0 <= bv0 && bv1 < w.b0 + w.cols && w.r0 <= pv0 && pv1 < w.r0 + w.rows;
    if (reuse) {
      if (w.version !== grid.version) this.patch(w);
      return w;
    }
    const spanC = bv1 - bv0 + 1;
    const spanR = pv1 - pv0 + 1;
    const e0 = Math.floor(extent[0] / rowFactor);
    const e1 = Math.floor(extent[1] / rowFactor);
    let mC = Math.ceil(spanC / 2);
    let mR = Math.ceil(spanR / 2);
    while ((spanC + 2 * mC) * (spanR + 2 * mR) > WINDOW_CELL_BUDGET && mC + mR > 0) {
      mC >>= 1;
      mR >>= 1;
    }
    mC = Math.max(0, Math.min(mC, Math.floor((maxSide - spanC) / 2)));
    mR = Math.max(0, Math.min(mR, Math.floor((maxSide - spanR) / 2)));
    const b0 = Math.max(bv0 - mC, Math.min(bv0, Math.floor(first / 2 ** level)));
    const bEnd = Math.max(bv1, Math.min(bv1 + mC, Math.floor(last / 2 ** level) + Math.max(8, mC >> 2)));
    const r0 = Math.max(pv0 - mR, Math.min(pv0, e0));
    const rEnd = Math.max(pv1, Math.min(pv1 + mR, e1));
    const cols = Math.min(maxSide, bEnd - b0 + 1);
    const rows = Math.min(maxSide, rEnd - r0 + 1);
    const size = cols * rows;
    const data = w !== null && w.data.length === size ? w.data : new Float32Array(size);
    const out = { id: nextWindowId++, grid, level, b0, cols, rowFactor, r0, rows, data, version: grid.version, structure: grid.structure, rev: 1, patch: null };
    for (let c = 0; c < cols; c += 1) fillColumn(out, c);
    this.win = out;
    return out;
  }
  /** Bring a reused window up to the grid's version, rewriting only the columns that changed. */
  patch(w) {
    const changes = w.grid.changedSince(w.version);
    w.version = w.grid.version;
    if (changes === null) return;
    let lo = Infinity;
    let hi = -Infinity;
    if (changes === "all") {
      lo = 0;
      hi = w.cols - 1;
    } else {
      for (const [a, b] of changes) {
        const ca = Math.floor(a / 2 ** w.level) - w.b0;
        const cb = Math.floor(b / 2 ** w.level) - w.b0;
        if (cb < 0 || ca > w.cols - 1) continue;
        lo = Math.min(lo, Math.max(0, ca));
        hi = Math.max(hi, Math.min(w.cols - 1, cb));
      }
    }
    if (hi < lo) return;
    for (let c = lo; c <= hi; c += 1) fillColumn(w, c);
    w.rev += 1;
    w.patch = lo === 0 && hi === w.cols - 1 ? null : [lo, hi];
  }
};
function visibleRows(grid, low, high, extent) {
  const count = grid.rowCount;
  let a = grid.rowOf(low);
  let b = grid.rowOf(high);
  if (count !== null) {
    if (low < grid.rowLow(0)) a = 0;
    else if (a < 0) return null;
    if (high > grid.rowLow(count)) b = count - 1;
    else if (b < 0) return null;
  }
  a = Math.max(a, extent[0]);
  b = Math.min(b, extent[1]);
  return b >= a ? [a, b] : null;
}
function fillColumn(w, c) {
  const { data, rows, rowFactor } = w;
  const start = c * rows;
  data.fill(HEAT_EMPTY, start, start + rows);
  const col = w.grid.column(w.level, w.b0 + c);
  if (!col || col.values.length === 0) return;
  const src = col.values;
  if (rowFactor === 1) {
    const from = Math.max(0, w.r0 - col.row0);
    const to = Math.min(src.length, w.r0 + rows - col.row0);
    if (to > from) data.set(src.subarray(from, to), start + col.row0 + from - w.r0);
    return;
  }
  for (let i = 0; i < src.length; i += 1) {
    const v = src[i];
    if (v < HEAT_EMPTY_BELOW) continue;
    const r = Math.floor((col.row0 + i) / rowFactor) - w.r0;
    if (r < 0 || r >= rows) continue;
    const cur = data[start + r];
    if (cur < HEAT_EMPTY_BELOW || Math.abs(v) > Math.abs(cur)) data[start + r] = v;
  }
}
function windowValue(w, c, r) {
  if (c < 0 || c >= w.cols || r < 0 || r >= w.rows) return null;
  const v = w.data[c * w.rows + r];
  return v < HEAT_EMPTY_BELOW ? null : v;
}
function frameCellAt(f, x, y) {
  const px = Math.floor(x * f.dpr);
  const py = Math.floor(y * f.dpr) - f.topPx;
  if (px < 0 || px >= f.wPx || py < 0 || py >= f.hPx) return null;
  const xc = f.xmap[px * 2];
  const wc = f.ymap[py * 2];
  if (xc < 0 || wc < 0) return null;
  const c = Math.floor(xc);
  const r = Math.floor(wc);
  let xa = px;
  while (xa > 0 && Math.floor(f.xmap[(xa - 1) * 2]) === c) xa -= 1;
  let xb = px + 1;
  while (xb < f.wPx && Math.floor(f.xmap[xb * 2]) === c) xb += 1;
  let ya = py;
  while (ya > 0 && Math.floor(f.ymap[(ya - 1) * 2]) === r) ya -= 1;
  let yb = py + 1;
  while (yb < f.hPx && Math.floor(f.ymap[yb * 2]) === r) yb += 1;
  return {
    c,
    r,
    x0: xa / f.dpr,
    x1: xb / f.dpr,
    y0: (ya + f.topPx) / f.dpr,
    y1: (yb + f.topPx) / f.dpr,
    value: windowValue(f.win, c, r),
    below: f.ymap[py * 2 + 1] < 0
  };
}

// src/renderers/native/backend/gl/color.ts
var FALLBACK = [0, 0, 0, 1];
var probe = null;
var CAP = 8192;
var cache = /* @__PURE__ */ new Map();
var prev = /* @__PURE__ */ new Map();
function parseColor(css2) {
  if (!css2) return FALLBACK;
  let v = cache.get(css2);
  if (v) return v;
  v = prev.get(css2);
  if (v) {
    cache.set(css2, v);
    return v;
  }
  v = readBack(css2);
  cache.set(css2, v);
  if (cache.size >= CAP) {
    prev = cache;
    cache = /* @__PURE__ */ new Map();
  }
  return v;
}
function readBack(css2) {
  if (!probe) {
    const c = document.createElement("canvas");
    c.width = 1;
    c.height = 1;
    probe = c.getContext("2d", { willReadFrequently: true });
  }
  if (!probe) return FALLBACK;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000";
  probe.fillStyle = css2;
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255];
}

// src/renderers/shared/drawing-geometry.ts
function parseColor2(c) {
  const s = c.trim();
  let m = /^#([0-9a-f]{3})$/i.exec(s);
  if (m) {
    const h = m[1];
    return { r: parseInt(h[0] + h[0], 16), g: parseInt(h[1] + h[1], 16), b: parseInt(h[2] + h[2], 16), a: 1 };
  }
  m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(s);
  if (m) {
    const h = m[1];
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: m[2] ? parseInt(m[2], 16) / 255 : 1
    };
  }
  m = /^rgba?\(([^)]+)\)$/i.exec(s);
  if (m) {
    const p = m[1].split(",").map((x) => parseFloat(x.trim()));
    return { r: p[0] ?? 0, g: p[1] ?? 0, b: p[2] ?? 0, a: p[3] ?? 1 };
  }
  return null;
}

// src/heatmap/ramps.ts
var HEATMAP_RAMPS = {
  viridis: ["#440154", "#482878", "#3e4989", "#31688e", "#26828e", "#1f9e89", "#35b779", "#6ece58", "#b5de2b", "#fde725"],
  magma: ["#000004", "#180f3d", "#440f76", "#721f81", "#9e2f7f", "#cd4071", "#f1605d", "#fd9668", "#feca8d", "#fcfdbf"],
  inferno: ["#000004", "#1b0c41", "#4a0c6b", "#781c6d", "#a52c60", "#cf4446", "#ed6925", "#fb9b06", "#f7d13d", "#fcffa4"],
  plasma: ["#0d0887", "#46039f", "#7201a8", "#9c179e", "#bd3786", "#d8576b", "#ed7953", "#fb9f3a", "#fdca26", "#f0f921"],
  cividis: ["#00224e", "#123570", "#3b496c", "#575d6d", "#707173", "#8a8678", "#a59c74", "#c3b369", "#e1cc55", "#fee838"],
  turbo: ["#30123b", "#4662d7", "#36aaf9", "#1ae4b6", "#72fe5e", "#c7ef34", "#faba39", "#f66b19", "#ca2a04", "#7a0403"],
  ice: ["#03051a", "#0b1f4d", "#134a8e", "#1e7fc2", "#4fb3e0", "#a5dcf0", "#e8f8ff"],
  fire: ["#1a0500", "#5c0f00", "#a62100", "#e04e00", "#ff8a1f", "#ffc857", "#fff3c4"],
  mono: ["rgba(125,135,155,0.10)", "rgba(150,160,180,0.55)", "#f2f4f8"],
  redblue: ["#b2182b", "#d6604d", "#f4a582", "#fddbc7", "#f7f7f7", "#d1e5f0", "#92c5de", "#4393c3", "#2166ac"],
  coolwarm: ["#3b4cc0", "#6f92f3", "#aac7fd", "#dddddd", "#f7b89c", "#e7755b", "#b40426"],
  spectral: ["#9e0142", "#d53e4f", "#f46d43", "#fdae61", "#fee08b", "#ffffbf", "#e6f598", "#abdda4", "#66c2a5", "#3288bd", "#5e4fa2"]
};

// src/heatmap/palettes.ts
var LUT_SIZE = 256;
var HEATMAP_PALETTES = [...Object.keys(HEATMAP_RAMPS), "redgreen"];
function rgba(color) {
  const c = parseColor2(color);
  if (c) return [c.r, c.g, c.b, c.a];
  if (typeof document === "undefined") return [0, 0, 0, 1];
  const [r, g, b, a] = parseColor(color);
  return [r * 255, g * 255, b * 255, a];
}
function faded(color) {
  const [r, g, b] = rgba(color);
  return `rgba(${r},${g},${b},0)`;
}
function paletteStops(palette$1) {
  if (palette$1 === "redgreen") {
    return [
      { at: 0, color: palette.BEARISH },
      { at: 0.5, color: faded(palette.BEARISH) },
      { at: 0.5, color: faded(palette.BULLISH) },
      { at: 1, color: palette.BULLISH }
    ];
  }
  const list = typeof palette$1 === "string" ? HEATMAP_RAMPS[palette$1] ?? HEATMAP_RAMPS.viridis : palette$1;
  if (list.length === 0) return paletteStops("viridis");
  const stops = list.map((s, i) => typeof s === "string" ? { at: list.length > 1 ? i / (list.length - 1) : 0, color: s } : { at: Math.min(1, Math.max(0, s.at)), color: s.color });
  return stops.slice().sort((a, b) => a.at - b.at);
}
function buildLut(palette, reverse = false) {
  const stops = paletteStops(palette).map((s) => ({ at: s.at, c: rgba(s.color) }));
  const out = new Uint8Array(LUT_SIZE * 4);
  for (let i = 0; i < LUT_SIZE; i += 1) {
    const u = (reverse ? LUT_SIZE - 1 - i : i) / (LUT_SIZE - 1);
    let j = 0;
    while (j < stops.length - 2 && u > stops[j + 1].at) j += 1;
    const a = stops[j];
    const b = stops[Math.min(stops.length - 1, j + 1)];
    const span = b.at - a.at;
    const f = span > 0 ? Math.min(1, Math.max(0, (u - a.at) / span)) : u >= b.at ? 1 : 0;
    const alpha = a.c[3] + (b.c[3] - a.c[3]) * f;
    const o = i * 4;
    for (let k = 0; k < 3; k += 1) {
      const pre = a.c[k] * a.c[3] + (b.c[k] * b.c[3] - a.c[k] * a.c[3]) * f;
      out[o + k] = alpha > 0 ? Math.round(pre / alpha) : Math.round(a.c[k] + (b.c[k] - a.c[k]) * f);
    }
    out[o + 3] = Math.round(alpha * 255);
  }
  return out;
}

// src/heatmap/scale.ts
var nextId = 1;
function transformValue(v, transform, pow) {
  if (transform === 0) return v;
  const a = Math.abs(v);
  const t2 = transform === 1 ? Math.sqrt(a) : transform === 2 ? Math.log(Math.fround(1 + a)) : Math.pow(a, pow);
  return v < 0 ? -t2 : t2;
}
function quantile(sorted, q) {
  const n = sorted.length;
  if (n === 0) return NaN;
  const p = Math.min(1, Math.max(0, q)) * (n - 1);
  const i = Math.floor(p);
  const a = sorted[i];
  const b = sorted[Math.min(n - 1, i + 1)];
  return a + (b - a) * (p - i);
}
function defaultPalette(scale) {
  return scale.palette ?? (scale.mid !== void 0 ? "redblue" : "viridis");
}
function resolveScale(scale = {}, sample = []) {
  const f = Math.fround;
  const diverging = scale.mid !== void 0;
  const mid = f(scale.mid ?? 0);
  const t2 = scale.transform ?? "linear";
  const transform = t2 === "linear" ? 0 : t2 === "sqrt" ? 1 : t2 === "log" ? 2 : 3;
  const pow = f(typeof t2 === "object" && t2.pow > 0 ? t2.pow : 1);
  let min = scale.min;
  let max = scale.max;
  if (min === void 0 || max === void 0) {
    const robust = scale.robust === void 0 ? [0.02, 0.98] : scale.robust === false ? [0, 1] : scale.robust;
    const sorted = new Float64Array(sample.length);
    for (let i = 0; i < sorted.length; i += 1) sorted[i] = diverging ? Math.abs(sample[i] - mid) : sample[i];
    sorted.sort();
    if (sorted.length === 0) {
      min ?? (min = 0);
      max ?? (max = 1);
    } else {
      min ?? (min = diverging ? 0 : quantile(sorted, robust[0]));
      max ?? (max = quantile(sorted, robust[1]));
    }
  }
  if (diverging) {
    min = Math.max(0, min);
    max = Math.max(0, max);
  }
  const lo = f(transformValue(f(min), transform, pow));
  const hi = f(transformValue(f(max), transform, pow));
  const palette = defaultPalette(scale);
  const top = buildLut(palette, scale.reverse);
  const split = scale.split;
  let lut = top;
  if (split) {
    lut = new Uint8Array(LUT_SIZE * 8);
    lut.set(top, 0);
    lut.set(buildLut(split.below, scale.reverse), LUT_SIZE * 4);
  }
  return {
    diverging,
    mid,
    transform,
    pow,
    lo,
    invSpan: hi > lo ? f(1 / (hi - lo)) : 0,
    min,
    max,
    hideBelow: scale.below === "hide",
    hideAbove: scale.above === "hide",
    steps: scale.steps !== void 0 && scale.steps >= 2 ? Math.floor(scale.steps) : 0,
    lut,
    lutRows: split ? 2 : 1,
    splitAt: split ? split.at : null,
    id: nextId++
  };
}
function rampPosition(s, v) {
  const f = Math.fround;
  let c;
  let negative = false;
  if (s.diverging) {
    const d = f(f(v) - s.mid);
    negative = d < 0;
    c = f(transformValue(Math.abs(d), s.transform, s.pow));
  } else {
    c = f(transformValue(f(v), s.transform, s.pow));
  }
  let n = f(f(c - s.lo) * s.invSpan);
  if (n < 0) {
    if (s.hideBelow) return -1;
    n = 0;
  }
  if (n > 1) {
    if (s.hideAbove) return -1;
    n = 1;
  }
  if (s.steps > 1) n = Math.min(Math.floor(f(n * s.steps)), s.steps - 1) / (s.steps - 1);
  return s.diverging ? 0.5 + (negative ? -0.5 : 0.5) * n : n;
}
function colorIndex(s, v) {
  const t2 = rampPosition(s, v);
  return t2 < 0 ? -1 : t2 * (LUT_SIZE - 1) + 0.5 | 0;
}
function rampStrength(s, t2) {
  return s.diverging ? Math.abs(t2 - 0.5) * 2 : t2;
}
var MAX_CONTOUR_LEVELS = 8;
var MAX_CONTOUR_PX = 8;
function resolveContours(contours, dpr, fallbackColor) {
  if (!contours) return null;
  const step = contours.step !== void 0 && contours.step > 0 && Number.isFinite(contours.step) ? Math.fround(contours.step) : 0;
  const list = (contours.levels ?? []).filter((v) => Number.isFinite(v)).sort((a2, b2) => a2 - b2).slice(0, MAX_CONTOUR_LEVELS);
  if (step === 0 && list.length === 0) return null;
  const levels = new Float32Array(MAX_CONTOUR_LEVELS);
  levels.set(list);
  const [r, g, b, a] = rgba(contours.color ?? fallbackColor);
  return {
    step,
    levels,
    count: step > 0 ? 0 : list.length,
    // 1 to 3 CSS pixels, whatever the screen's density.
    px: Math.max(1, Math.min(MAX_CONTOUR_PX, Math.round(Math.min(3, Math.max(1, contours.width ?? 1)) * dpr))),
    rgba: [Math.round(r), Math.round(g), Math.round(b), Math.round(a * 255)]
  };
}
function contourBand(c, v) {
  if (c.step > 0) return Math.floor(Math.fround(v / c.step));
  let n = 0;
  for (let i = 0; i < c.count; i += 1) if (v > c.levels[i]) n += 1;
  return n;
}
function dotSize(strength) {
  return 0.22 + 0.78 * strength;
}
var ELLIPSE_FEATHER = 0.35;
var ELLIPSE_MIN_RADIUS = 1.25;
var ELLIPSE_EDGE = 1 - ELLIPSE_FEATHER / 2;
function ellipseWidth(strength) {
  return 1 + 0.27 * strength;
}
function ellipseHeight(strength) {
  return Math.min(1, 0.12 + strength);
}
function beadSize(strength, rowPx) {
  return Math.max(1 / Math.max(rowPx, 1), 0.18 + 0.82 * strength);
}
function lutCss(s, index, row = 0) {
  const o = ((row < s.lutRows ? row : 0) * LUT_SIZE + index) * 4;
  return `rgba(${s.lut[o]},${s.lut[o + 1]},${s.lut[o + 2]},${(s.lut[o + 3] / 255).toFixed(3)})`;
}
function lutLuminance(s, index, row = 0) {
  const o = ((row < s.lutRows ? row : 0) * LUT_SIZE + index) * 4;
  return (0.299 * s.lut[o] + 0.587 * s.lut[o + 1] + 0.114 * s.lut[o + 2]) / 255;
}

// src/heatmap/paint2d.ts
var LITTLE_ENDIAN = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
var NO_BAND = 2147483647;
var SURFACE_PIXEL_BUDGET = 25e4;
var SMALL_SHAPE = 4;
var PLACE_PRECISION = 24e-8;
var FILL_FROM = 12;
var fround = Math.fround;
function pack(r, g, b, a) {
  return LITTLE_ENDIAN ? (a << 24 | b << 16 | g << 8 | r) >>> 0 : (r << 24 | g << 16 | b << 8 | a) >>> 0;
}
var INV_FEATHER = 1 / ELLIPSE_FEATHER;
function softInk(k, g) {
  const u = (k - ELLIPSE_EDGE) * Math.min(INV_FEATHER, g > 0 ? k / g : Infinity) + 0.5;
  return u <= 0 ? 1 : u >= 1 ? 0 : 1 - u * u * (3 - 2 * u);
}
function withAlpha(color, alpha) {
  return LITTLE_ENDIAN ? (color & 16777215 | alpha << 24) >>> 0 : (color & 4294967040 | alpha) >>> 0;
}
function surfaceStride(pixels) {
  return Math.max(1, Math.min(4, Math.ceil(Math.sqrt(pixels / SURFACE_PIXEL_BUDGET))));
}
var CanvasHeatPainter = class {
  constructor() {
    this.kind = "canvas2d";
    this.canvas = null;
    this.ctx = null;
    this.image = null;
    this.buf = null;
    this.bands = null;
    this.rowValues = new Float32Array(0);
    /** Per window column, for the cell row being painted: its color entry (-1: nothing to
     *  draw), its strength, and its contour band. */
    this.cellIndex = new Int16Array(0);
    this.cellStrength = new Float32Array(0);
    this.cellBand = new Int32Array(0);
    this.rowInk = new Float64Array(0);
    this.cellRx = new Float64Array(0);
    this.cellRy = new Float64Array(0);
    this.cellReach = new Float64Array(0);
    this.cellIrx = new Float64Array(0);
    this.cellIry = new Float64Array(0);
    this.colDx = new Float64Array(0);
    this.lut32 = new Uint32Array(LUT_SIZE * 2);
    this.lutId = -1;
  }
  paint(frame, scale, look) {
    const { wPx, hPx } = frame;
    if (!this.canvas) {
      this.canvas = document.createElement("canvas");
      this.ctx = this.canvas.getContext("2d");
    }
    const ctx = this.ctx;
    if (!ctx) return null;
    const { mark, contours } = look;
    const stride = mark === "surface" ? Math.min(contours ? 2 : 4, surfaceStride(wPx * hPx)) : 1;
    const width = Math.ceil(wPx / stride);
    const height = Math.ceil(hPx / stride);
    if (!this.image || this.image.width !== width || this.image.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.image = ctx.createImageData(width, height);
      this.buf = new Uint32Array(this.image.data.buffer);
      this.bands = null;
    }
    if (this.lutId !== scale.id) {
      this.lutId = scale.id;
      const src = scale.lut;
      for (let i = 0; i < LUT_SIZE * scale.lutRows; i += 1) this.lut32[i] = pack(src[i * 4], src[i * 4 + 1], src[i * 4 + 2], src[i * 4 + 3]);
    }
    if (mark === "surface" || mark === "smooth" && contours) this.paintField(frame, scale, look, stride, width, height);
    else if (mark === "smooth" || mark === "tiles" && !contours) this.paintCells(frame, scale, mark);
    else if (mark === "ellipses") this.paintEllipses(frame, scale, look);
    else this.paintShapes(frame, scale, look);
    ctx.putImageData(this.image, 0, 0);
    return { source: this.canvas, width, height, smooth: stride > 1 };
  }
  dispose() {
    this.canvas = null;
    this.ctx = null;
    this.image = null;
    this.buf = null;
    this.bands = null;
  }
  /** Tiles and bands: one color per cell and pixel row. */
  paintCells(frame, scale, mark) {
    const { win, wPx, hPx, ymap, xRuns, xRunCount } = frame;
    const buf = this.buf;
    const lut = this.lut32;
    const { data, rows } = win;
    const split = scale.lutRows === 2;
    const tiles = mark === "tiles";
    let prevRow = -2;
    let prevLut = -1;
    let prevOff = -1;
    for (let py = 0; py < hPx; py += 1) {
      const off = py * wPx;
      const wc = ymap[py * 2];
      if (wc < 0) {
        buf.fill(0, off, off + wPx);
        prevRow = -2;
        continue;
      }
      const lutOff = split && ymap[py * 2 + 1] < 0 ? LUT_SIZE : 0;
      const r = wc | 0;
      if (tiles) {
        if (r === prevRow && lutOff === prevLut) {
          buf.copyWithin(off, prevOff, prevOff + wPx);
          continue;
        }
        prevRow = r;
        prevLut = lutOff;
        prevOff = off;
      }
      buf.fill(0, off, off + wPx);
      for (let i = 0; i < xRunCount; i += 1) {
        const base = xRuns[i * 3] * rows;
        const v = tiles ? data[base + r] : blendRows(data, base, rows, wc);
        if (v < HEAT_EMPTY_BELOW) continue;
        const idx = colorIndex(scale, v);
        if (idx < 0) continue;
        const color = lut[lutOff + idx];
        const xa = off + xRuns[i * 3 + 1];
        const xb = off + xRuns[i * 3 + 2];
        if (xb - xa < FILL_FROM) for (let x = xa; x < xb; x += 1) buf[x] = color;
        else buf.fill(color, xa, xb);
      }
    }
  }
  /**
   * Beads and dots, and tiles under contour lines. A cell's color and size are worked out
   * once per cell row; each pixel row then draws what of the shape crosses it.
   */
  paintShapes(frame, scale, look) {
    const { win, wPx, hPx, xmap, ymap, xRuns, xRunCount } = frame;
    const buf = this.buf;
    const lut = this.lut32;
    const src = scale.lut;
    const { data, rows, cols } = win;
    const { mark, contours } = look;
    const split = scale.lutRows === 2;
    const bands = contours ? this.bands ?? (this.bands = new Int32Array(wPx * hPx)) : null;
    const beads = mark === "beads";
    const dots = mark === "dots";
    if (this.cellIndex.length < cols) {
      this.cellIndex = new Int16Array(cols);
      this.cellStrength = new Float32Array(cols);
      this.cellBand = new Int32Array(cols);
    }
    const cellIndex = this.cellIndex;
    const cellStrength = this.cellStrength;
    const cellBand = this.cellBand;
    let widest = 0;
    for (let i = 0; i < xRunCount; i += 1) widest = Math.max(widest, xmap[xRuns[i * 3 + 1] * 2 + 1]);
    let cached = -1;
    let flatRow = -1;
    let flatOff = -1;
    let flatLut = -1;
    for (let py = 0; py < hPx; py += 1) {
      const off = py * wPx;
      const wc = ymap[py * 2];
      if (wc < 0) {
        buf.fill(0, off, off + wPx);
        bands?.fill(NO_BAND, off, off + wPx);
        flatOff = -1;
        continue;
      }
      const signedHeight = ymap[py * 2 + 1];
      const lutOff = split && signedHeight < 0 ? LUT_SIZE : 0;
      const r = wc | 0;
      const rowPx = Math.abs(signedHeight);
      if (!beads && (!dots || rowPx < 3 || widest < 3)) {
        if (r === flatRow && lutOff === flatLut && flatOff >= 0) {
          buf.copyWithin(off, flatOff, flatOff + wPx);
          bands?.copyWithin(off, flatOff, flatOff + wPx);
          continue;
        }
        flatRow = r;
        flatOff = off;
        flatLut = lutOff;
      } else flatOff = -1;
      buf.fill(0, off, off + wPx);
      const fy = wc - r;
      const dy = (fy - 0.5) * rowPx;
      if (r !== cached) {
        cached = r;
        for (let i = 0; i < xRunCount; i += 1) {
          const c = xRuns[i * 3];
          const v = data[c * rows + r];
          cellIndex[c] = -1;
          cellBand[c] = NO_BAND;
          if (v < HEAT_EMPTY_BELOW) continue;
          if (contours) cellBand[c] = contourBand(contours, v);
          const t2 = rampPosition(scale, v);
          if (t2 < 0) continue;
          cellIndex[c] = t2 * (LUT_SIZE - 1) + 0.5 | 0;
          cellStrength[c] = rampStrength(scale, t2);
        }
      }
      if (bands) bands.fill(NO_BAND, off, off + wPx);
      for (let i = 0; i < xRunCount; i += 1) {
        const c = xRuns[i * 3];
        const xa = xRuns[i * 3 + 1];
        const xb = xRuns[i * 3 + 2];
        if (bands) bands.fill(cellBand[c], off + xa, off + xb);
        const idx = cellIndex[c];
        if (idx < 0) continue;
        const color = lut[lutOff + idx];
        if (beads) {
          if (Math.abs(fy - 0.5) > beadSize(cellStrength[c], rowPx) * 0.5) continue;
        } else if (dots) {
          const cellPx = xmap[xa * 2 + 1];
          const side = cellPx < rowPx ? cellPx : rowPx;
          if (side >= 3) {
            const radius = Math.max(0.75, 0.5 * side * dotSize(cellStrength[c]));
            const reach = radius + 0.5;
            if (Math.abs(dy) >= reach) continue;
            const slack = cellPx * (c + 1) * PLACE_PRECISION;
            const center = xa - (xmap[xa * 2] - c - 0.5) * cellPx;
            const outer = Math.sqrt(reach * reach - dy * dy) + slack;
            const from = Math.max(xa, Math.floor(center - outer) - 1);
            const to = Math.min(xb, Math.ceil(center + outer) + 2);
            let solidFrom = to;
            let solidTo = to;
            const core = radius - 0.5;
            if (core > 1 && core * core > dy * dy) {
              const inner = Math.sqrt(core * core - dy * dy) - 1 - slack;
              const sa = Math.max(from, Math.ceil(center - inner));
              const sb = Math.min(to, Math.floor(center + inner) + 1);
              if (inner > 0 && sb > sa) {
                solidFrom = sa;
                solidTo = sb;
              }
            }
            const o = (lutOff + idx) * 4;
            for (let px = from; px < to; px += 1) {
              if (px === solidFrom) {
                buf.fill(color, off + solidFrom, off + solidTo);
                px = solidTo - 1;
                continue;
              }
              const dx = (xmap[px * 2] - c - 0.5) * cellPx;
              const d2 = dx * dx + dy * dy;
              if (d2 >= reach * reach) continue;
              const cover = reach - Math.sqrt(d2);
              buf[off + px] = cover < 1 ? pack(src[o], src[o + 1], src[o + 2], Math.round(src[o + 3] * cover)) : color;
            }
            continue;
          }
        }
        if (xb - xa < FILL_FROM) for (let x = off + xa; x < off + xb; x += 1) buf[x] = color;
        else buf.fill(color, off + xa, off + xb);
      }
    }
    if (bands && contours) this.inkContours(bands, contours, wPx, hPx, contours.px);
  }
  /**
   * Ellipses. As for beads and dots, a cell's color and size are worked out once per cell
   * row, and each pixel row then draws what of the ellipse crosses it. They have a method
   * of their own: they keep more per cell and per pixel than the other marks need, and an
   * ellipse may ink the cells beside its own.
   */
  paintEllipses(frame, scale, look) {
    const { win, wPx, hPx, xmap, ymap, xRuns, xRunCount } = frame;
    const buf = this.buf;
    const lut = this.lut32;
    const src = scale.lut;
    const { data, rows, cols } = win;
    const { contours } = look;
    const split = scale.lutRows === 2;
    const bands = contours ? this.bands ?? (this.bands = new Int32Array(wPx * hPx)) : null;
    if (this.cellIndex.length < cols) {
      this.cellIndex = new Int16Array(cols);
      this.cellStrength = new Float32Array(cols);
      this.cellBand = new Int32Array(cols);
    }
    const cellIndex = this.cellIndex;
    const cellBand = this.cellBand;
    if (this.cellRx.length < xRunCount) {
      this.cellRx = new Float64Array(xRunCount);
      this.cellRy = new Float64Array(xRunCount);
      this.cellReach = new Float64Array(xRunCount);
      this.cellIrx = new Float64Array(xRunCount);
      this.cellIry = new Float64Array(xRunCount);
    }
    const cellRx = this.cellRx;
    const cellRy = this.cellRy;
    const cellReach = this.cellReach;
    const cellIrx = this.cellIrx;
    const cellIry = this.cellIry;
    let widest = 0;
    if (this.colDx.length < wPx) this.colDx = new Float64Array(wPx);
    const colDx = this.colDx;
    for (let i = 0; i < xRunCount; i += 1) {
      const c = xRuns[i * 3];
      const xa = xRuns[i * 3 + 1];
      const cellPx = xmap[xa * 2 + 1];
      if (cellPx > widest) widest = cellPx;
      for (let px = xa, xb = xRuns[i * 3 + 2]; px < xb; px += 1) colDx[px] = (xmap[px * 2] - c - 0.5) * cellPx;
    }
    const reaching = widest >= 3;
    if (reaching && this.rowInk.length < wPx) this.rowInk = new Float64Array(wPx);
    const rowInk = reaching ? this.rowInk : null;
    const inkEllipse = (off, run, xa, xb, lo, hi, c, dy, color, alpha) => {
      const rx = cellRx[run];
      const irx = cellIrx[run];
      const iry = cellIry[run];
      const least = rx < cellRy[run] ? rx : cellRy[run];
      const band = ELLIPSE_FEATHER > 1 / least ? ELLIPSE_FEATHER : 1 / least;
      const reach = ELLIPSE_EDGE + 0.5 * band;
      const core = ELLIPSE_EDGE - 0.5 * band;
      const qy = dy * iry;
      if (Math.abs(qy) >= reach) return;
      const first = colDx[xa];
      const last = colDx[xb - 1];
      const center = xa - first;
      const slack = xmap[xa * 2 + 1] * (c + 1) * PLACE_PRECISION;
      let from;
      let to;
      let solidFrom;
      let solidTo;
      if (rx * reach < SMALL_SHAPE) {
        const span = rx * reach + slack;
        from = Math.max(lo, Math.floor(center - span));
        to = Math.min(hi, Math.ceil(center + span) + 1);
        solidFrom = solidTo = to;
      } else {
        const outer = rx * Math.sqrt(reach * reach - qy * qy) + slack;
        from = Math.max(lo, Math.floor(center - outer) - 1);
        to = Math.min(hi, Math.ceil(center + outer) + 2);
        solidFrom = solidTo = to;
        if (core > 0 && core * core > qy * qy) {
          const inner = rx * Math.sqrt(core * core - qy * qy) - 1 - slack;
          const sa = Math.max(from, xa, Math.ceil(center - inner));
          const sb = Math.min(to, xb, Math.floor(center + inner) + 1);
          if (inner > 0 && sb > sa) {
            solidFrom = sa;
            solidTo = sb;
          }
        }
      }
      const reach2 = reach * reach;
      const core2 = core > 0 ? core * core : -1;
      const qy2 = qy * qy;
      const gy = qy * iry;
      const gy2 = gy * gy;
      for (let px = from; px < to; px += 1) {
        if (px === solidFrom) {
          buf.fill(color, off + solidFrom, off + solidTo);
          rowInk?.fill(1, solidFrom, solidTo);
          px = solidTo - 1;
          continue;
        }
        const own = px >= xa && px < xb;
        const qx = (own ? colDx[px] : px < xa ? px - xa + first : px - (xb - 1) + last) * irx;
        const k2 = qx * qx + qy2;
        if (k2 >= reach2) continue;
        let ink = 1;
        if (k2 > core2) {
          const gx = qx * irx;
          ink = softInk(Math.sqrt(k2), Math.sqrt(gx * gx + gy2));
        }
        if (ink <= 0) continue;
        if (rowInk) {
          const had = rowInk[px];
          if (own ? ink < had : ink <= had) continue;
          rowInk[px] = ink < 1 ? ink : 1;
        }
        buf[off + px] = ink < 1 ? withAlpha(color, Math.round(alpha * ink)) : color;
      }
    };
    let cached = -1;
    let cachedRowPx = -1;
    let flatRow = -1;
    let flatOff = -1;
    let flatLut = -1;
    for (let py = 0; py < hPx; py += 1) {
      const off = py * wPx;
      const wc = ymap[py * 2];
      if (wc < 0) {
        buf.fill(0, off, off + wPx);
        bands?.fill(NO_BAND, off, off + wPx);
        flatOff = -1;
        continue;
      }
      const signedHeight = ymap[py * 2 + 1];
      const lutOff = split && signedHeight < 0 ? LUT_SIZE : 0;
      const r = wc | 0;
      const rowPx = Math.abs(signedHeight);
      if (rowPx < 3) {
        if (r === flatRow && lutOff === flatLut && flatOff >= 0) {
          buf.copyWithin(off, flatOff, flatOff + wPx);
          bands?.copyWithin(off, flatOff, flatOff + wPx);
          continue;
        }
        flatRow = r;
        flatOff = off;
        flatLut = lutOff;
      } else flatOff = -1;
      buf.fill(0, off, off + wPx);
      rowInk?.fill(0, 0, wPx);
      const dy = (wc - r - 0.5) * rowPx;
      if (r !== cached || rowPx !== cachedRowPx) {
        cached = r;
        cachedRowPx = rowPx;
        for (let i = 0; i < xRunCount; i += 1) {
          const c = xRuns[i * 3];
          const v = data[c * rows + r];
          cellIndex[c] = -1;
          cellBand[c] = NO_BAND;
          if (v < HEAT_EMPTY_BELOW) continue;
          if (contours) cellBand[c] = contourBand(contours, v);
          const t2 = rampPosition(scale, v);
          if (t2 < 0) continue;
          cellIndex[c] = t2 * (LUT_SIZE - 1) + 0.5 | 0;
          const strength = rampStrength(scale, t2);
          if (rowPx < 3) {
            cellReach[i] = Infinity;
            continue;
          }
          const rx = Math.max(0.75, 0.5 * xmap[xRuns[i * 3 + 1] * 2 + 1] * ellipseWidth(strength));
          const ry = Math.max(ELLIPSE_MIN_RADIUS, 0.5 * rowPx * ellipseHeight(strength));
          cellRx[i] = rx;
          cellRy[i] = ry;
          cellIrx[i] = 1 / rx;
          cellIry[i] = 1 / ry;
          const least = rx < ry ? rx : ry;
          cellReach[i] = ry * (ELLIPSE_EDGE + 0.5 * (ELLIPSE_FEATHER > 1 / least ? ELLIPSE_FEATHER : 1 / least));
        }
      }
      if (bands) bands.fill(NO_BAND, off, off + wPx);
      for (let i = 0; i < xRunCount; i += 1) {
        const c = xRuns[i * 3];
        const xa = xRuns[i * 3 + 1];
        const xb = xRuns[i * 3 + 2];
        if (bands) bands.fill(cellBand[c], off + xa, off + xb);
        const idx = cellIndex[c];
        if (idx < 0) continue;
        if (Math.abs(dy) >= cellReach[i]) continue;
        const color = lut[lutOff + idx];
        if (cellReach[i] !== Infinity) {
          if (xmap[xa * 2 + 1] < 3) {
            const irx = cellIrx[i];
            const iry = cellIry[i];
            const qy = dy * iry;
            const qy2 = qy * qy;
            const gy = qy * iry;
            const gy2 = gy * gy;
            const alpha = src[(lutOff + idx) * 4 + 3];
            for (let px = xa; px < xb; px += 1) {
              const qx = colDx[px] * irx;
              const gx = qx * irx;
              const ink = softInk(Math.sqrt(qx * qx + qy2), Math.sqrt(gx * gx + gy2));
              if (ink <= 0) continue;
              if (rowInk) {
                if (ink < rowInk[px]) continue;
                rowInk[px] = ink;
              }
              buf[off + px] = ink < 1 ? withAlpha(color, Math.round(alpha * ink)) : color;
            }
            continue;
          }
          const lo = i > 0 && xRuns[i * 3 - 1] === xa ? xRuns[i * 3 - 2] : xa;
          const hi = i + 1 < xRunCount && xRuns[i * 3 + 4] === xb ? xRuns[i * 3 + 5] : xb;
          inkEllipse(off, i, xa, xb, lo, hi, c, dy, color, src[(lutOff + idx) * 4 + 3]);
          continue;
        }
        if (xb - xa < FILL_FROM) for (let x = off + xa; x < off + xb; x += 1) buf[x] = color;
        else buf.fill(color, off + xa, off + xb);
        rowInk?.fill(1, xa, xb);
      }
    }
    if (bands && contours) this.inkContours(bands, contours, wPx, hPx, contours.px);
  }
  /**
   * The surface, and bands under contour lines: a value per pixel.
   * `width` × `height` pixels of the image, each standing for `stride` pane pixels a side.
   */
  paintField(frame, scale, look, stride, width, height) {
    const { win, wPx, hPx, xmap, ymap, xRuns, xRunCount } = frame;
    const buf = this.buf;
    const lut = this.lut32;
    const { data, rows, cols } = win;
    const { contours } = look;
    const split = scale.lutRows === 2;
    const { diverging, transform, pow, lo, invSpan, mid, hideBelow, hideAbove, steps } = scale;
    const bands = contours ? this.bands ?? (this.bands = new Int32Array(width * height)) : null;
    const surface = look.mark === "surface";
    const step = contours ? contours.step : 0;
    const half = stride >> 1;
    let first = cols;
    let last = -1;
    for (let i = 0; i < xRunCount; i += 1) {
      const c = xRuns[i * 3];
      if (c < first) first = c;
      if (c > last) last = c;
    }
    first = Math.max(0, first - 1);
    last = Math.min(cols - 1, last + 1);
    if (surface && this.rowValues.length < cols) this.rowValues = new Float32Array(cols);
    const rowValues = this.rowValues;
    const top = cols - 1;
    for (let j = 0; j < height; j += 1) {
      const off = j * width;
      const py = Math.min(hPx - 1, j * stride + half);
      const wc = ymap[py * 2];
      if (wc < 0) {
        buf.fill(0, off, off + width);
        bands?.fill(NO_BAND, off, off + width);
        continue;
      }
      const lutOff = split && ymap[py * 2 + 1] < 0 ? LUT_SIZE : 0;
      const r = wc | 0;
      if (surface) for (let c = first; c <= last; c += 1) rowValues[c] = blendRows(data, c * rows, rows, wc);
      for (let i = 0; i < width; i += 1) {
        const at = off + i;
        buf[at] = 0;
        if (bands) bands[at] = NO_BAND;
        const px = Math.min(wPx - 1, i * stride + half);
        const xc = xmap[px * 2];
        if (xc < 0) continue;
        const c = xc | 0;
        let v;
        if (!surface) v = blendRows(data, c * rows, rows, wc);
        else {
          v = data[c * rows + r];
          if (v >= HEAT_EMPTY_BELOW) {
            const cx = xc - 0.5;
            const cf = Math.floor(cx);
            const a = rowValues[cf < 0 ? 0 : cf];
            const b = rowValues[cf >= top ? top : cf + 1];
            v = a < HEAT_EMPTY_BELOW ? b : b < HEAT_EMPTY_BELOW ? a : a + (b - a) * (cx - cf);
          }
        }
        if (v < HEAT_EMPTY_BELOW) continue;
        if (bands) bands[at] = step > 0 ? Math.floor(fround(v / step)) : contourBand(contours, v);
        let d = v;
        let negative = false;
        if (diverging) {
          d = fround(d - mid);
          if (d < 0) {
            negative = true;
            d = -d;
          }
        }
        if (transform !== 0) {
          const a = d < 0 ? -d : d;
          const m = fround(transform === 1 ? Math.sqrt(a) : transform === 2 ? Math.log(fround(1 + a)) : Math.pow(a, pow));
          d = d < 0 ? -m : m;
        }
        let n = fround(fround(d - lo) * invSpan);
        if (n < 0) {
          if (hideBelow) continue;
          n = 0;
        } else if (n > 1) {
          if (hideAbove) continue;
          n = 1;
        }
        if (steps > 1) n = Math.min(Math.floor(fround(n * steps)), steps - 1) / (steps - 1);
        const t2 = diverging ? 0.5 + (negative ? -0.5 : 0.5) * n : n;
        buf[at] = lut[lutOff + (t2 * (LUT_SIZE - 1) + 0.5 | 0)];
      }
    }
    if (bands && contours) this.inkContours(bands, contours, width, height, Math.max(1, Math.round(contours.px / stride)));
  }
  /** Ink every pixel whose value is in another band than a neighbour within `reach`
   *  pixels to its right or below: it sits on a contour line. */
  inkContours(bands, contours, width, height, reach) {
    const buf = this.buf;
    const ink = pack(contours.rgba[0], contours.rgba[1], contours.rgba[2], contours.rgba[3]);
    for (let py = 0; py < height; py += 1) {
      const off = py * width;
      for (let px = 0; px < width; px += 1) {
        const band = bands[off + px];
        if (band === NO_BAND) continue;
        for (let i = 1; i <= reach; i += 1) {
          const right = px + i < width ? bands[off + px + i] : NO_BAND;
          const below = py + i < height ? bands[off + i * width + px] : NO_BAND;
          if (right !== NO_BAND && right !== band || below !== NO_BAND && below !== band) {
            buf[off + px] = ink;
            break;
          }
        }
      }
    }
  }
};
function blendRows(data, base, rows, wc) {
  const rc = wc - 0.5;
  const fl = Math.floor(rc);
  const va = data[base + (fl < 0 ? 0 : fl)];
  const vb = data[base + (fl + 1 >= rows ? rows - 1 : fl + 1)];
  if (va < HEAT_EMPTY_BELOW) return vb;
  if (vb < HEAT_EMPTY_BELOW) return va;
  return va + (vb - va) * (rc - fl);
}

// src/heatmap/paintGl.ts
var MARK = { tiles: 0, smooth: 1, beads: 2, dots: 3, surface: 4, ellipses: 5 };
var VERTEX = `#version 300 es
void main() {
    vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
var FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D uData;
uniform sampler2D uX;
uniform sampler2D uY;
uniform sampler2D uLut;
uniform int uCanvasH;
uniform ivec2 uPane;
uniform int uRows;
uniform int uCols;
uniform int uMark;
uniform int uLutRows;
uniform int uTransform;
uniform float uPow;
uniform float uLo;
uniform float uInvSpan;
uniform float uMid;
uniform int uDiverging;
uniform int uHideBelow;
uniform int uHideAbove;
uniform int uSteps;
uniform int uContourPx;
uniform int uLevelCount;
uniform float uLevels[${MAX_CONTOUR_LEVELS}];
uniform float uContourStep;
uniform vec4 uContourColor;
out vec4 o;
const float EMPTY = -3.0e38;
const float EMPTY_BELOW = -1.0e38;
const float FEATHER = ${ELLIPSE_FEATHER};
const float EDGE = ${ELLIPSE_EDGE};
const float MIN_RADIUS = ${ELLIPSE_MIN_RADIUS};

float cell(int c, int r) {
    return texelFetch(uData, ivec2(r, c), 0).r;
}

float blendRows(int c, float wc) {
    float rc = wc - 0.5;
    float fl = floor(rc);
    float va = cell(c, clamp(int(fl), 0, uRows - 1));
    float vb = cell(c, clamp(int(fl) + 1, 0, uRows - 1));
    if (va < EMPTY_BELOW) return vb;
    if (vb < EMPTY_BELOW) return va;
    return va + (vb - va) * (rc - fl);
}

// The value shown at a pixel of the pane, and its map entries. EMPTY where there is none.
float valueAt(ivec2 p, out vec2 xs, out vec2 ys) {
    xs = vec2(-1.0);
    ys = vec2(-1.0);
    if (p.x < 0 || p.y < 0 || p.x >= uPane.x || p.y >= uPane.y) return EMPTY;
    xs = texelFetch(uX, ivec2(p.x, 0), 0).rg;
    ys = texelFetch(uY, ivec2(p.y, 0), 0).rg;
    if (xs.x < 0.0 || ys.x < 0.0) return EMPTY;
    int c = int(xs.x);
    if (uMark == 1) return blendRows(c, ys.x);
    float v = cell(c, int(ys.x));
    if (uMark != 4 || v < EMPTY_BELOW) return v;
    float cx = xs.x - 0.5;
    float cf = floor(cx);
    float a = blendRows(clamp(int(cf), 0, uCols - 1), ys.x);
    float b = blendRows(clamp(int(cf) + 1, 0, uCols - 1), ys.x);
    if (a < EMPTY_BELOW) return b;
    if (b < EMPTY_BELOW) return a;
    return a + (b - a) * (cx - cf);
}

int band(float v) {
    if (uContourStep > 0.0) return int(floor(v / uContourStep));
    int n = 0;
    for (int i = 0; i < ${MAX_CONTOUR_LEVELS}; i++) {
        if (i < uLevelCount && v > uLevels[i]) n++;
    }
    return n;
}

float curve(float v) {
    if (uTransform == 0) return v;
    float a = abs(v);
    float t = uTransform == 1 ? sqrt(a) : uTransform == 2 ? log(1.0 + a) : pow(a, uPow);
    return v < 0.0 ? -t : t;
}

float rampPosition(float v) {
    float n;
    bool negative = false;
    if (uDiverging == 1) {
        float d = v - uMid;
        negative = d < 0.0;
        n = (curve(abs(d)) - uLo) * uInvSpan;
    } else {
        n = (curve(v) - uLo) * uInvSpan;
    }
    if (n < 0.0) {
        if (uHideBelow == 1) return -1.0;
        n = 0.0;
    }
    if (n > 1.0) {
        if (uHideAbove == 1) return -1.0;
        n = 1.0;
    }
    if (uSteps > 1) n = min(floor(n * float(uSteps)), float(uSteps - 1)) / float(uSteps - 1);
    return uDiverging == 1 ? 0.5 + (negative ? -0.5 : 0.5) * n : n;
}

float strengthOf(float t) {
    return uDiverging == 1 ? abs(t - 0.5) * 2.0 : t;
}

// How much of a pixel a disc or an ellipse inks, from the pixel's offset from its center.
// A hard shape has an edge a pixel wide. A soft one fades over the outer FEATHER of its
// radius, or over a pixel where that is wider, around the same middle (EDGE).
float roundInk(vec2 d, vec2 radii, bool soft) {
    vec2 q = d / radii;
    float k = length(q);
    float g = length(q / radii);
    // The distance to the edge, to the first order: exact for a disc.
    if (!soft) return clamp(0.5 - (g > 0.0 ? k * (k - 1.0) / g : -min(radii.x, radii.y)), 0.0, 1.0);
    // g / k is the length of one pixel, measured in radii.
    float band = k > 0.0 ? max(FEATHER, g / k) : FEATHER;
    float u = clamp((k - (EDGE - 0.5 * band)) / band, 0.0, 1.0);
    return 1.0 - u * u * (3.0 - 2.0 * u);
}

vec2 ellipseRadii(float cellW, float rowPx, float strength) {
    return max(vec2(0.75, MIN_RADIUS), 0.5 * vec2(cellW * (1.0 + 0.27 * strength), rowPx * min(1.0, 0.12 + strength)));
}

// The window column at a pixel column of the pane: -1 between cells, -2 off the pane.
int columnAt(int x) {
    if (x < 0 || x >= uPane.x) return -2;
    float c = texelFetch(uX, ivec2(x, 0), 0).r;
    return c < 0.0 ? -1 : int(c);
}

void main() {
    o = vec4(0.0);
    ivec2 fc = ivec2(gl_FragCoord.xy);
    ivec2 p = ivec2(fc.x, uCanvasH - 1 - fc.y);
    vec2 xs;
    vec2 ys;
    float v = valueAt(p, xs, ys);
    bool empty = v < EMPTY_BELOW;
    // An empty cell shows nothing of its own, but an ellipse beside it may reach into it.
    if (empty && (uMark != 5 || xs.x < 0.0 || ys.x < 0.0)) return;
    if (!empty && uContourPx > 0) {
        int own = band(v);
        vec2 tx;
        vec2 ty;
        for (int i = 1; i <= ${MAX_CONTOUR_PX}; i++) {
            if (i > uContourPx) break;
            float right = valueAt(p + ivec2(i, 0), tx, ty);
            float below = valueAt(p + ivec2(0, i), tx, ty);
            if ((right >= EMPTY_BELOW && band(right) != own) || (below >= EMPTY_BELOW && band(below) != own)) {
                o = uContourColor;
                return;
            }
        }
    }
    float t = empty ? -1.0 : rampPosition(v);
    if (t < 0.0 && uMark != 5) return;
    float rowPx = abs(ys.y);
    float fy = ys.x - floor(ys.x);
    float cover = 1.0;
    if (uMark == 2) {
        float size = max(1.0 / max(rowPx, 1.0), 0.18 + 0.82 * strengthOf(t));
        if (abs(fy - 0.5) > size * 0.5) return;
    } else if (uMark == 3) {
        float cellW = xs.y;
        float side = min(cellW, rowPx);
        if (side >= 3.0) {
            vec2 d = vec2((xs.x - floor(xs.x) - 0.5) * cellW, (fy - 0.5) * rowPx);
            cover = roundInk(d, vec2(max(0.75, 0.5 * side * (0.22 + 0.78 * strengthOf(t)))), false);
            if (cover <= 0.0) return;
        }
    } else if (uMark == 5) {
        float cellW = xs.y;
        float fx = xs.x - floor(xs.x);
        float dy = (fy - 0.5) * rowPx;
        // Every column has its ellipse, however narrow: seen from far, a level is still one
        // mark per column, each as tall as its value. Only a row too thin for one is filled.
        if (t < 0.0) cover = 0.0;
        else if (rowPx >= 3.0) cover = roundInk(vec2((fx - 0.5) * cellW, dy), ellipseRadii(cellW, rowPx, strengthOf(t)), true);
        // The ellipses of the cells on each side reach into this one when they are wider
        // than their cell. Where two meet, the pixel shows the one that inks it more. A
        // pixel its own cell inks whole has nothing to gain from them, and in a row too
        // thin for ellipses no cell reaches out: neither looks.
        int own = int(xs.x);
        for (int s = 0; s < 2; s++) {
            if (cover >= 1.0 || rowPx < 3.0) break;
            int side = s == 0 ? -1 : 1;
            // The pixel column just past this cell's edge: placed from where the pixel sits
            // in the cell, then stepped onto the exact one.
            int n = int(floor(float(p.x) + 1.0 + (side < 0 ? -fx : 1.0 - fx) * cellW)) + (side < 0 ? -1 : 0);
            for (int i = 0; i < 4; i++) {
                if (columnAt(n) == own) n += side;
                else if (columnAt(n - side) != own) n -= side;
                else break;
            }
            if (n < 0 || n >= uPane.x) continue;
            vec2 nxs = texelFetch(uX, ivec2(n, 0), 0).rg;
            // An ellipse under 3 pixels wide keeps to its cell: it has no edge to speak of
            // past it. So does every cell of a row too thin for ellipses.
            if (nxs.x < 0.0 || min(nxs.y, rowPx) < 3.0) continue;
            float nv = cell(int(nxs.x), int(ys.x));
            if (nv < EMPTY_BELOW) continue;
            float nt = rampPosition(nv);
            if (nt < 0.0) continue;
            float ink = roundInk(vec2(float(p.x - n) + (nxs.x - floor(nxs.x) - 0.5) * nxs.y, dy), ellipseRadii(nxs.y, rowPx, strengthOf(nt)), true);
            if (ink > cover) {
                cover = ink;
                t = nt;
            }
        }
        if (cover <= 0.0) return;
    }
    int lutRow = uLutRows == 2 && ys.y < 0.0 ? 1 : 0;
    vec4 k = texelFetch(uLut, ivec2(int(t * ${LUT_SIZE - 1}.0 + 0.5), lutRow), 0);
    o = vec4(k.rgb * k.a, k.a) * cover;
}`;
var UNIFORMS = [
  "uData",
  "uX",
  "uY",
  "uLut",
  "uCanvasH",
  "uPane",
  "uRows",
  "uCols",
  "uMark",
  "uLutRows",
  "uTransform",
  "uPow",
  "uLo",
  "uInvSpan",
  "uMid",
  "uDiverging",
  "uHideBelow",
  "uHideAbove",
  "uSteps",
  "uContourPx",
  "uLevelCount",
  "uLevels",
  "uContourStep",
  "uContourColor"
];
var SharedContext = class {
  constructor(canvas, gl) {
    this.program = null;
    this.uniforms = {};
    this.lost = false;
    this.failed = false;
    /** Counts the context's lives: every texture made in an earlier one is gone. */
    this.generation = 1;
    this.maxTexture = 2048;
    this.restored = /* @__PURE__ */ new Set();
    this.canvas = canvas;
    this.gl = gl;
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.lost = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      this.lost = false;
      this.generation += 1;
      this.build();
      for (const cb of [...this.restored]) cb();
    });
    this.build();
  }
  build() {
    const gl = this.gl;
    const compile = (type, src) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (gl.getShaderParameter(s, gl.COMPILE_STATUS)) return s;
      console.warn("[vela] heatmap shader failed to compile; using the canvas painter.", gl.getShaderInfoLog(s));
      gl.deleteShader(s);
      return null;
    };
    this.program = null;
    const vs = compile(gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    const program = vs && fs ? gl.createProgram() : null;
    if (!program || !vs || !fs) {
      this.failed = true;
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("[vela] heatmap shader failed to link; using the canvas painter.", gl.getProgramInfoLog(program));
      this.failed = true;
      return;
    }
    this.failed = false;
    this.program = program;
    for (const name of UNIFORMS) this.uniforms[name] = gl.getUniformLocation(program, name);
    gl.useProgram(program);
    gl.uniform1i(this.uniforms.uData, 0);
    gl.uniform1i(this.uniforms.uX, 1);
    gl.uniform1i(this.uniforms.uY, 2);
    gl.uniform1i(this.uniforms.uLut, 3);
    this.maxTexture = Math.min(8192, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
  }
};
var shared;
var software = false;
var SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software|basic render/i;
function rendererName(gl) {
  const plain = String(gl.getParameter(gl.RENDERER) ?? "");
  if (!/^webkit webgl$/i.test(plain.trim()) && plain !== "") return plain;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return String((info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null) ?? plain);
}
function sharedContext() {
  if (shared !== void 0) return shared;
  shared = null;
  if (typeof document === "undefined") return null;
  const attributes = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false };
  try {
    const canvas = document.createElement("canvas");
    let gl = canvas.getContext("webgl2", { ...attributes, failIfMajorPerformanceCaveat: true });
    if (!gl) {
      gl = canvas.getContext("webgl2", attributes);
      software = gl !== null;
    }
    if (gl && !software) software = SOFTWARE_RENDERER.test(rendererName(gl));
    if (gl) {
      const ctx = new SharedContext(canvas, gl);
      if (!ctx.failed) shared = ctx;
    }
  } catch {
    shared = null;
  }
  return shared;
}
function gpuHeatmapAvailable(force = false) {
  const s = sharedContext();
  return s !== null && !s.failed && (force || !software);
}
function gpuHeatmapMaxSide() {
  return sharedContext()?.maxTexture ?? 0;
}
var GlHeatPainter = class {
  /** `onRestored` runs when a lost context came back: ask for a repaint. */
  constructor(onRestored = () => {
  }) {
    this.kind = "webgl2";
    this.generation = 0;
    this.texData = null;
    this.texX = null;
    this.texY = null;
    this.texLut = null;
    this.dataKey = "";
    this.winRev = 0;
    this.xSize = 0;
    this.ySize = 0;
    this.lutId = -1;
    this.onRestored = onRestored;
    sharedContext()?.restored.add(this.onRestored);
  }
  paint(frame, scale, look) {
    const s = sharedContext();
    if (!s || s.lost || s.failed || !s.program || s.gl.isContextLost()) return null;
    const gl = s.gl;
    const { win, wPx, hPx } = frame;
    if (win.rows > s.maxTexture || win.cols > s.maxTexture || wPx > s.maxTexture || hPx > s.maxTexture) return null;
    if (this.generation !== s.generation) {
      this.generation = s.generation;
      this.texData = this.texX = this.texY = this.texLut = null;
      this.dataKey = "";
      this.xSize = this.ySize = 0;
      this.lutId = -1;
    }
    if (s.canvas.width < wPx || s.canvas.height < hPx) {
      s.canvas.width = Math.max(s.canvas.width, wPx);
      s.canvas.height = Math.max(s.canvas.height, hPx);
    }
    const canvasH = s.canvas.height;
    gl.viewport(0, canvasH - hPx, wPx, hPx);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, canvasH - hPx, wPx, hPx);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(s.program);
    gl.activeTexture(gl.TEXTURE0);
    this.texData ?? (this.texData = this.texture(gl));
    gl.bindTexture(gl.TEXTURE_2D, this.texData);
    const key = `${win.id}:${win.rows}:${win.cols}`;
    if (key !== this.dataKey || win.rev !== this.winRev) {
      const patch = key === this.dataKey && win.rev === this.winRev + 1 ? win.patch : null;
      if (patch) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, patch[0], win.rows, patch[1] - patch[0] + 1, gl.RED, gl.FLOAT, win.data.subarray(patch[0] * win.rows, (patch[1] + 1) * win.rows));
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, win.rows, win.cols, 0, gl.RED, gl.FLOAT, win.data.subarray(0, win.rows * win.cols));
      }
      this.dataKey = key;
      this.winRev = win.rev;
    }
    gl.activeTexture(gl.TEXTURE1);
    this.texX ?? (this.texX = this.texture(gl));
    gl.bindTexture(gl.TEXTURE_2D, this.texX);
    if (this.xSize !== wPx) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, wPx, 1, 0, gl.RG, gl.FLOAT, frame.xmap.subarray(0, wPx * 2));
      this.xSize = wPx;
    } else {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, wPx, 1, gl.RG, gl.FLOAT, frame.xmap.subarray(0, wPx * 2));
    }
    gl.activeTexture(gl.TEXTURE2);
    this.texY ?? (this.texY = this.texture(gl));
    gl.bindTexture(gl.TEXTURE_2D, this.texY);
    if (this.ySize !== hPx) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, hPx, 1, 0, gl.RG, gl.FLOAT, frame.ymap.subarray(0, hPx * 2));
      this.ySize = hPx;
    } else {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, hPx, 1, gl.RG, gl.FLOAT, frame.ymap.subarray(0, hPx * 2));
    }
    gl.activeTexture(gl.TEXTURE3);
    this.texLut ?? (this.texLut = this.texture(gl));
    gl.bindTexture(gl.TEXTURE_2D, this.texLut);
    if (this.lutId !== scale.id) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, LUT_SIZE, scale.lutRows, 0, gl.RGBA, gl.UNSIGNED_BYTE, scale.lut.subarray(0, LUT_SIZE * 4 * scale.lutRows));
      this.lutId = scale.id;
    }
    const u = s.uniforms;
    gl.uniform1i(u.uCanvasH, canvasH);
    gl.uniform2i(u.uPane, wPx, hPx);
    gl.uniform1i(u.uRows, win.rows);
    gl.uniform1i(u.uCols, win.cols);
    gl.uniform1i(u.uMark, MARK[look.mark]);
    gl.uniform1i(u.uLutRows, scale.lutRows);
    gl.uniform1i(u.uTransform, scale.transform);
    gl.uniform1f(u.uPow, scale.pow);
    gl.uniform1f(u.uLo, scale.lo);
    gl.uniform1f(u.uInvSpan, scale.invSpan);
    gl.uniform1f(u.uMid, scale.mid);
    gl.uniform1i(u.uDiverging, scale.diverging ? 1 : 0);
    gl.uniform1i(u.uHideBelow, scale.hideBelow ? 1 : 0);
    gl.uniform1i(u.uHideAbove, scale.hideAbove ? 1 : 0);
    gl.uniform1i(u.uSteps, scale.steps);
    const contours = look.contours;
    gl.uniform1i(u.uContourPx, contours ? contours.px : 0);
    if (contours) {
      const [r, g, b, a] = contours.rgba;
      gl.uniform1i(u.uLevelCount, contours.count);
      gl.uniform1fv(u.uLevels, contours.levels);
      gl.uniform1f(u.uContourStep, contours.step);
      gl.uniform4f(u.uContourColor, r * a / 65025, g * a / 65025, b * a / 65025, a / 255);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return { source: s.canvas, width: wPx, height: hPx, smooth: false };
  }
  dispose() {
    const s = sharedContext();
    if (!s) return;
    s.restored.delete(this.onRestored);
    if (this.generation === s.generation && !s.lost) {
      for (const t2 of [this.texData, this.texX, this.texY, this.texLut]) if (t2) s.gl.deleteTexture(t2);
    }
    this.texData = this.texX = this.texY = this.texLut = null;
  }
  texture(gl) {
    const t2 = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t2);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t2;
  }
};

// src/heatmap/layer.ts
var AUTO_BOUNDS_MS = 1e3;
var CANVAS_MAX_SIDE = 8192;
var LABEL_MIN_W = 30;
var LABEL_MIN_H = 10;
var LABEL_BUDGET = 2500;
var layersByRenderer = /* @__PURE__ */ new WeakMap();
function heatmapLayersOn(coords) {
  return layersByRenderer.get(coords);
}
function isPayload(data) {
  const p = data;
  return !!p && typeof p === "object" && typeof p.grid?.column === "function" && typeof p.view === "object";
}
function gapOf(view) {
  const g = view.gap;
  const pair = typeof g === "number" ? [g, g] : g ?? [0, 0];
  if (view.mark === "surface") return [0, 0];
  return view.mark === "smooth" ? [pair[0], 0] : pair;
}
var HeatmapLayer = class {
  constructor() {
    /** Set by each paint, cleared when the heatmap has nothing to show. */
    this.shown = null;
    this.canvas = null;
    this.ctx = null;
    this.framer = new HeatFramer();
    this.gl = null;
    this.cpu = null;
    this.home = null;
    this.payload = null;
    this.scale = null;
    this.scaleKey = "";
    this.scaleGrid = null;
    this.scaleVersion = -1;
    this.scaleStructure = -1;
    this.scaleAt = 0;
    this.boundsTimer = null;
    /** Whether the canvas holds anything to clear. */
    this.inked = false;
  }
  mount(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
  }
  render(args) {
    const ctx = this.ctx;
    const canvas = this.canvas;
    if (!ctx || !canvas) return;
    if (!this.home) {
      this.home = args.coords;
      let set = layersByRenderer.get(args.coords);
      if (!set) layersByRenderer.set(args.coords, set = /* @__PURE__ */ new Set());
      set.add(this);
    }
    const payload = isPayload(args.data) ? args.data : null;
    this.payload = payload;
    if (this.inked) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      this.inked = false;
    }
    this.shown = null;
    if (!payload) {
      this.release();
      return;
    }
    const { grid, view } = payload;
    const scale = this.resolve(payload, args.nowMs);
    const lastClose = args.bars[args.bars.length - 1]?.close;
    const splitPrice = scale.splitAt === "last" ? lastClose ?? null : scale.splitAt;
    const wantGl = view.backend !== "canvas2d" && gpuHeatmapAvailable(view.backend === "webgl2");
    const frame = this.framer.compute({
      grid,
      coords: args.coords,
      scale: args.scale,
      bounds: args.bounds,
      gap: gapOf(view),
      extendLast: view.extendLast === true,
      maxSide: wantGl ? gpuHeatmapMaxSide() : CANVAS_MAX_SIDE,
      splitPrice
    });
    if (!frame) return;
    const mark = view.mark ?? "tiles";
    const look = { mark, contours: resolveContours(view.contours, frame.dpr, args.theme.textColor) };
    let image = null;
    let painter = "webgl2";
    if (wantGl) image = (this.gl ?? (this.gl = new GlHeatPainter(() => this.repaint()))).paint(frame, scale, look);
    if (!image && view.backend !== "webgl2") {
      image = (this.cpu ?? (this.cpu = new CanvasHeatPainter())).paint(frame, scale, look);
      painter = "canvas2d";
    }
    if (!image) return;
    this.inked = true;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = Math.min(1, Math.max(0, view.opacity ?? 1));
    ctx.imageSmoothingEnabled = image.smooth;
    ctx.drawImage(image.source, 0, 0, image.width, image.height, 0, frame.topPx, frame.wPx, frame.hPx);
    ctx.globalAlpha = 1;
    const format = view.format ?? ((v) => args.i18n.format.compact(v, { decimals: 2 }));
    this.shown = { frame, scale, grid, view, bounds: args.bounds, format, stamp: args.nowMs, painter, splitPrice };
    if (!view.labels && !view.profile) return;
    beginPlotFrame(ctx, frame.dpr);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, args.bounds.top, args.coords.width, args.bounds.height);
    ctx.clip();
    if (view.profile) this.paintProfile(ctx, args, this.shown, splitPrice);
    if (view.labels && mark !== "smooth" && mark !== "surface") this.paintLabels(ctx, this.shown, args.theme);
    ctx.restore();
  }
  /** Ask the chart for a frame (a restored GPU context, color bounds that are due). */
  repaint() {
    this.payload?.poke();
  }
  /**
   * Let go of everything held for the heatmap that was shown: the window of its cells,
   * the painters' buffers and textures, its scale. The layer outlives the heatmap (a
   * type's base layer lives as long as the chart), and would keep its grid reachable.
   */
  release() {
    if (this.boundsTimer !== null) clearTimeout(this.boundsTimer);
    this.boundsTimer = null;
    this.framer.reset();
    this.gl?.dispose();
    this.cpu?.dispose();
    this.gl = null;
    this.cpu = null;
    this.scale = null;
    this.scaleGrid = null;
    this.scaleKey = "";
  }
  destroy() {
    if (this.home) layersByRenderer.get(this.home)?.delete(this);
    this.release();
    this.shown = null;
    this.payload = null;
    this.canvas = null;
    this.ctx = null;
  }
  resolve(payload, nowMs) {
    const options = payload.view.scale ?? {};
    const grid = payload.grid;
    const key = JSON.stringify(options);
    const auto = options.min === void 0 || options.max === void 0;
    const changed2 = grid.version !== this.scaleVersion;
    const due = auto && changed2 && (grid.structure !== this.scaleStructure || nowMs - this.scaleAt >= AUTO_BOUNDS_MS);
    if (!this.scale || key !== this.scaleKey || grid !== this.scaleGrid || due) {
      this.scale = resolveScale(options, auto ? grid.sample() : []);
      this.scaleKey = key;
      this.scaleGrid = grid;
      this.scaleVersion = grid.version;
      this.scaleStructure = grid.structure;
      this.scaleAt = nowMs;
    } else if (auto && changed2 && this.boundsTimer === null) {
      this.boundsTimer = setTimeout(() => {
        this.boundsTimer = null;
        this.repaint();
      }, AUTO_BOUNDS_MS);
    }
    return this.scale;
  }
  /** Each cell's value inside it, where the cell is large enough to hold the text. */
  paintLabels(ctx, shown, theme) {
    const { frame, scale, view, format } = shown;
    const { win, ymap, xRuns, xRunCount, hPx, dpr, topPx } = frame;
    const onBackground = view.mark === "beads" || view.mark === "dots" || view.mark === "ellipses";
    const fixed = (typeof view.labels === "object" ? view.labels.color : void 0) ?? (onBackground ? theme.textColor : void 0);
    ctx.font = `10px ${theme.fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let budget = LABEL_BUDGET;
    for (let ya = 0; ya < hPx && budget > 0; ) {
      const wc = ymap[ya * 2];
      const r = Math.floor(wc);
      let yb = ya + 1;
      while (yb < hPx && Math.floor(ymap[yb * 2]) === r) yb += 1;
      if (wc >= 0 && (yb - ya) / dpr >= LABEL_MIN_H) {
        const lutRow = ymap[ya * 2 + 1] < 0 ? 1 : 0;
        const cy = (topPx + (ya + yb) / 2) / dpr;
        for (let i = 0; i < xRunCount && budget > 0; i += 1) {
          const w = (xRuns[i * 3 + 2] - xRuns[i * 3 + 1]) / dpr;
          if (w < LABEL_MIN_W) continue;
          const v = win.data[xRuns[i * 3] * win.rows + r];
          if (v < HEAT_EMPTY_BELOW) continue;
          const idx = colorIndex(scale, v);
          if (idx < 0) continue;
          const text = format(v);
          if (text.length * 6 > w - 4) continue;
          ctx.fillStyle = fixed ?? (lutLuminance(scale, idx, lutRow) > 0.55 ? "#000000" : "#ffffff");
          ctx.fillText(text, (xRuns[i * 3 + 1] + xRuns[i * 3 + 2]) / 2 / dpr, cy);
          budget -= 1;
        }
      }
      ya = yb;
    }
  }
  /** The newest column as bars against the right edge, colored like its cells. */
  paintProfile(ctx, args, shown, splitPrice) {
    const { grid, scale, view, frame } = shown;
    const col = grid.column(0, grid.firstIndex + grid.size - 1);
    if (!col || col.values.length === 0) return;
    const share = typeof view.profile === "object" && view.profile.width ? view.profile.width : 0.12;
    const maxW = args.coords.width * Math.min(0.6, Math.max(0.02, share));
    const right = args.coords.width;
    const group = frame.win.rowFactor;
    const from = Math.max(col.row0, frame.win.r0 * group);
    const to = Math.min(col.row0 + col.values.length, (frame.win.r0 + frame.win.rows) * group);
    ctx.globalAlpha = 0.85 * Math.min(1, Math.max(0, view.opacity ?? 1));
    for (let row = Math.floor(from / group) * group; row < to; row += group) {
      let v = -Infinity;
      let any = false;
      for (let k = Math.max(row, col.row0); k < Math.min(row + group, col.row0 + col.values.length); k += 1) {
        const x = col.values[k - col.row0];
        if (x < HEAT_EMPTY_BELOW) continue;
        if (!any || Math.abs(x) > Math.abs(v)) v = x;
        any = true;
      }
      if (!any) continue;
      const t2 = rampPosition(scale, v);
      if (t2 < 0) continue;
      const low = grid.rowLow(row);
      const high = grid.rowLow(row + group);
      const y0 = args.coords.priceToY(high, args.scale, args.bounds);
      const y1 = args.coords.priceToY(low, args.scale, args.bounds);
      const top = Math.min(y0, y1);
      const h = Math.max(1 / frame.dpr, Math.abs(y1 - y0) - (Math.abs(y1 - y0) > 3 ? 1 : 0));
      const w = Math.max(1, maxW * rampStrength(scale, t2));
      ctx.fillStyle = lutCss(scale, t2 * 255 + 0.5 | 0, splitPrice !== null && (low + high) / 2 < splitPrice ? 1 : 0);
      ctx.fillRect(right - w, top, w, h);
    }
    ctx.globalAlpha = 1;
  }
};

// src/heatmap/overlay.ts
var HEATMAP_OVERLAY_ID = "vela.heatmap.overlay";
var BAR_W = 10;
var BAR_H = 112;
var LEGEND_CLEARANCE = 34;
var PAD = 8;
var MAG_COLS = 5;
var MAG_ROWS = 7;
var MAG_CELL_W = 46;
var MAG_CELL_H = 18;
var MAG_GUTTER = 62;
function priceText(i18n, price, rowSpan) {
  const span = Math.abs(rowSpan);
  const decimals = span >= 1 || span === 0 ? Number.isInteger(span) && Number.isInteger(price) ? 0 : 2 : Math.min(8, Math.ceil(-Math.log10(span)) + 1);
  return i18n.format.price(price, { decimals });
}
function plate(ctx, theme, x, y, w, h) {
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = theme.background;
  ctx.beginPath();
  ctx.roundRect?.(x, y, w, h, 4);
  if (!ctx.roundRect) ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = theme.borderColor;
  ctx.lineWidth = 1;
  ctx.stroke();
}
var HeatmapOverlay = class {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.pending = null;
    this.inked = false;
    /** The frame clock of the latest DATA frame (a pointer move repaints this layer alone). */
    this.dataStamp = NaN;
  }
  mount(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
  }
  render(args) {
    const first = this.pending === null;
    this.pending = args;
    if (first) queueMicrotask(() => this.paint());
  }
  /**
   * No opinion on the base painting. The renderer asks this of every layer on a data
   * frame and never on a pointer-only frame, which is how this layer tells the two
   * apart: a heatmap that painted in the latest data frame is on screen, and one that
   * did not (hidden, or its pane folded) is not, however long ago it last painted.
   */
  modulateBase(args) {
    this.dataStamp = args.nowMs;
    return null;
  }
  destroy() {
    this.pending = null;
    this.canvas = null;
    this.ctx = null;
  }
  paint() {
    const args = this.pending;
    this.pending = null;
    const ctx = this.ctx;
    const canvas = this.canvas;
    if (!args || !ctx || !canvas) return;
    if (this.inked) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      this.inked = false;
    }
    const layers = heatmapLayersOn(args.coords);
    if (!layers || layers.size === 0) return;
    beginPlotFrame(ctx, args.coords.dpr);
    let hover = null;
    for (const layer of layers) {
      const shown = layer.shown;
      if (!shown || shown.stamp !== this.dataStamp) continue;
      if (shown.view.colorbar) {
        this.paintColorbar(ctx, args, shown);
        this.inked = true;
      }
      const cursor = args.cursor;
      if (cursor && (shown.view.hover ?? "readout") !== "none") {
        const cell = frameCellAt(shown.frame, cursor.x, cursor.y);
        if (cell) hover = { shown, cell };
      }
    }
    if (hover && args.cursor) {
      this.inked = true;
      const { shown, cell } = hover;
      ctx.strokeStyle = args.theme.textColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(cell.x0 + 0.5, cell.y0 + 0.5, Math.max(1, cell.x1 - cell.x0 - 1), Math.max(1, cell.y1 - cell.y0 - 1));
      if (shown.view.hover === "magnifier") this.paintMagnifier(ctx, args, shown, cell);
      else this.paintReadout(ctx, args, shown, cell);
    }
  }
  /** The price span of a window row. */
  rowPrices(shown, r) {
    const { win } = shown.frame;
    const row = (win.r0 + r) * win.rowFactor;
    return [shown.grid.rowLow(row), shown.grid.rowLow(row + win.rowFactor)];
  }
  paintReadout(ctx, args, shown, cell) {
    const [low, high] = this.rowPrices(shown, cell.r);
    const value = cell.value === null ? "—" : shown.format(cell.value);
    const range = `${priceText(args.i18n, low, high - low)} – ${priceText(args.i18n, high, high - low)}`;
    const font = args.theme.fontFamily;
    ctx.font = `600 11px ${font}`;
    const wValue = ctx.measureText(value).width;
    ctx.font = `10px ${font}`;
    const wRange = ctx.measureText(range).width;
    const w = Math.max(wValue, wRange) + PAD * 2;
    const h = 36;
    const cursor = args.cursor;
    let x = cursor.x + 14;
    let y = cursor.y + 14;
    if (x + w > args.coords.width - 2) x = cursor.x - 14 - w;
    if (y + h > shown.bounds.top + shown.bounds.height - 2) y = cursor.y - 14 - h;
    plate(ctx, args.theme, x, y, w, h);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    if (cell.value !== null) {
      const idx = colorIndex(shown.scale, cell.value);
      if (idx >= 0) {
        ctx.fillStyle = lutCss(shown.scale, idx, cell.below ? 1 : 0);
        ctx.fillRect(x + 1, y + 4, 3, h - 8);
      }
    }
    ctx.fillStyle = args.theme.textColor;
    ctx.font = `600 11px ${font}`;
    ctx.fillText(value, x + PAD, y + 12);
    ctx.globalAlpha = 0.7;
    ctx.font = `10px ${font}`;
    ctx.fillText(range, x + PAD, y + 26);
    ctx.globalAlpha = 1;
  }
  /** A card of the cells around the pointer, enlarged, each with its value and its row's price. */
  paintMagnifier(ctx, args, shown, cell) {
    const { win } = shown.frame;
    const w = MAG_GUTTER + MAG_COLS * MAG_CELL_W + PAD;
    const h = MAG_ROWS * MAG_CELL_H + PAD * 2;
    const cursor = args.cursor;
    let x = cursor.x + 18;
    let y = cursor.y + 18;
    if (x + w > args.coords.width - 2) x = cursor.x - 18 - w;
    if (y + h > args.coords.height - 2) y = cursor.y - 18 - h;
    x = Math.max(2, x);
    y = Math.max(2, y);
    plate(ctx, args.theme, x, y, w, h);
    const font = args.theme.fontFamily;
    const halfC = MAG_COLS >> 1;
    const halfR = MAG_ROWS >> 1;
    const up = args.scale.invert ? -1 : 1;
    ctx.textBaseline = "middle";
    for (let j = 0; j < MAG_ROWS; j += 1) {
      const r = cell.r + (halfR - j) * up;
      const cy = y + PAD + j * MAG_CELL_H;
      let lutRow = 0;
      if (r >= 0 && r < win.rows) {
        const [low, high] = this.rowPrices(shown, r);
        if (shown.scale.lutRows === 2 && shown.splitPrice !== null && (low + high) / 2 < shown.splitPrice) lutRow = 1;
        ctx.font = `10px ${font}`;
        ctx.textAlign = "right";
        ctx.fillStyle = args.theme.textColor;
        ctx.globalAlpha = j === halfR ? 1 : 0.6;
        ctx.fillText(priceText(args.i18n, low, high - low), x + MAG_GUTTER - 6, cy + MAG_CELL_H / 2);
        ctx.globalAlpha = 1;
      }
      for (let i = 0; i < MAG_COLS; i += 1) {
        const c = cell.c + i - halfC;
        const cx = x + MAG_GUTTER + i * MAG_CELL_W;
        const v = windowValue(win, c, r);
        const idx = v === null ? -1 : colorIndex(shown.scale, v);
        if (idx >= 0) {
          ctx.fillStyle = lutCss(shown.scale, idx, lutRow);
          ctx.fillRect(cx, cy, MAG_CELL_W - 1, MAG_CELL_H - 1);
        }
        if (v !== null) {
          ctx.font = `10px ${font}`;
          ctx.textAlign = "center";
          ctx.fillStyle = idx >= 0 ? lutLuminance(shown.scale, idx, lutRow) > 0.55 ? "#000000" : "#ffffff" : args.theme.textColor;
          ctx.globalAlpha = idx >= 0 ? 1 : 0.5;
          ctx.fillText(shown.format(v), cx + (MAG_CELL_W - 1) / 2, cy + MAG_CELL_H / 2, MAG_CELL_W - 5);
          ctx.globalAlpha = 1;
        }
      }
    }
    ctx.strokeStyle = args.theme.textColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + MAG_GUTTER + halfC * MAG_CELL_W - 0.5, y + PAD + halfR * MAG_CELL_H - 0.5, MAG_CELL_W, MAG_CELL_H);
  }
  paintColorbar(ctx, args, shown) {
    const { scale, bounds, view, format } = shown;
    const option = typeof view.colorbar === "object" ? view.colorbar : {};
    const position = option.position ?? "top-right";
    const title = option.title ? args.i18n.t(option.title) : "";
    const font = args.theme.fontFamily;
    const labels = scale.diverging ? [format(scale.mid + scale.max), format(scale.mid), format(scale.mid - scale.max)] : [format(scale.max), format(scale.min)];
    ctx.font = `10px ${font}`;
    const wLabels = Math.max(...labels.map((l) => ctx.measureText(l).width), title ? ctx.measureText(title).width - BAR_W * scale.lutRows - 6 : 0);
    const barH = Math.max(40, Math.min(BAR_H, bounds.height - 44 - (title ? 14 : 0)));
    const w = PAD * 2 + BAR_W * scale.lutRows + (scale.lutRows - 1) * 2 + 6 + wLabels;
    const h = PAD * 2 + barH + (title ? 14 : 0);
    if (h > bounds.height - 8) return;
    const left = position.endsWith("left");
    const x = left ? 10 : args.coords.width - w - 10;
    const y = position.startsWith("top") ? bounds.top + (left ? LEGEND_CLEARANCE : 10) : bounds.top + bounds.height - h - 10;
    plate(ctx, args.theme, x, y, w, h);
    ctx.fillStyle = args.theme.textColor;
    ctx.textAlign = "left";
    let top = y + PAD;
    if (title) {
      ctx.textBaseline = "top";
      ctx.fillText(title, x + PAD, top);
      top += 14;
    }
    for (let row = 0; row < scale.lutRows; row += 1) this.paintRamp(ctx, scale, row, x + PAD + row * (BAR_W + 2), top, barH);
    const lx = x + PAD + BAR_W * scale.lutRows + (scale.lutRows - 1) * 2 + 6;
    ctx.fillStyle = args.theme.textColor;
    ctx.textBaseline = "top";
    ctx.fillText(labels[0], lx, top - 1);
    ctx.textBaseline = "bottom";
    ctx.fillText(labels[labels.length - 1], lx, top + barH + 1);
    if (labels.length === 3) {
      ctx.textBaseline = "middle";
      ctx.fillText(labels[1], lx, top + barH / 2);
    }
  }
  /** One ramp, strongest color on top, drawn as two-pixel bands. */
  paintRamp(ctx, scale, row, x, y, h) {
    const bands = Math.max(1, Math.floor(h / 2));
    for (let i = 0; i < bands; i += 1) {
      let t2 = 1 - i / Math.max(1, bands - 1);
      if (scale.steps > 1) t2 = Math.min(Math.floor(t2 * scale.steps), scale.steps - 1) / (scale.steps - 1);
      ctx.fillStyle = lutCss(scale, Math.round(t2 * (LUT_SIZE - 1)), row);
      ctx.fillRect(x, y + i * h / bands, BAR_W, h / bands + 0.5);
    }
  }
};

// src/heatmap/define.ts
function resolveOption(option, inputs, fallback) {
  if (option === void 0) return fallback;
  return typeof option === "function" ? option(inputs) : option;
}
var HeatmapIndicator = class {
  constructor(def) {
    this.def = def;
    this.ctx = null;
    this.inputs = {};
    this.grid = new HeatmapGrid();
    this.source = {};
    this.patch = {};
    this.output = {};
    this.hidden = false;
    this.queued = false;
    this.off = null;
  }
  start(ctx, inputs) {
    this.off?.();
    this.ctx = ctx;
    this.inputs = inputs;
    this.patch = {};
    this.output = {};
    this.hidden = false;
    this.grid.clear();
    this.grid.configure(resolveOption(this.def.grid, inputs, {}));
    this.off = this.grid.onChange(() => this.schedule());
    let starting = true;
    const pending = { status: null };
    const current = () => this.inputs;
    const sourceCtx = {
      id: ctx.id,
      symbol: ctx.symbol,
      timeframe: ctx.timeframe,
      live: ctx.live,
      ...ctx.session !== void 0 ? { session: ctx.session } : {},
      grid: this.grid,
      get inputs() {
        return current();
      },
      bars: () => ctx.bars(),
      data: ctx.data,
      ...ctx.fetchSeries ? { fetchSeries: ctx.fetchSeries.bind(ctx) } : {},
      ...ctx.subscribeSeries ? { subscribeSeries: ctx.subscribeSeries.bind(ctx) } : {},
      setView: (patch) => {
        const scale = patch.scale ? { ...this.patch.scale, ...patch.scale } : this.patch.scale;
        this.patch = { ...this.patch, ...patch, ...scale ? { scale } : {} };
        this.schedule();
      },
      emit: (output) => {
        this.output = output;
        if (!starting && !this.hidden) ctx.emit(output);
      },
      setStatus: (next) => {
        if (starting) pending.status = next;
        else ctx.setStatus(next);
      }
    };
    this.source = this.def.source(sourceCtx) ?? {};
    starting = false;
    ctx.emit(this.output);
    if (pending.status !== null) ctx.setStatus(pending.status);
    this.push();
  }
  onBars() {
    this.source.onBars?.();
  }
  onViewport(range) {
    this.source.onViewport?.(range);
  }
  setInputs(inputs) {
    this.inputs = inputs;
    if (!this.ctx) return;
    this.grid.configure(resolveOption(this.def.grid, inputs, {}));
    this.source.onInputs?.(inputs);
    this.push();
  }
  suspend() {
    this.hidden = true;
    this.source.suspend?.();
    this.ctx?.pushData(void 0);
  }
  resume() {
    this.hidden = false;
    this.ctx?.emit(this.output);
    this.source.resume?.();
    this.push();
  }
  stop() {
    this.off?.();
    this.off = null;
    this.source.stop?.();
    this.source = {};
    this.ctx?.pushData(void 0);
    this.ctx = null;
  }
  /** Coalesce a burst of grid writes into one push. */
  schedule() {
    if (this.queued) return;
    this.queued = true;
    queueMicrotask(() => {
      this.queued = false;
      this.push();
    });
  }
  push() {
    if (!this.ctx || this.hidden) return;
    const base = resolveOption(this.def.view, this.inputs, {});
    const view = { ...base, ...this.patch };
    if (this.patch.scale) view.scale = { ...base.scale, ...this.patch.scale };
    const payload = { grid: this.grid, view, poke: () => this.schedule() };
    this.ctx.pushData(payload);
  }
};
function defineHeatmap(def) {
  const inputs = def.inputs ?? [];
  registerRendererLayer({
    id: def.type,
    placement: def.placement === "front" ? "above-data" : "below-data",
    create: () => new HeatmapLayer()
  });
  registerRendererLayer({ id: HEATMAP_OVERLAY_ID, placement: "top", repaintOnCursor: true, create: () => new HeatmapOverlay() });
  const pane = def.pane ?? "price";
  const descriptor = {
    type: def.type,
    title: def.title,
    ...def.shortTitle !== void 0 ? { shortTitle: def.shortTitle } : {},
    paneHint: pane,
    overlay: pane === "price",
    reactsToViewport: true,
    ...def.multiInstance ? { multiInstance: true } : {},
    ...def.catalog === false ? { catalog: false } : {},
    inputsSchema: () => inputs.map((i) => ({ ...i })),
    defaultInputs: () => Object.fromEntries(inputs.map((i) => [i.key, i.defval])),
    create: () => new HeatmapIndicator(def),
    ...def.isSupported ? { isSupported: (symbol, data) => def.isSupported(symbol, data) } : {}
  };
  registerNativeIndicator(descriptor);
  return () => {
    unregisterNativeIndicator(def.type);
    unregisterRendererLayer(def.type);
  };
}

// src/widget/topbar-composition.ts
var TOPBAR_BUILTIN_IDS = ["symbol", "compare", "timeframes", "style", "layout", "indicators", "actions", "undo-redo", "alerts", "panels", "screenshot", "fullscreen"];

// src/widget/contributions.ts
var registry3 = /* @__PURE__ */ new Map();
var attachments = /* @__PURE__ */ new Map();
var panels = /* @__PURE__ */ new Map();
function registerWidgetAttachment(att) {
  attachments.set(att.id, att);
  return () => {
    if (attachments.get(att.id) === att) attachments.delete(att.id);
  };
}
function unregisterWidgetAttachment(id) {
  attachments.delete(id);
}
function widgetAttachments() {
  return [...attachments.values()];
}
var DEFAULT_PANEL_ORDER = 100;
function registerSidePanel(desc) {
  panels.set(desc.id, desc);
  return () => {
    if (panels.get(desc.id) === desc) panels.delete(desc.id);
  };
}
function unregisterSidePanel(id) {
  panels.delete(id);
}
function sidePanels() {
  return [...panels.values()].sort((a, b) => (a.order ?? DEFAULT_PANEL_ORDER) - (b.order ?? DEFAULT_PANEL_ORDER));
}
var OVERRIDABLE_TOPBAR_IDS = ["indicators", "screenshot", "compare"];
var overridableSet = new Set(OVERRIDABLE_TOPBAR_IDS);
var builtinTopbarSet = new Set(TOPBAR_BUILTIN_IDS);
function topbarActionOverride(id) {
  if (!overridableSet.has(id)) return void 0;
  return registry3.get(id);
}
function registerWidgetAction(desc) {
  if (builtinTopbarSet.has(desc.id) && !overridableSet.has(desc.id)) {
    console.warn(`[vela] widget action "${desc.id}": this built-in topbar slot is a stateful control and cannot be overridden — ignored. Overridable slots: ${OVERRIDABLE_TOPBAR_IDS.join(", ")}.`);
    return () => void 0;
  }
  registry3.set(desc.id, desc);
  return () => {
    if (registry3.get(desc.id) === desc) registry3.delete(desc.id);
  };
}
function unregisterWidgetAction(id) {
  registry3.delete(id);
}
function widgetActions(target, ctx) {
  const list = [...registry3.values()].filter((d) => d.target === target);
  list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return ctx ? list.filter((d) => !d.when || d.when(ctx)) : list;
}
var legendRegistry = /* @__PURE__ */ new Map();
function registerLegendAction(desc) {
  legendRegistry.set(desc.id, desc);
  return () => {
    if (legendRegistry.get(desc.id) === desc) legendRegistry.delete(desc.id);
  };
}
function unregisterLegendAction(id) {
  legendRegistry.delete(id);
}
function legendActions() {
  return [...legendRegistry.values()].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
var indicatorSettingsRegistry = /* @__PURE__ */ new Map();
function registerIndicatorSettings(desc) {
  indicatorSettingsRegistry.set(desc.id, desc);
  return () => {
    if (indicatorSettingsRegistry.get(desc.id) === desc) indicatorSettingsRegistry.delete(desc.id);
  };
}
function unregisterIndicatorSettings(id) {
  indicatorSettingsRegistry.delete(id);
}
function indicatorSettings() {
  return [...indicatorSettingsRegistry.values()].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
var calloutRegistry = /* @__PURE__ */ new Map();
function registerLegendCallout(desc) {
  calloutRegistry.set(desc.id, desc);
  return () => {
    if (calloutRegistry.get(desc.id) === desc) calloutRegistry.delete(desc.id);
  };
}
function unregisterLegendCallout(id) {
  calloutRegistry.delete(id);
}
function legendCallouts() {
  return [...calloutRegistry.values()].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
var drawingActionRegistry = /* @__PURE__ */ new Map();
function registerDrawingAction(desc) {
  drawingActionRegistry.set(desc.id, desc);
  return () => {
    if (drawingActionRegistry.get(desc.id) === desc) drawingActionRegistry.delete(desc.id);
  };
}
function unregisterDrawingAction(id) {
  drawingActionRegistry.delete(id);
}
function drawingActions() {
  return [...drawingActionRegistry.values()].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
var stateHandlers = /* @__PURE__ */ new Map();
function registerStatePersistence(handler) {
  stateHandlers.set(handler.key, handler);
  return () => {
    if (stateHandlers.get(handler.key) === handler) stateHandlers.delete(handler.key);
  };
}
function unregisterStatePersistence(key) {
  stateHandlers.delete(key);
}
function statePersistenceHandlers(scope) {
  return [...stateHandlers.values()].filter((h) => h.scope === scope);
}
var symbolRankingHook;
function registerSymbolRanking(hook) {
  symbolRankingHook = hook;
  return () => {
    if (symbolRankingHook === hook) symbolRankingHook = void 0;
  };
}
function symbolRanking() {
  return symbolRankingHook;
}
var defaultEngines = /* @__PURE__ */ new Map();
function registerDefaultEngine(language, make) {
  defaultEngines.set(language, make);
  return () => {
    if (defaultEngines.get(language) === make) defaultEngines.delete(language);
  };
}
function unregisterDefaultEngine(language) {
  defaultEngines.delete(language);
}
function resolveEngines(overrides) {
  return { ...Object.fromEntries(defaultEngines), ...overrides };
}

// src/widget/sidebar-composition.ts
var SIDEBAR_PANELS_SLOT = "panels";
var SIDEBAR_ACTIONS_SLOT = "actions";
var SIDEBAR_SEPARATOR = "|";
var SIDEBAR_DEFAULT_TOP = [SIDEBAR_PANELS_SLOT];
var SIDEBAR_DEFAULT_BOTTOM = ["objects", "dataWindow", SIDEBAR_SEPARATOR, SIDEBAR_ACTIONS_SLOT];
function composeSidebar(sources, comp = {}) {
  const top = comp.top ?? SIDEBAR_DEFAULT_TOP;
  const bottom = comp.bottom ?? SIDEBAR_DEFAULT_BOTTOM;
  const byId = new Map(sources.map((s) => [s.id, s]));
  const placed = new Set([...top, ...bottom].filter((id) => byId.has(id)));
  const used = /* @__PURE__ */ new Set();
  const flow = (kind) => sources.filter((s) => s.kind === kind && !placed.has(s.id) && !used.has(s.id)).sort((a, b) => a.order - b.order);
  const lay = (ids) => {
    const groups = [[]];
    for (const id of ids) {
      if (id === SIDEBAR_SEPARATOR) {
        groups.push([]);
        continue;
      }
      let run;
      if (id === SIDEBAR_PANELS_SLOT) run = flow("panel");
      else if (id === SIDEBAR_ACTIONS_SLOT) run = flow("action");
      else {
        const s = byId.get(id);
        run = s && !used.has(id) ? [s] : [];
      }
      for (const s of run) used.add(s.id);
      groups[groups.length - 1].push(...run);
    }
    return groups.filter((g) => g.length > 0);
  };
  return { top: lay(top), bottom: lay(bottom) };
}
var CONTEXT_MENU_BUILTIN_ORDER = {
  body: { "reset-view": -30, "remove-drawings": -20, "remove-indicators": -10, settings: 1e3 },
  "price-axis": {
    auto: -80,
    "price-only": -75,
    invert: -70,
    "scale:regular": -60,
    "scale:percent": -50,
    "scale:indexed": -40,
    "scale:log": -30,
    labels: -20,
    levels: -10,
    settings: 1e3
  },
  "time-axis": { timezone: -10, settings: 1e3 }
};
var DEFAULT_PANEL_WIDTH = 280;
var DEFAULT_PANEL_MIN_WIDTH = 200;
var DEFAULT_PANEL_MAX_WIDTH = 640;
css.css`@layer vela.chrome {

.vela-panel[hidden] { display: none !important; }
.vela-panel {
    position: relative;
    width: var(--vela-panel-w, ${DEFAULT_PANEL_WIDTH}px);
    flex: none;
    border-inline-start: 1px solid ${t.t.border};
    display: flex;
    flex-direction: column;
    color: ${t.t.fg};
    font-size: 13px;
    box-sizing: border-box;
    background: ${t.t.bg};
}
.vela-panel-header[hidden] { display: none; }
.vela-panel-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 8px 10px 14px;
    border-bottom: 1px solid ${t.t.border};
    font-size: 14px;
    font-weight: 600;
    color: ${t.t.fg.bright};
}
.vela-panel-title { flex: none; }
.vela-panel-title:empty { display: none; }
/* The contributed slot claims the space between title and close; its children lay out
   inline and the close button stays pinned right. */
.vela-panel-header-slot { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 6px; }
.vela-panel-close {
    all: unset;
    box-sizing: border-box;
    cursor: pointer;
    width: 26px;
    height: 26px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: ${t.t.radius.sm};
    color: ${t.t.fg.muted};
    font-size: 16px;
}
.vela-panel-close .vela-icon { width: 16px; height: 16px; }
.vela-panel-close:hover { background: ${t.t.hover}; color: ${t.t.fg.bright}; }
/* The pin: same footprint as the close button it sits beside; filled + bright once pinned. */
.vela-panel-pin {
    all: unset;
    box-sizing: border-box;
    cursor: pointer;
    width: 26px;
    height: 26px;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: ${t.t.radius.sm};
    color: ${t.t.fg.muted};
}
.vela-panel-pin .vela-icon { width: 15px; height: 15px; }
.vela-panel-pin:hover { background: ${t.t.hover}; color: ${t.t.fg.bright}; }
.vela-panel-pin[data-on='1'] { color: ${t.t.fg.bright}; }
.vela-panel-max {
    all: unset;
    box-sizing: border-box;
    cursor: pointer;
    width: 26px;
    height: 26px;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: ${t.t.radius.sm};
    color: ${t.t.fg.muted};
}
.vela-panel-max .vela-icon { width: 15px; height: 15px; }
.vela-panel-max:hover { background: ${t.t.hover}; color: ${t.t.fg.bright}; }
/* MAXIMIZED: the panel covers the whole dock host — every chart of the shell — whatever
   its placement; the width handle and the pin have nothing to do meanwhile. */
.vela-panel[data-maximized] {
    position: absolute;
    inset: 0;
    width: auto;
    max-width: none;
    z-index: 26;
    border-inline-start: none;
}
.vela-panel[data-maximized] .vela-panel-resizer,
.vela-panel[data-maximized] .vela-panel-pin { display: none; }
.vela-panel-body { flex: 1; overflow: auto; padding: 8px; }
/* Straddles the panel's inner border so the whole seam is grabbable; it paints only under the
   pointer — a permanently visible bar would read as a second border. */
.vela-panel-resizer {
    position: absolute;
    top: 0;
    bottom: 0;
    inset-inline-start: -3px;
    width: 7px;
    cursor: col-resize;
    touch-action: none;
    z-index: 1;
}
.vela-panel-resizer::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    inset-inline-start: 3px;
    width: 1px;
    background: transparent;
}
/* The same hover ink as the workspace grid splitters and the canvas pane separators, so
   every draggable seam in the shell reads as one family. */
.vela-panel-resizer:hover::after,
.vela-panel-resizer[data-dragging]::after { background: ${t.t.separatorHover.line}; }
/* An OVERLAY panel floats over the chart's right edge instead of taking a column: the
   chart keeps its width and layout (the dock host is position:relative — the anchoring the
   mobile rule below relies on too). Same z-order as that mobile overlay, above the chart's
   own DOM overlays; the shadow separates it from the plot it covers. */
.vela-panel[data-overlay] {
    position: absolute;
    top: 0;
    inset-inline-end: 0;
    bottom: 0;
    max-width: 100%;
    z-index: 25;
    box-shadow: ${t.t.shadow};
}
/* Mobile: a 280px column would crush a phone-width chart — the panel overlays the
   chart area instead (its flex parent is position:relative), full-bleed, closed by
   the same header ✕. Width dragging is a pointer affordance; off on mobile. */
[data-layout='mobile'] .vela-panel {
    position: absolute;
    inset: 0;
    width: auto;
    z-index: 25;
    border-inline-start: none;
}
[data-layout='mobile'] .vela-panel-resizer { display: none; }
[data-layout='mobile'] .vela-panel-max { display: none; }

}`;
function clampPanelWidth(px, min = DEFAULT_PANEL_MIN_WIDTH, max = DEFAULT_PANEL_MAX_WIDTH) {
  const lo = Number.isFinite(min) && min > 0 ? min : DEFAULT_PANEL_MIN_WIDTH;
  const hi = Number.isFinite(max) ? Math.max(max, lo) : Number.POSITIVE_INFINITY;
  if (!Number.isFinite(px)) return lo;
  return Math.round(Math.min(Math.max(px, lo), hi));
}

// src/core/drawings/style.ts
function isTransparentStrokeColor(color) {
  const value = color.trim().toLowerCase();
  if (value === "transparent" || /^#(?:[0-9a-f]{3}0|[0-9a-f]{6}00)$/.test(value)) return true;
  const alpha = (/\/\s*([^()/]+)\)$/.exec(value)?.[1] ?? /^(?:rgba?|hsla?)\([^,]+,[^,]+,[^,]+,([^,()]+)\)$/.exec(value)?.[1])?.trim();
  return alpha === "none" || alpha !== void 0 && Number.parseFloat(alpha) <= 0;
}
var DEFAULT_DRAWING_COLOR = palette.ACCENT_BRIGHT;
function defaultStyle() {
  return { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" };
}
function defaultText(value = "") {
  return { value, size: "normal", hAlign: "left", vAlign: "top" };
}

// src/core/drawings/visibility.ts
var MIN = 6e4;
var HOUR = 60 * MIN;
var DAY = 24 * HOUR;
var TIMEFRAME_BANDS = [
  { key: "s", label: msg("drawing.showOn.seconds", "Sec"), fromMs: 0 },
  { key: "1", label: msg("drawing.showOn.minute1", "1m"), fromMs: MIN },
  { key: "5", label: msg("drawing.showOn.minute5", "5m"), fromMs: 5 * MIN },
  { key: "15", label: msg("drawing.showOn.minute15", "15m"), fromMs: 15 * MIN },
  { key: "60", label: msg("drawing.showOn.hour1", "1H"), fromMs: HOUR },
  { key: "240", label: msg("drawing.showOn.hour4", "4H"), fromMs: 4 * HOUR },
  { key: "D", label: msg("drawing.showOn.day", "D"), fromMs: DAY },
  { key: "W", label: msg("drawing.showOn.week", "W"), fromMs: 7 * DAY },
  { key: "M", label: msg("drawing.showOn.month", "M"), fromMs: 28 * DAY }
];
var BAND_KEYS = new Set(TIMEFRAME_BANDS.map((b) => b.key));
function sanitizeShowOn(v) {
  if (!Array.isArray(v)) return void 0;
  const wanted = new Set(v.filter((k) => typeof k === "string" && BAND_KEYS.has(k)));
  return TIMEFRAME_BANDS.map((b) => b.key).filter((k) => wanted.has(k));
}

// src/core/drawings/Drawing.ts
var _Drawing = class _Drawing {
  // Public so the registry can construct concrete subclasses; `abstract` still
  // prevents `new Drawing()` directly.
  constructor(init) {
    this.locked = false;
    this.visible = true;
    this.zIndex = 0;
    this.id = init.id ?? `dw-${_Drawing.seq += 1}`;
    this.paneId = init.paneId;
    this.anchors = (init.anchors ?? []).map((p) => ({ time: p.time, price: p.price }));
    this.style = init.style ? { ...init.style } : defaultStyle();
    this.text = init.text ? { ...init.text } : void 0;
    this.locked = init.locked ?? false;
    this.visible = init.visible ?? true;
    this.zIndex = init.zIndex ?? 0;
    this.showOn = sanitizeShowOn(init.showOn);
    this.createdAt = init.createdAt ?? Date.now();
    if (init.props) this.readProps(init.props);
  }
  /** True once enough anchors exist to be a real shape. */
  isComplete() {
    return this.anchors.length >= this.anchorSchema().min;
  }
  /**
   * How the tool is placed: `'click'` (click each anchor; a variable-count tool —
   * `max > min` — keeps adding until a finish gesture), `'drag'` (press at the first
   * corner, drag, release at the second — the press-drag-release idiom for boxes/ranges/positions),
   * or `'freehand'` (press, drag to capture a path, release). Drives the state machine.
   */
  placementMode() {
    return "click";
  }
  /**
   * Hook run once after interactive placement finishes, before the `create` intent —
   * lets a type finalize its anchors against the live projector (e.g. a position deriving
   * its stop/target/width in pixel space so a bare click drops a default-sized box).
   * Default: no-op.
   */
  onPlaced(_proj) {
  }
  /**
   * Map the point of placement step `index` to the anchor the drawing stores: constrain it
   * (the same price as the first point, the nearest bar), or read the chart at it. Called
   * for each click and, with `preview`, for the cursor between clicks, so the ghost shows
   * what the click would commit. Default: the point as given.
   */
  placeAnchor(_index, point, _proj, _preview) {
    return point;
  }
  /** True when placement should end before `anchorSchema().max` points are in (a tool
   *  whose sequence depends on what was clicked). Checked after every committed point. */
  placementFinished() {
    return false;
  }
  /** The prompt for placement step `index` (the point about to be clicked), shown while
   *  placing; null keeps the type's one `placementHint`. */
  stepHint(_index) {
    return null;
  }
  /** Whether holding Shift locks a two-point drawing of this type to 45° steps. */
  angleSnaps() {
    return false;
  }
  /** The drawing's data as `shapes()` and the other hooks read it. `proj` is the frame's
   *  projector, when the read happens inside one. */
  shapeData(proj) {
    return {
      id: this.id,
      type: this.type,
      paneId: this.paneId,
      anchors: this.anchors,
      props: this.writeProps() ?? {},
      style: this.style,
      text: this.text,
      state: void 0,
      pending: false,
      bars: (from, to) => proj?.barsInRange?.(from, to) ?? []
    };
  }
  /** What (px, py) hits on this drawing beyond "the body": a named part, its cursor and its
   *  tip. Null when the type has no parts. */
  hitInfo(_px, _py, _proj, _tol) {
    return null;
  }
  /** A click landed on the drawing (on `part`, or on its plain body). Return true when the
   *  click changed the drawing: the chart then saves the change in place of opening the
   *  settings bar. */
  onClick(_part) {
    return false;
  }
  /** The drawing's price at `time` (a line's level there, a curve's value), or null where
   *  it has none: what an alert on the drawing compares the price with. `proj` is the
   *  chart's projector when the read comes through a renderer: a straight line is then
   *  read as it is painted, whatever the price scale and the gaps in the time axis. */
  valueAt(_time, _proj) {
    return null;
  }
  /** The values the drawing reports, for the data window and `chart.drawings.readout()`. */
  readout() {
    return [];
  }
  /** Points and levels this drawing offers the magnet while ANOTHER drawing is placed or
   *  reshaped. */
  snapTargets() {
    return [];
  }
  /** Whether the pane's price scale widens to keep this drawing in view. */
  autoscales() {
    return false;
  }
  /** The renderer starts painting this instance. */
  mount(_host) {
  }
  /**
   * Move handle `index` to `pt`. By default handle `i` IS anchor `i`, moved along the axes its slot
   * frees; a type with more handles than anchors (a box's edge midpoints) maps each extra handle
   * onto the anchor coordinates it edits.
   */
  dragHandle(index, pt) {
    const a = this.anchors[index];
    if (!a) return;
    const free = this.anchorSchema().slots[index]?.free ?? "both";
    if (free === "both" || free === "x") a.time = pt.time;
    if (free === "both" || free === "y") a.price = pt.price;
  }
  /**
   * After a single handle (anchor `index`) is dragged, re-impose any cross-anchor invariant —
   * e.g. a position keeps its stop and target on opposite sides of the entry, flipping the
   * non-dragged side across the entry when a drag would put them on the same side. Default: no-op.
   */
  constrainHandleDrag(_index) {
  }
  /**
   * Apply a whole-body drag — translate the original anchors by (dt, dp) in data space.
   * Default moves every anchor together; a type can pin some (e.g. a callout keeps its
   * pointer tip fixed and moves only the box).
   */
  translateBody(dt, dp, orig) {
    return orig.map((o) => ({ time: o.time + dt, price: o.price + dp }));
  }
  /**
   * Time span (epoch ms) the drawing occupies, for visible-range culling. Default
   * is the anchor extent; a full-width drawing (e.g. a horizontal line) overrides
   * to `null` meaning "all time" so it never culls.
   */
  timeExtent() {
    if (this.anchors.length === 0) return null;
    let lo = Infinity;
    let hi = -Infinity;
    for (const a of this.anchors) {
      if (a.time < lo) lo = a.time;
      if (a.time > hi) hi = a.time;
    }
    return { min: lo, max: hi };
  }
  /** The text a fresh drawing of this type starts with ("Note", "Callout"), as a message,
   *  or null for a type that seeds none. A new drawing stores its English source; the chart
   *  that places one interactively writes it in its own language instead. */
  placeholderText() {
    return null;
  }
  /**
   * Editable per-level config for a rich "gear" settings panel (Fibonacci levels):
   * each entry's `color` / `enabled` / `label` is mutated via a `levels.<i>.<field>`
   * settings path. Simple drawings return null (no gear).
   */
  editableLevels() {
    return null;
  }
  /** Apply a `{ 'dot.path': value }` patch (the popup emits these). */
  applySettings(patch) {
    for (const [path, value] of Object.entries(patch)) {
      if (path.startsWith("text.") && !this.text) this.text = defaultText();
      setByPath(this, path, value);
    }
  }
  /** Re-read per-type extras (props) onto this instance — used by the store on an edit. */
  applyProps(props) {
    this.readProps(props);
  }
  // ── serialization ──
  serialize() {
    return {
      id: this.id,
      type: this.type,
      paneId: this.paneId,
      anchors: this.anchors.map((p) => ({ time: p.time, price: p.price })),
      style: { ...this.style },
      text: this.text ? { ...this.text } : void 0,
      locked: this.locked,
      visible: this.visible,
      zIndex: this.zIndex,
      createdAt: this.createdAt,
      props: this.writeProps(),
      // Always present (undefined = every timeframe) so an edit can lift a limit; JSON
      // drops the undefined value, so unlimited drawings save as before.
      showOn: this.showOn ? [...this.showOn] : void 0
    };
  }
  /** Per-type extras to serialize into `props` (override in subclasses). */
  writeProps() {
    return void 0;
  }
  /** Read per-type extras from a `props` bag (override in subclasses). */
  readProps(_props) {
  }
};
/** Fallback id counter — used only when no id is supplied (store assigns real ids). */
_Drawing.seq = 0;
var Drawing = _Drawing;
function setByPath(obj, path, value) {
  const keys = path.split(".");
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i += 1) {
    const k = keys[i];
    let next = cur[k];
    if (next == null || typeof next !== "object") {
      next = {};
      cur[k] = next;
    }
    cur = next;
  }
  cur[keys[keys.length - 1]] = value;
}

// src/core/drawings/schema.ts
var LINE_STYLE_OPTIONS = [
  { value: "solid", label: msg("drawing.option.solid", "Solid") },
  { value: "dashed", label: msg("drawing.option.dashed", "Dashed") },
  { value: "dotted", label: msg("drawing.option.dotted", "Dotted") }
];
var LINE_FIELDS = [
  { path: "style.lineColor", label: msg("drawing.field.lineColor", "Line color"), kind: "color", group: "line" },
  { path: "style.lineWidth", label: msg("drawing.field.lineWidth", "Line width"), kind: "number", min: 1, max: 10, step: 1, group: "line" },
  { path: "style.lineStyle", label: msg("drawing.field.lineStyle", "Line style"), kind: "lineStyle", options: LINE_STYLE_OPTIONS, group: "line" }
];
var BORDER_FIELDS = [
  { path: "style.lineColor", label: msg("drawing.field.borderColor", "Border color"), kind: "color", group: "line" },
  { path: "style.lineWidth", label: msg("drawing.field.borderWidth", "Border width"), kind: "number", min: 1, max: 10, step: 1, group: "line" },
  { path: "style.lineStyle", label: msg("drawing.field.borderStyle", "Border style"), kind: "lineStyle", options: LINE_STYLE_OPTIONS, group: "line" }
];
var FILL_FIELDS = [{ path: "style.fillColor", label: msg("drawing.field.fillColor", "Fill color"), kind: "color", group: "fill" }];
var TEXT_SIZE_OPTIONS = [
  { value: "small", label: msg("drawing.option.small", "Small") },
  { value: "normal", label: msg("drawing.option.normal", "Normal") },
  { value: "large", label: msg("drawing.option.large", "Large") },
  { value: "huge", label: msg("drawing.option.huge", "Huge") }
];
var TEXT_FIELDS = [
  { path: "text.value", label: msg("drawing.field.text", "Text"), kind: "text", group: "text" },
  { path: "text.color", label: msg("drawing.field.textColor", "Text color"), kind: "color", group: "text" },
  { path: "text.size", label: msg("drawing.field.textSize", "Text size"), kind: "select", options: TEXT_SIZE_OPTIONS, group: "text" },
  { path: "text.bold", label: msg("drawing.field.bold", "Bold"), kind: "boolean", group: "text" },
  { path: "text.italic", label: msg("drawing.field.italic", "Italic"), kind: "boolean", group: "text" }
];

// src/core/drawings/hittest.ts
function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 <= 1e-9) return Math.hypot(px - ax, py - ay);
  let t2 = ((px - ax) * dx + (py - ay) * dy) / len2;
  t2 = t2 < 0 ? 0 : t2 > 1 ? 1 : t2;
  return Math.hypot(px - (ax + t2 * dx), py - (ay + t2 * dy));
}
function distToPolyline(px, py, pts) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1];
    const b = pts[i];
    const d = distToSegment(px, py, a[0], a[1], b[0], b[1]);
    if (d < best) best = d;
  }
  return best;
}
function pointInBox(px, py, x1, y1, x2, y2, pad = 0) {
  const lo = Math.min(x1, x2) - pad;
  const hi = Math.max(x1, x2) + pad;
  const top = Math.min(y1, y2) - pad;
  const bot = Math.max(y1, y2) + pad;
  return px >= lo && px <= hi && py >= top && py <= bot;
}
function pointInCircle(px, py, cx, cy, r) {
  return Math.hypot(px - cx, py - cy) <= r;
}
function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const a = poly[i];
    const b = poly[j];
    const intersect = a[1] > py !== b[1] > py && px < (b[0] - a[0]) * (py - a[1]) / (b[1] - a[1]) + a[0];
    if (intersect) inside = !inside;
  }
  return inside;
}
function handleAt(px, py, handles, rad = 6) {
  for (let i = 0; i < handles.length; i += 1) {
    const h = handles[i];
    if (Math.hypot(px - h[0], py - h[1]) <= rad) return i;
  }
  return -1;
}
function extendRay(x1, y1, x2, y2, extend, width, height) {
  if (extend === "none") return [x1, y1, x2, y2];
  const dx = x2 - x1;
  const left = extend === "left" || extend === "both";
  const right = extend === "right" || extend === "both";
  if (Math.abs(dx) < 1e-6) {
    if (left && right) return [x1, 0, x2, height];
    const downward = y2 >= y1;
    if (right) return downward ? [x1, y1, x2, height] : [x1, y1, x2, 0];
    return downward ? [x1, 0, x2, y2] : [x1, height, x2, y2];
  }
  const slope = (y2 - y1) / dx;
  const yAt = (x) => y1 + slope * (x - x1);
  const lx = left ? -2 : Math.min(x1, x2);
  const rx = right ? width + 2 : Math.max(x1, x2);
  return [lx, yAt(lx), rx, yAt(rx)];
}

// src/core/drawings/shapes.ts
var MAX_EMBED_DEPTH = 4;
var reported = /* @__PURE__ */ new Set();
function reportDrawingError(type, hook, err) {
  const key = `${type}:${hook}`;
  if (reported.has(key)) return;
  reported.add(key);
  console.error(`[vela] drawing type "${type}": ${hook} failed`, err);
}
var present = (value) => value != null;
var listOf = (value) => Array.isArray(value) && value.every(present);
function isDrawable(s) {
  switch (s.kind) {
    case "line":
    case "rect":
      return present(s.from) && present(s.to);
    case "path":
      return listOf(s.points);
    case "ellipse":
      return present(s.center);
    case "curve":
      return listOf(s.d);
    case "band":
      return listOf(s.upper) && listOf(s.lower);
    case "rows":
      return listOf(s.rows);
    case "text":
      return present(s.at) && typeof s.text === "string";
    case "marker":
      return present(s.at);
    case "image":
      return present(s.at) && typeof s.src === "string";
    case "tag":
      return (s.axis === "price" || s.axis === "time") && typeof s.value === "number";
    case "drawing":
      return typeof s.type === "string" && listOf(s.anchors);
    default:
      return false;
  }
}
function usableShapes(type, returned) {
  if (!Array.isArray(returned)) {
    reportDrawingError(type, "shapes", new TypeError("shapes() did not return a list of shapes"));
    return [];
  }
  const list = returned;
  let kept = null;
  for (let i = 0; i < list.length; i += 1) {
    const s = list[i];
    if (s != null && typeof s === "object" && isDrawable(s)) {
      kept?.push(s);
      continue;
    }
    kept ?? (kept = list.slice(0, i));
    const kind = s != null && typeof s === "object" ? String(s.kind) : String(s);
    reportDrawingError(type, "shapes", new TypeError(`shapes() returned a shape the chart cannot draw, at index ${i} (kind: ${kind})`));
  }
  return kept ?? list;
}
var DEFAULT_THEME = { text: palette.NEUTRAL, background: "#ffffff", font: "sans-serif", up: palette.BULLISH, down: palette.BEARISH };
function shapeContext(data, proj, env = {}) {
  const y = (price) => proj.yOf(price, data.paneId) ?? NaN;
  const point = (p) => [proj.xOf(p.time), y(p.price)];
  const points = [];
  for (const a of data.anchors) {
    const p = point(a);
    if (Number.isFinite(p[1])) points.push(p);
  }
  return {
    ...data,
    bars: data.bars,
    proj,
    timeZone: proj.timeZone ?? "UTC",
    points,
    width: proj.width,
    height: proj.height,
    view: { selected: false, hovered: false, part: null, placing: false, ...env.view },
    theme: { ...DEFAULT_THEME, ...env.theme },
    x: (time) => proj.xOf(time),
    y,
    point,
    price: env.price ?? ((p) => p.toFixed(proj.priceDecimals?.(data.paneId) ?? 2))
  };
}
function lineValueAt(p1, p2, time, opts = {}) {
  if (p1.time === p2.time) return null;
  const [a, b] = p1.time < p2.time ? [p1, p2] : [p2, p1];
  const along = (time - a.time) / (b.time - a.time);
  const extend = opts.extend ?? "none";
  if (along < 0 && extend !== "left" && extend !== "both") return null;
  if (along > 1 && extend !== "right" && extend !== "both") return null;
  const proj = opts.proj;
  const paneId = opts.paneId ?? "price";
  const ya = proj?.yOf(a.price, paneId);
  const yb = proj?.yOf(b.price, paneId);
  if (proj && ya != null && yb != null) {
    const xa = proj.xOf(a.time);
    const xb = proj.xOf(b.time);
    if (xa !== xb) {
      const x = proj.xOf(time);
      return proj.pxToPoint(x, ya + (yb - ya) * (x - xa) / (xb - xa), paneId).price;
    }
  }
  return a.price + (b.price - a.price) * along;
}
var TAU = Math.PI * 2;
function ellipsePoints(s, steps = 48) {
  const ry = s.ry ?? s.rx;
  const a0 = s.from ?? 0;
  const a1 = s.to ?? a0 + TAU;
  const rot = s.rotation ?? 0;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const out = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = a0 + (a1 - a0) * i / steps;
    const ex = s.rx * Math.cos(a);
    const ey = ry * Math.sin(a);
    out.push([s.center[0] + ex * cos - ey * sin, s.center[1] + ex * sin + ey * cos]);
  }
  return out;
}
function flattenCurve(d, steps = 16) {
  const out = [];
  let cur = null;
  const start = (x, y) => {
    cur = [[x, y]];
    out.push({ points: cur, closed: false });
    return cur;
  };
  for (const c of d) {
    if (c[0] === "M") {
      start(c[1], c[2]);
      continue;
    }
    if (c[0] === "Z") {
      const last = out[out.length - 1];
      if (last) last.closed = true;
      continue;
    }
    const pts = cur ?? start(0, 0);
    const [x0, y0] = pts[pts.length - 1];
    if (c[0] === "L") pts.push([c[1], c[2]]);
    else if (c[0] === "Q") {
      for (let i = 1; i <= steps; i += 1) {
        const t2 = i / steps;
        const u = 1 - t2;
        pts.push([u * u * x0 + 2 * u * t2 * c[1] + t2 * t2 * c[3], u * u * y0 + 2 * u * t2 * c[2] + t2 * t2 * c[4]]);
      }
    } else {
      for (let i = 1; i <= steps; i += 1) {
        const t2 = i / steps;
        const u = 1 - t2;
        pts.push([
          u * u * u * x0 + 3 * u * u * t2 * c[1] + 3 * u * t2 * t2 * c[3] + t2 * t2 * t2 * c[5],
          u * u * u * y0 + 3 * u * u * t2 * c[2] + 3 * u * t2 * t2 * c[4] + t2 * t2 * t2 * c[6]
        ]);
      }
    }
  }
  return out;
}
function shapeFontSize(size) {
  if (typeof size === "number") return size;
  switch (size) {
    case "tiny":
      return 8;
    case "small":
      return 10;
    case "large":
      return 16;
    case "huge":
      return 24;
    default:
      return 12;
  }
}
function textAngle(s) {
  let angle = s.angle ?? 0;
  if (s.upright && angle) {
    if (angle > Math.PI / 2) angle -= Math.PI;
    if (angle < -Math.PI / 2) angle += Math.PI;
  }
  return angle;
}
function textBox(s) {
  const fs = shapeFontSize(s.size);
  const lines = s.text.split("\n");
  const pad = s.plate ? typeof s.plate === "object" ? s.plate.padding ?? 4 : 4 : 0;
  const widest = Math.max(1, ...lines.map((l) => l.length));
  const w = Math.min(s.maxWidth ?? Infinity, widest * fs * 0.58) + pad * 2;
  const h = lines.length * fs * 1.25 + pad * 2;
  const x = s.align === "center" ? s.at[0] - w / 2 : s.align === "right" ? s.at[0] - w : s.at[0];
  const y = s.baseline === "middle" ? s.at[1] - h / 2 : s.baseline === "bottom" ? s.at[1] - h : s.at[1];
  return { x, y, w, h };
}
function strokeWidthOf(s, fallback) {
  const st = s.stroke;
  return st && typeof st === "object" ? st.width ?? fallback : fallback;
}
function hitOne(s, px, py, tol, env) {
  const reach = tol + strokeWidthOf(s, env.lineWidth ?? 1) / 2;
  switch (s.kind) {
    case "line": {
      const [x1, y1, x2, y2] = extendRay(s.from[0], s.from[1], s.to[0], s.to[1], s.extend ?? "none", env.width, env.height);
      return distToSegment(px, py, x1, y1, x2, y2) <= reach;
    }
    case "path": {
      if (s.points.length === 0) return false;
      if (s.closed && s.fill && pointInPolygon(px, py, s.points)) return true;
      const pts = s.closed ? [...s.points, s.points[0]] : s.points;
      return pts.length === 1 ? Math.hypot(px - pts[0][0], py - pts[0][1]) <= reach : distToPolyline(px, py, pts) <= reach;
    }
    case "rect": {
      if (s.fill) return pointInBox(px, py, s.from[0], s.from[1], s.to[0], s.to[1], tol);
      return pointInBox(px, py, s.from[0], s.from[1], s.to[0], s.to[1], reach) && !pointInBox(px, py, s.from[0], s.from[1], s.to[0], s.to[1], -reach);
    }
    case "ellipse": {
      const pts = ellipsePoints(s);
      if (s.fill && s.from === void 0 && pointInPolygon(px, py, pts)) return true;
      return distToPolyline(px, py, pts) <= reach;
    }
    case "curve":
      return flattenCurve(s.d).some((sub) => sub.closed && s.fill && pointInPolygon(px, py, sub.points) || distToPolyline(px, py, sub.closed ? [...sub.points, sub.points[0]] : sub.points) <= reach);
    case "band":
      return !!s.fill && pointInPolygon(px, py, [...s.upper, ...[...s.lower].reverse()]);
    case "rows":
      return s.rows.some((r) => pointInBox(px, py, s.x, r.y, s.x + r.w, r.y + r.h, tol));
    case "text": {
      let x = px;
      let y = py;
      const angle = textAngle(s);
      if (angle) {
        const cos = Math.cos(-angle);
        const sin = Math.sin(-angle);
        x = s.at[0] + (px - s.at[0]) * cos - (py - s.at[1]) * sin;
        y = s.at[1] + (px - s.at[0]) * sin + (py - s.at[1]) * cos;
      }
      const b = textBox(s);
      return pointInBox(x, y, b.x, b.y, b.x + b.w, b.y + b.h, tol);
    }
    case "marker":
      return Math.hypot(px - s.at[0], py - s.at[1]) <= (s.size ?? 8) / 2 + tol;
    case "image":
      return pointInBox(px, py, s.at[0] - s.w / 2, s.at[1] - s.h / 2, s.at[0] + s.w / 2, s.at[1] + s.h / 2, tol);
    case "drawing":
      return env.embedded?.(s) ?? false;
    case "tag":
      return false;
  }
}
function hitShapes(shapes, px, py, tol, env) {
  for (let i = shapes.length - 1; i >= 0; i -= 1) {
    const s = shapes[i];
    if (s.kind === "tag" || s.hit === false) continue;
    if (hitOne(s, px, py, tol, env)) return s;
  }
  return null;
}
function outline(s) {
  switch (s.kind) {
    case "line":
      return [s.from, s.to];
    case "path":
      return [...s.points];
    case "rect":
      return [s.from, s.to];
    case "ellipse":
      return ellipsePoints(s, 12);
    case "curve":
      return flattenCurve(s.d, 6).flatMap((sub) => sub.points);
    case "band":
      return [...s.upper, ...s.lower];
    case "rows":
      return s.rows.flatMap((r) => [[s.x, r.y], [s.x + r.w, r.y + r.h]]);
    case "text": {
      const b = textBox(s);
      return [[b.x, b.y], [b.x + b.w, b.y + b.h]];
    }
    case "marker": {
      const r = (s.size ?? 8) / 2;
      return [[s.at[0] - r, s.at[1] - r], [s.at[0] + r, s.at[1] + r]];
    }
    case "image":
      return [[s.at[0] - s.w / 2, s.at[1] - s.h / 2], [s.at[0] + s.w / 2, s.at[1] + s.h / 2]];
    default:
      return [];
  }
}
function shapesBounds(shapes, extra = []) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const add = (p) => {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) return;
    if (p[0] < x0) x0 = p[0];
    if (p[0] > x1) x1 = p[0];
    if (p[1] < y0) y0 = p[1];
    if (p[1] > y1) y1 = p[1];
  };
  for (const s of shapes) for (const p of outline(s)) add(p);
  for (const p of extra) add(p);
  return x0 <= x1 && y0 <= y1 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

// src/core/drawings/types/TrendLine.ts
var TrendLine = class extends Drawing {
  constructor() {
    super(...arguments);
    this.type = "trendline";
  }
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "p1", free: "both" }, { role: "p2", free: "both" }] };
  }
  pixels(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const y1 = proj.yOf(a.price, this.paneId);
    const y2 = proj.yOf(b.price, this.paneId);
    if (y1 == null || y2 == null) return null;
    return [proj.xOf(a.time), y1, proj.xOf(b.time), y2];
  }
  /** Which ends run on past the anchors. */
  extension() {
    const { extendLeft: l, extendRight: r } = this.style;
    return l && r ? "both" : l ? "left" : r ? "right" : "none";
  }
  valueAt(time, proj) {
    const [a, b] = this.anchors;
    return a && b ? lineValueAt(a, b, time, { extend: this.extension(), paneId: this.paneId, proj }) : null;
  }
  hitTest(px, py, proj, tol) {
    const p = this.pixels(proj);
    if (!p) return false;
    const [x1, y1, x2, y2] = extendRay(p[0], p[1], p[2], p[3], this.extension(), proj.width, proj.height);
    return distToSegment(px, py, x1, y1, x2, y2) <= tol;
  }
  handlePoints(proj) {
    const p = this.pixels(proj);
    return p ? [[p[0], p[1]], [p[2], p[3]]] : [];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const p = this.pixels(proj);
    if (!p) return null;
    const x = Math.min(p[0], p[2]);
    const y = Math.min(p[1], p[3]);
    return { x, y, w: Math.abs(p[2] - p[0]), h: Math.abs(p[3] - p[1]) };
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
  schema() {
    return {
      fields: [
        ...LINE_FIELDS,
        { path: "style.arrowRight", label: msg("drawing.trendline.arrowRight", "Arrow"), kind: "boolean", group: "line" },
        { path: "style.extendLeft", label: msg("drawing.trendline.extendLeft", "Extend left"), kind: "boolean", group: "line" },
        { path: "style.extendRight", label: msg("drawing.trendline.extendRight", "Extend right"), kind: "boolean", group: "line" },
        ...TEXT_FIELDS
      ]
    };
  }
};

// src/core/drawings/types/HorizontalLine.ts
var HorizontalLine = class extends Drawing {
  constructor() {
    super(...arguments);
    this.type = "hline";
  }
  anchorSchema() {
    return { min: 1, max: 1, slots: [{ role: "p", free: "y" }] };
  }
  y(proj) {
    const a = this.anchors[0];
    return a ? proj.yOf(a.price, this.paneId) : null;
  }
  valueAt() {
    return this.anchors[0]?.price ?? null;
  }
  hitTest(_px, py, proj, tol) {
    const y = this.y(proj);
    return y != null && Math.abs(py - y) <= tol;
  }
  handlePoints(proj) {
    const a = this.anchors[0];
    const y = this.y(proj);
    if (!a || y == null) return [];
    return [[proj.xOf(a.time), y]];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const y = this.y(proj);
    return y == null ? null : { x: 0, y: y - 1, w: proj.width, h: 2 };
  }
  priceRange() {
    const a = this.anchors[0];
    return a ? { min: a.price, max: a.price } : null;
  }
  // A horizontal line spans the full width → never cull by time.
  timeExtent() {
    return null;
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/Ray.ts
var Ray = class extends Drawing {
  constructor() {
    super(...arguments);
    this.type = "ray";
  }
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "p1", free: "both" }, { role: "p2", free: "both" }] };
  }
  pixels(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const y1 = proj.yOf(a.price, this.paneId);
    const y2 = proj.yOf(b.price, this.paneId);
    if (y1 == null || y2 == null) return null;
    return [proj.xOf(a.time), y1, proj.xOf(b.time), y2];
  }
  valueAt(time, proj) {
    const [a, b] = this.anchors;
    return a && b ? lineValueAt(a, b, time, { extend: "right", paneId: this.paneId, proj }) : null;
  }
  hitTest(px, py, proj, tol) {
    const p = this.pixels(proj);
    if (!p) return false;
    const [ex1, ey1, ex2, ey2] = extendRay(p[0], p[1], p[2], p[3], "right", proj.width, proj.height);
    return distToSegment(px, py, ex1, ey1, ex2, ey2) <= tol;
  }
  handlePoints(proj) {
    const p = this.pixels(proj);
    return p ? [[p[0], p[1]], [p[2], p[3]]] : [];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const p = this.pixels(proj);
    if (!p) return null;
    return { x: Math.min(p[0], p[2]), y: Math.min(p[1], p[3]), w: Math.abs(p[2] - p[0]), h: Math.abs(p[3] - p[1]) };
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/TwoPointLine.ts
var TwoPointLine = class extends Drawing {
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "p1", free: "both" }, { role: "p2", free: "both" }] };
  }
  pixels(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const y1 = proj.yOf(a.price, this.paneId);
    const y2 = proj.yOf(b.price, this.paneId);
    if (y1 == null || y2 == null) return null;
    return [proj.xOf(a.time), y1, proj.xOf(b.time), y2];
  }
  hitTest(px, py, proj, tol) {
    const p = this.pixels(proj);
    return p != null && distToSegment(px, py, p[0], p[1], p[2], p[3]) <= tol;
  }
  handlePoints(proj) {
    const p = this.pixels(proj);
    return p ? [[p[0], p[1]], [p[2], p[3]]] : [];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const p = this.pixels(proj);
    if (!p) return null;
    return { x: Math.min(p[0], p[2]), y: Math.min(p[1], p[3]), w: Math.abs(p[2] - p[0]), h: Math.abs(p[3] - p[1]) };
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/ExtendedLine.ts
var ExtendedLine = class extends TwoPointLine {
  constructor() {
    super(...arguments);
    this.type = "extendedline";
  }
  hitTest(px, py, proj, tol) {
    const p = this.pixels(proj);
    if (!p) return false;
    const [ex1, ey1, ex2, ey2] = extendRay(p[0], p[1], p[2], p[3], "both", proj.width, proj.height);
    return distToSegment(px, py, ex1, ey1, ex2, ey2) <= tol;
  }
  valueAt(time, proj) {
    const [a, b] = this.anchors;
    return a && b ? lineValueAt(a, b, time, { extend: "both", paneId: this.paneId, proj }) : null;
  }
  // Spans the full width in both directions → never cull by time.
  timeExtent() {
    return null;
  }
};

// src/core/drawings/types/VerticalLine.ts
var VerticalLine = class extends Drawing {
  constructor() {
    super(...arguments);
    this.type = "vline";
  }
  anchorSchema() {
    return { min: 1, max: 1, slots: [{ role: "p", free: "x" }] };
  }
  x(proj) {
    const a = this.anchors[0];
    return a ? proj.xOf(a.time) : null;
  }
  hitTest(px, _py, proj, tol) {
    const x = this.x(proj);
    return x != null && Math.abs(px - x) <= tol;
  }
  handlePoints(proj) {
    const a = this.anchors[0];
    const x = this.x(proj);
    if (!a || x == null) return [];
    const y = proj.yOf(a.price, this.paneId);
    return y == null ? [] : [[x, y]];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const x = this.x(proj);
    return x == null ? null : { x: x - 1, y: 0, w: 2, h: proj.height };
  }
  priceRange() {
    return null;
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/HorizontalRay.ts
var HorizontalRay = class extends Drawing {
  constructor() {
    super(...arguments);
    this.type = "hray";
  }
  anchorSchema() {
    return { min: 1, max: 1, slots: [{ role: "p", free: "both" }] };
  }
  pt(proj) {
    const a = this.anchors[0];
    if (!a) return null;
    const y = proj.yOf(a.price, this.paneId);
    return y == null ? null : [proj.xOf(a.time), y];
  }
  valueAt(time) {
    const a = this.anchors[0];
    return a && time >= a.time ? a.price : null;
  }
  hitTest(px, py, proj, tol) {
    const p = this.pt(proj);
    return p != null && distToSegment(px, py, p[0], p[1], proj.width, p[1]) <= tol;
  }
  handlePoints(proj) {
    const p = this.pt(proj);
    return p ? [p] : [];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const p = this.pt(proj);
    return p ? { x: p[0], y: p[1] - 1, w: Math.max(0, proj.width - p[0]), h: 2 } : null;
  }
  priceRange() {
    const a = this.anchors[0];
    return a ? { min: a.price, max: a.price } : null;
  }
  // Extends right to the edge → visible whenever its anchor sits at/left of the viewport.
  timeExtent() {
    const a = this.anchors[0];
    return a ? { min: a.time, max: Number.POSITIVE_INFINITY } : null;
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/CrossLine.ts
var CrossLine = class extends Drawing {
  constructor() {
    super(...arguments);
    this.type = "crossline";
  }
  anchorSchema() {
    return { min: 1, max: 1, slots: [{ role: "p", free: "both" }] };
  }
  pt(proj) {
    const a = this.anchors[0];
    if (!a) return null;
    const y = proj.yOf(a.price, this.paneId);
    return y == null ? null : [proj.xOf(a.time), y];
  }
  hitTest(px, py, proj, tol) {
    const p = this.pt(proj);
    return p != null && (Math.abs(py - p[1]) <= tol || Math.abs(px - p[0]) <= tol);
  }
  handlePoints(proj) {
    const p = this.pt(proj);
    return p ? [p] : [];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const p = this.pt(proj);
    return p ? { x: p[0] - 1, y: p[1] - 1, w: 2, h: 2 } : null;
  }
  priceRange() {
    const a = this.anchors[0];
    return a ? { min: a.price, max: a.price } : null;
  }
  // The horizontal arm spans the full width → never cull by time.
  timeExtent() {
    return null;
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/InfoLine.ts
var InfoLine = class extends TwoPointLine {
  constructor() {
    super(...arguments);
    this.type = "infoline";
  }
};

// src/core/drawings/types/TrendAngle.ts
var TrendAngle = class extends TwoPointLine {
  constructor() {
    super(...arguments);
    this.type = "trendangle";
  }
};

// src/core/drawings/types/Box.ts
function defaults3() {
  return { midline: false, midStyle: "dashed" };
}
var LINE_STYLES = new Set(LINE_STYLE_OPTIONS.map((o) => o.value));
var MIDLINE_ON = { path: "box.midline", in: [true] };
var Box = class extends Drawing {
  constructor(init) {
    super(init);
    this.type = "box";
    if (!this.box) this.box = defaults3();
  }
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "c1", free: "both" }, { role: "c2", free: "both" }] };
  }
  rect(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const ya = proj.yOf(a.price, this.paneId);
    const yb = proj.yOf(b.price, this.paneId);
    if (ya == null || yb == null) return null;
    return { x1: proj.xOf(a.time), y1: ya, x2: proj.xOf(b.time), y2: yb };
  }
  hitTest(px, py, proj, tol) {
    const r = this.rect(proj);
    if (!r) return false;
    if (this.style.fillColor && pointInBox(px, py, r.x1, r.y1, r.x2, r.y2)) return true;
    const edges = [
      [r.x1, r.y1, r.x2, r.y1],
      [r.x2, r.y1, r.x2, r.y2],
      [r.x2, r.y2, r.x1, r.y2],
      [r.x1, r.y2, r.x1, r.y1]
    ];
    return edges.some((e) => distToSegment(px, py, e[0], e[1], e[2], e[3]) <= tol);
  }
  handlePoints(proj) {
    const r = this.rect(proj);
    if (!r) return [];
    const mx = (r.x1 + r.x2) / 2;
    const my = (r.y1 + r.y2) / 2;
    return [
      [r.x1, r.y1],
      [r.x2, r.y2],
      [r.x2, r.y1],
      [r.x1, r.y2],
      [mx, r.y1],
      [r.x2, my],
      [mx, r.y2],
      [r.x1, my]
    ];
  }
  dragHandle(index, pt) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return;
    const map = [
      [a, a],
      [b, b],
      [b, a],
      [a, b],
      [null, a],
      [b, null],
      [null, b],
      [a, null]
    ];
    const [tx, ty] = map[index] ?? [null, null];
    if (tx) tx.time = pt.time;
    if (ty) ty.price = pt.price;
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const r = this.rect(proj);
    if (!r) return null;
    return { x: Math.min(r.x1, r.x2), y: Math.min(r.y1, r.y2), w: Math.abs(r.x2 - r.x1), h: Math.abs(r.y2 - r.y1) };
  }
  /**
   * The midline in pixels — halfway between the box's top and bottom edges ON SCREEN (the
   * same middle its label is centered on, so on a log scale too the line splits the box into
   * two equal halves), across the box's full width — with its color (the border's unless one
   * was picked) and style. Null while the midline is off.
   */
  midline(proj) {
    if (!this.box.midline) return null;
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const ya = proj.yOf(a.price, this.paneId);
    const yb = proj.yOf(b.price, this.paneId);
    if (ya == null || yb == null) return null;
    const xa = proj.xOf(a.time);
    const xb = proj.xOf(b.time);
    return { x1: Math.min(xa, xb), x2: Math.max(xa, xb), y: (ya + yb) / 2, color: this.box.midColor || this.style.lineColor, lineStyle: this.box.midStyle };
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
  schema() {
    return {
      fields: [
        ...BORDER_FIELDS,
        { path: "style.fillColor", label: msg("drawing.box.fillColor", "Fill color"), kind: "color", group: "fill" },
        { path: "box.midline", label: msg("drawing.box.midline", "Midline"), kind: "boolean", group: "line" },
        { path: "box.midColor", label: msg("drawing.box.midlineColor", "Midline color"), kind: "color", group: "line", when: MIDLINE_ON, fallback: "style.lineColor" },
        { path: "box.midStyle", label: msg("drawing.box.midlineStyle", "Midline style"), kind: "lineStyle", options: LINE_STYLE_OPTIONS, group: "line", when: MIDLINE_ON },
        ...TEXT_FIELDS
      ]
    };
  }
  writeProps() {
    const { midline, midColor, midStyle } = this.box;
    return midColor ? { midline, midColor, midStyle } : { midline, midStyle };
  }
  readProps(props) {
    const d = defaults3();
    const p = props;
    this.box = {
      midline: typeof p.midline === "boolean" ? p.midline : d.midline,
      midStyle: typeof p.midStyle === "string" && LINE_STYLES.has(p.midStyle) ? p.midStyle : d.midStyle
    };
    if (typeof p.midColor === "string" && p.midColor) this.box.midColor = p.midColor;
  }
};

// src/core/drawings/types/PinnedLabel.ts
var SIZE_PX = { tiny: 10, small: 12, normal: 14, large: 18, huge: 24, auto: 14 };
var PinnedLabel = class extends Drawing {
  /** The placeholder text when no text has been entered yet. */
  defaultLabel() {
    return msg("drawing.text.placeholder", "Text");
  }
  placeholderText() {
    return this.defaultLabel();
  }
  /** The string used to size the approximate hit box (subclasses with computed text override it). */
  labelText() {
    return this.text?.value ?? sourceText(this.defaultLabel());
  }
  anchorSchema() {
    return { min: 1, max: 1, slots: [{ role: "p", free: "both" }] };
  }
  /** Approximate pixel box of the label (the painter renders the precise glyphs). */
  box(proj) {
    const a = this.anchors[0];
    if (!a) return null;
    const y = proj.yOf(a.price, this.paneId);
    if (y == null) return null;
    const fs = SIZE_PX[this.text?.size ?? "normal"] ?? 14;
    const lines = this.labelText().split("\n");
    const cols = Math.max(1, ...lines.map((l) => l.length));
    return { x: proj.xOf(a.time), y, w: Math.max(12, cols * fs * 0.6) + 8, h: lines.length * fs * 1.4 + 4 };
  }
  hitTest(px, py, proj, _tol) {
    const b = this.box(proj);
    return b != null && pointInBox(px, py, b.x, b.y, b.x + b.w, b.y + b.h);
  }
  handlePoints(proj) {
    const a = this.anchors[0];
    const y = a ? proj.yOf(a.price, this.paneId) : null;
    return a && y != null ? [[proj.xOf(a.time), y]] : [];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    return this.box(proj);
  }
  priceRange() {
    const a = this.anchors[0];
    return a ? { min: a.price, max: a.price } : null;
  }
};

// src/core/drawings/types/TextLabel.ts
var TextLabel = class extends PinnedLabel {
  constructor(init) {
    super(init);
    this.type = "text";
    if (!this.text) this.text = { ...defaultText(), size: "large" };
  }
  schema() {
    return { fields: [...TEXT_FIELDS], textIsContent: true };
  }
};

// src/core/drawings/types/Note.ts
var Note = class extends PinnedLabel {
  constructor(init) {
    super(init);
    this.type = "note";
    if (!this.text) this.text = defaultText(sourceText(this.defaultLabel()));
  }
  defaultLabel() {
    return msg("drawing.note.placeholder", "Note");
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...FILL_FIELDS, ...TEXT_FIELDS], textIsContent: true };
  }
};

// src/core/drawings/types/PriceLabel.ts
var PriceLabel = class extends PinnedLabel {
  constructor() {
    super(...arguments);
    this.type = "pricelabel";
  }
  /** Sized from the (approximate) price string — the painter formats it precisely. */
  labelText() {
    const p = this.anchors[0]?.price;
    return p == null ? "0.00" : p.toFixed(2);
  }
  /** The label value is auto (the price), so expose only styling — not a `text.value` field. */
  schema() {
    return { fields: [...LINE_FIELDS, ...FILL_FIELDS, ...TEXT_FIELDS.filter((f) => f.path !== "text.value")] };
  }
};

// src/core/drawings/types/CalloutBase.ts
var SIZE_PX2 = { tiny: 10, small: 12, normal: 14, large: 18, huge: 24, auto: 14 };
var CalloutBase = class extends Drawing {
  constructor(init) {
    super(init);
    if (!this.text) this.text = defaultText(sourceText(this.defaultLabel()));
  }
  /** The placeholder text seeded for a fresh annotation. */
  defaultLabel() {
    return msg("drawing.callout.placeholder", "Callout");
  }
  placeholderText() {
    const label = this.defaultLabel();
    return sourceText(label) === "" ? null : label;
  }
  /** The string used to size the approximate hit box (auto-text subclasses override it). */
  labelText() {
    return this.text?.value ?? sourceText(this.defaultLabel());
  }
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "target", free: "both" }, { role: "box", free: "both" }] };
  }
  /** Approximate pixel box around the box anchor (the painter renders the precise glyphs). */
  box(proj) {
    const c = this.anchors[1];
    if (!c) return null;
    const cy = proj.yOf(c.price, this.paneId);
    if (cy == null) return null;
    const fs = SIZE_PX2[this.text?.size ?? "normal"] ?? 14;
    const lines = this.labelText().split("\n");
    const cols = Math.max(1, ...lines.map((l) => l.length));
    const w = Math.max(20, cols * fs * 0.6) + 16;
    const h = lines.length * fs * 1.4 + 12;
    return { x: proj.xOf(c.time) - w / 2, y: cy - h / 2, w, h };
  }
  /** The target tip + box-center pixels (drives the painter, hit-test, and the tip handle). */
  points(proj) {
    const t2 = this.anchors[0];
    const c = this.anchors[1];
    if (!t2 || !c) return null;
    const ty = proj.yOf(t2.price, this.paneId);
    const cy = proj.yOf(c.price, this.paneId);
    if (ty == null || cy == null) return null;
    return [
      [proj.xOf(t2.time), ty],
      [proj.xOf(c.time), cy]
    ];
  }
  hitTest(px, py, proj, tol) {
    const b = this.box(proj);
    if (b && pointInBox(px, py, b.x, b.y, b.x + b.w, b.y + b.h, tol)) return true;
    const p = this.points(proj);
    return p != null && distToSegment(px, py, p[0][0], p[0][1], p[1][0], p[1][1]) <= tol;
  }
  /** Only the pointer tip is a draggable handle — the box is moved by dragging its body, so no
   *  handle dot sits over the text. */
  handlePoints(proj) {
    const p = this.points(proj);
    return p ? [p[0]] : [];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  /** A body drag moves only the box; the pointer tip stays pinned at its target. */
  translateBody(dt, dp, orig) {
    const t2 = orig[0];
    const b = orig[1];
    if (!t2 || !b) return orig.map((o) => ({ time: o.time + dt, price: o.price + dp }));
    return [
      { time: t2.time, price: t2.price },
      { time: b.time + dt, price: b.price + dp }
    ];
  }
  bounds(proj) {
    return this.box(proj);
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...FILL_FIELDS, ...TEXT_FIELDS], textIsContent: true };
  }
};

// src/core/drawings/types/Callout.ts
var Callout = class extends CalloutBase {
  constructor() {
    super(...arguments);
    this.type = "callout";
  }
};

// src/core/drawings/types/PriceNote.ts
var PriceNote = class extends CalloutBase {
  constructor() {
    super(...arguments);
    this.type = "pricenote";
  }
  defaultLabel() {
    return "";
  }
  /** Sized from the (approximate) pinned price string — the painter formats it precisely. */
  labelText() {
    const p = this.anchors[0]?.price;
    return p == null ? "0.00" : p.toFixed(2);
  }
  /** The label is the auto price, so expose only styling — not a `text.value` field. */
  schema() {
    return { fields: [...LINE_FIELDS, ...FILL_FIELDS, ...TEXT_FIELDS.filter((f) => f.path !== "text.value")] };
  }
};

// src/core/drawings/types/Comment.ts
var Comment = class extends CalloutBase {
  constructor() {
    super(...arguments);
    this.type = "comment";
  }
  defaultLabel() {
    return msg("drawing.comment.placeholder", "Comment");
  }
};

// src/core/drawings/types/Signpost.ts
var Signpost = class extends CalloutBase {
  constructor() {
    super(...arguments);
    this.type = "signpost";
  }
  defaultLabel() {
    return msg("drawing.signpost.placeholder", "Signpost");
  }
};

// src/core/drawings/types/SegmentDrawing.ts
var SegmentDrawing = class extends Drawing {
  hitTest(px, py, proj, tol) {
    const g = this.geometry(proj);
    if (!g) return false;
    if (this.style.fillColor && g.fill && pointInPolygon(px, py, g.fill)) return true;
    return g.segments.some((s) => distToSegment(px, py, s[0], s[1], s[2], s[3]) <= tol);
  }
  handlePoints(proj) {
    const pts = [];
    for (const a of this.anchors) {
      const y = proj.yOf(a.price, this.paneId);
      if (y == null) return [];
      pts.push([proj.xOf(a.time), y]);
    }
    return pts;
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const pts = this.handlePoints(proj);
    if (pts.length === 0) return null;
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
};

// src/core/drawings/types/ParallelChannel.ts
var ParallelChannel = class extends SegmentDrawing {
  constructor() {
    super(...arguments);
    this.type = "parallelchannel";
  }
  anchorSchema() {
    return {
      min: 3,
      max: 3,
      slots: [
        { role: "p1", free: "both" },
        { role: "p2", free: "both" },
        { role: "offset", free: "y" }
        // width only — drag the midpoint handle vertically
      ]
    };
  }
  /**
   * The 3rd anchor is the parallel line's price AT THE BASELINE MIDPOINT (its time is
   * ignored). The cursor, though, sits near p2, so storing it raw would read as an offset
   * of about half the baseline's price span and snap the channel wide open. Measure the
   * cursor's vertical gap from the baseline at its own time and re-express it as the
   * midpoint price, so the channel line passes through the cursor.
   */
  placeAnchor(index, point) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (index !== 2 || !a || !b) return point;
    const span = b.time - a.time;
    const baseAtCursor = span === 0 ? a.price : a.price + (b.price - a.price) * (point.time - a.time) / span;
    return { time: (a.time + b.time) / 2, price: (a.price + b.price) / 2 + (point.price - baseAtCursor) };
  }
  /** Price delta of the parallel line from the baseline, measured at the midpoint. */
  offset() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    const c = this.anchors[2];
    if (!a || !b || !c) return 0;
    return c.price - (a.price + b.price) / 2;
  }
  /** Handles: the two baseline ends + the offset handle ON the parallel line at the midpoint. */
  handlePoints(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return [];
    const ya = proj.yOf(a.price, this.paneId);
    const yb = proj.yOf(b.price, this.paneId);
    if (ya == null || yb == null) return [];
    const pts = [
      [proj.xOf(a.time), ya],
      [proj.xOf(b.time), yb]
    ];
    const c = this.anchors[2];
    if (c) {
      const yc = proj.yOf(c.price, this.paneId);
      if (yc != null) pts.push([proj.xOf((a.time + b.time) / 2), yc]);
    }
    return pts;
  }
  /** The channel spans the baseline's time only (the offset anchor's time is ignored). */
  timeExtent() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.time, b.time), max: Math.max(a.time, b.time) };
  }
  geometry(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const d = this.offset();
    const xa = proj.xOf(a.time);
    const xb = proj.xOf(b.time);
    const ya = proj.yOf(a.price, this.paneId);
    const yb = proj.yOf(b.price, this.paneId);
    const ya2 = proj.yOf(a.price + d, this.paneId);
    const yb2 = proj.yOf(b.price + d, this.paneId);
    if (ya == null || yb == null || ya2 == null || yb2 == null) return null;
    return {
      segments: [
        [xa, ya, xb, yb],
        [xa, ya2, xb, yb2]
      ],
      fill: [
        [xa, ya],
        [xb, yb],
        [xb, yb2],
        [xa, ya2]
      ]
    };
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const d = this.offset();
    const prices = [a.price, b.price, a.price + d, b.price + d];
    const c = this.anchors[2];
    if (c) prices.push(c.price);
    return { min: Math.min(...prices), max: Math.max(...prices) };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...FILL_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/DisjointChannel.ts
var DisjointChannel = class extends SegmentDrawing {
  constructor() {
    super(...arguments);
    this.type = "disjointchannel";
  }
  anchorSchema() {
    return {
      min: 4,
      max: 4,
      slots: [
        { role: "top1", free: "both" },
        { role: "top2", free: "both" },
        { role: "bot1", free: "both" },
        { role: "bot2", free: "both" }
      ]
    };
  }
  seg(i, j, proj) {
    const a = this.anchors[i];
    const b = this.anchors[j];
    if (!a || !b) return null;
    const ya = proj.yOf(a.price, this.paneId);
    const yb = proj.yOf(b.price, this.paneId);
    if (ya == null || yb == null) return null;
    return [proj.xOf(a.time), ya, proj.xOf(b.time), yb];
  }
  geometry(proj) {
    const top = this.seg(0, 1, proj);
    const bot = this.seg(2, 3, proj);
    const segments = [top, bot].filter((s) => s != null);
    if (segments.length === 0) return null;
    const fill = top && bot ? [
      [top[0], top[1]],
      [top[2], top[3]],
      [bot[2], bot[3]],
      [bot[0], bot[1]]
    ] : null;
    return { segments, fill };
  }
  priceRange() {
    if (this.anchors.length === 0) return null;
    const ps = this.anchors.map((a) => a.price);
    return { min: Math.min(...ps), max: Math.max(...ps) };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...FILL_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/FlatTopBottom.ts
var FlatTopBottom = class extends SegmentDrawing {
  constructor() {
    super(...arguments);
    this.type = "flattopbottom";
  }
  anchorSchema() {
    return {
      min: 3,
      max: 3,
      slots: [
        { role: "p1", free: "both" },
        { role: "p2", free: "both" },
        { role: "flat", free: "y" }
        // only the flat side's price matters
      ]
    };
  }
  /** Handles: the two baseline ends + the flat-side handle at the baseline midpoint. */
  handlePoints(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return [];
    const ya = proj.yOf(a.price, this.paneId);
    const yb = proj.yOf(b.price, this.paneId);
    if (ya == null || yb == null) return [];
    const pts = [
      [proj.xOf(a.time), ya],
      [proj.xOf(b.time), yb]
    ];
    const c = this.anchors[2];
    if (c) {
      const yc = proj.yOf(c.price, this.paneId);
      if (yc != null) pts.push([proj.xOf((a.time + b.time) / 2), yc]);
    }
    return pts;
  }
  /** The channel spans the baseline's time only (the flat anchor's time is ignored). */
  timeExtent() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.time, b.time), max: Math.max(a.time, b.time) };
  }
  geometry(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const xa = proj.xOf(a.time);
    const xb = proj.xOf(b.time);
    const ya = proj.yOf(a.price, this.paneId);
    const yb = proj.yOf(b.price, this.paneId);
    if (ya == null || yb == null) return null;
    const c = this.anchors[2];
    if (!c) return { segments: [[xa, ya, xb, yb]], fill: null };
    const flatY = proj.yOf(c.price, this.paneId);
    if (flatY == null) return null;
    return {
      segments: [
        [xa, ya, xb, yb],
        // sloped side
        [xa, flatY, xb, flatY]
        // flat side (constant price)
      ],
      fill: [
        [xa, ya],
        [xb, yb],
        [xb, flatY],
        [xa, flatY]
      ]
    };
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const prices = [a.price, b.price];
    const c = this.anchors[2];
    if (c) prices.push(c.price);
    return { min: Math.min(...prices), max: Math.max(...prices) };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...FILL_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/RegressionChannel.ts
var DEVIATIONS = 2;
function defaultRegressionStyle() {
  return {
    midColor: palette.NEUTRAL,
    // neutral gray midline
    midStyle: "solid",
    upperColor: palette.BULLISH,
    upperStyle: "solid",
    lowerColor: palette.BEARISH,
    lowerStyle: "solid",
    upperFill: `${palette.BULLISH}26`,
    // translucent, mid → upper
    lowerFill: `${palette.BEARISH}26`,
    // translucent, mid → lower
    showR2: true
  };
}
function computeRegressionFit(bars) {
  const n = bars.length;
  if (n < 2) return null;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  let sumYY = 0;
  for (let i = 0; i < n; i += 1) {
    const y = bars[i].close;
    sumX += i;
    sumY += y;
    sumXY += i * y;
    sumXX += i * i;
    sumYY += y * y;
  }
  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  let sse = 0;
  for (let i = 0; i < n; i += 1) {
    const resid = bars[i].close - (intercept + slope * i);
    sse += resid * resid;
  }
  const sigma = Math.sqrt(sse / n);
  const den = Math.sqrt(denom * (n * sumYY - sumY * sumY));
  const r = den === 0 ? 0 : (n * sumXY - sumX * sumY) / den;
  return {
    t0: bars[0].time,
    t1: bars[n - 1].time,
    mid0: intercept,
    mid1: intercept + slope * (n - 1),
    dev: DEVIATIONS * sigma,
    r2: Math.max(0, Math.min(1, r * r)),
    n
  };
}
var RegressionChannel = class extends Drawing {
  constructor(init) {
    super(init);
    this.type = "regressionchannel";
    /** Last computed price span (midline ± band), cached so autoscale's `priceRange()`
     *  — which gets no projector — can fold the channel in without recomputing. */
    this.cachedRange = null;
    if (!this.reg) this.reg = defaultRegressionStyle();
  }
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "start", free: "x" }, { role: "end", free: "x" }] };
  }
  /** Fit against the bars in the anchor time-range, caching the price span for autoscale. */
  fit(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const from = Math.min(a.time, b.time);
    const to = Math.max(a.time, b.time);
    const bars = proj.barsInRange?.(from, to) ?? null;
    const f = bars ? computeRegressionFit(bars) : null;
    if (f) {
      this.cachedRange = { min: Math.min(f.mid0, f.mid1) - f.dev, max: Math.max(f.mid0, f.mid1) + f.dev };
    }
    return f;
  }
  /** Resolve the fit to pixel geometry for the painter + hit-test. */
  layout(proj) {
    const f = this.fit(proj);
    if (!f) return null;
    const midY0 = proj.yOf(f.mid0, this.paneId);
    const midY1 = proj.yOf(f.mid1, this.paneId);
    const upperY0 = proj.yOf(f.mid0 + f.dev, this.paneId);
    const upperY1 = proj.yOf(f.mid1 + f.dev, this.paneId);
    const lowerY0 = proj.yOf(f.mid0 - f.dev, this.paneId);
    const lowerY1 = proj.yOf(f.mid1 - f.dev, this.paneId);
    if (midY0 == null || midY1 == null || upperY0 == null || upperY1 == null || lowerY0 == null || lowerY1 == null) return null;
    return {
      x0: proj.xOf(f.t0),
      x1: proj.xOf(f.t1),
      midY0,
      midY1,
      upperY0,
      upperY1,
      lowerY0,
      lowerY1,
      r2: f.r2,
      showR2: this.reg.showR2
    };
  }
  /** The band outline polygon (upper edge left→right, then lower edge right→left). */
  band(proj) {
    const L = this.layout(proj);
    if (!L) return null;
    return [
      [L.x0, L.upperY0],
      [L.x1, L.upperY1],
      [L.x1, L.lowerY1],
      [L.x0, L.lowerY0]
    ];
  }
  hitTest(px, py, proj, tol) {
    const L = this.layout(proj);
    if (!L) return false;
    const poly = [
      [L.x0, L.upperY0],
      [L.x1, L.upperY1],
      [L.x1, L.lowerY1],
      [L.x0, L.lowerY0]
    ];
    if (pointInPolygon(px, py, poly)) return true;
    const lines = [
      [L.x0, L.midY0, L.x1, L.midY1],
      [L.x0, L.upperY0, L.x1, L.upperY1],
      [L.x0, L.lowerY0, L.x1, L.lowerY1]
    ];
    return lines.some((s) => distToSegment(px, py, s[0], s[1], s[2], s[3]) <= tol);
  }
  handlePoints(proj) {
    const L = this.layout(proj);
    if (L) return [[L.x0, L.midY0], [L.x1, L.midY1]];
    const pts = [];
    for (const a of this.anchors) {
      const y = proj.yOf(a.price, this.paneId);
      if (y == null) return [];
      pts.push([proj.xOf(a.time), y]);
    }
    return pts;
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const poly = this.band(proj);
    if (!poly) return null;
    const xs = poly.map((p) => p[0]);
    const ys = poly.map((p) => p[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
  priceRange() {
    if (this.cachedRange) return this.cachedRange;
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
  schema() {
    return {
      fields: [
        { path: "reg.midColor", label: msg("drawing.regressionchannel.regMidColor", "Midline color"), kind: "color", group: "line" },
        { path: "reg.midStyle", label: msg("drawing.regressionchannel.regMidStyle", "Midline style"), kind: "lineStyle", group: "line" },
        { path: "reg.upperColor", label: msg("drawing.regressionchannel.regUpperColor", "Upper line color"), kind: "color", group: "line" },
        { path: "reg.upperStyle", label: msg("drawing.regressionchannel.regUpperStyle", "Upper line style"), kind: "lineStyle", group: "line" },
        { path: "reg.lowerColor", label: msg("drawing.regressionchannel.regLowerColor", "Lower line color"), kind: "color", group: "line" },
        { path: "reg.lowerStyle", label: msg("drawing.regressionchannel.regLowerStyle", "Lower line style"), kind: "lineStyle", group: "line" },
        { path: "reg.upperFill", label: msg("drawing.regressionchannel.regUpperFill", "Upper fill"), kind: "color", group: "fill" },
        { path: "reg.lowerFill", label: msg("drawing.regressionchannel.regLowerFill", "Lower fill"), kind: "color", group: "fill" },
        { path: "reg.showR2", label: msg("drawing.regressionchannel.regShowR2", "Show R²"), kind: "boolean", group: "behavior" }
      ]
    };
  }
  writeProps() {
    return { ...this.reg };
  }
  readProps(props) {
    this.reg = { ...defaultRegressionStyle(), ...props };
  }
};

// src/core/drawings/types/AnchoredVwap.ts
var TRANSPARENT_BAND = `${palette.INFO}00`;
function defaultVwapStyle() {
  return {
    midColor: palette.INFO,
    // VWAP midline (opaque)
    midStyle: "solid",
    multiplier: 1,
    upperColor: TRANSPARENT_BAND,
    // band edges hidden by default
    upperStyle: "solid",
    lowerColor: TRANSPARENT_BAND,
    lowerStyle: "solid",
    bandFill: `${palette.INFO}33`
    // band hue at ~20% opacity
  };
}
function computeVwap(bars, mult) {
  const n = bars.length;
  if (n < 1) return null;
  let totalVol = 0;
  for (const b of bars) totalVol += b.volume > 0 ? b.volume : 0;
  const useVol = totalVol > 0;
  let cumW = 0;
  let cumPV = 0;
  let cumP2V = 0;
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const b = bars[i];
    const tp = (b.high + b.low + b.close) / 3;
    const w = useVol ? Math.max(0, b.volume) : 1;
    cumW += w;
    cumPV += tp * w;
    cumP2V += tp * tp * w;
    const mid = cumW > 0 ? cumPV / cumW : tp;
    const variance = cumW > 0 ? Math.max(0, cumP2V / cumW - mid * mid) : 0;
    const dev = Math.sqrt(variance) * mult;
    out.push({ time: b.time, mid, upper: mid + dev, lower: mid - dev });
  }
  return out;
}
var AnchoredVwap = class extends Drawing {
  constructor(init) {
    super(init);
    this.type = "anchoredvwap";
    /** Last computed price span (min lower … max upper), cached so autoscale's `priceRange()`
     *  — which gets no projector — folds the curve in without recomputing. */
    this.cachedRange = null;
    /** Last computed time span (anchor bar … last bar), cached for `timeExtent()` culling. */
    this.cachedExtent = null;
    if (!this.vwap) this.vwap = defaultVwapStyle();
  }
  anchorSchema() {
    return { min: 1, max: 1, slots: [{ role: "anchor", free: "x" }] };
  }
  /** Compute the VWAP samples from the anchor time forward, caching the price + time spans. */
  series(proj) {
    const a = this.anchors[0];
    if (!a) return null;
    const bars = proj.barsInRange?.(a.time, Number.POSITIVE_INFINITY) ?? null;
    if (!bars || bars.length < 1) return null;
    const pts = computeVwap(
      bars.map((b) => ({ time: b.time, high: b.high, low: b.low, close: b.close, volume: b.volume ?? 0 })),
      this.vwap.multiplier
    );
    if (pts && pts.length > 0) {
      let min = Infinity;
      let max = -Infinity;
      for (const p of pts) {
        if (p.lower < min) min = p.lower;
        if (p.upper > max) max = p.upper;
      }
      this.cachedRange = { min, max };
      this.cachedExtent = { min: pts[0].time, max: pts[pts.length - 1].time };
    }
    return pts;
  }
  /** Resolve the samples to pixel polylines for the painter + hit-test. */
  layout(proj) {
    const pts = this.series(proj);
    if (!pts) return null;
    const mid = [];
    const upper = [];
    const lower = [];
    for (const p of pts) {
      const x = proj.xOf(p.time);
      const my = proj.yOf(p.mid, this.paneId);
      const uy = proj.yOf(p.upper, this.paneId);
      const ly = proj.yOf(p.lower, this.paneId);
      if (my == null || uy == null || ly == null) continue;
      mid.push([x, my]);
      upper.push([x, uy]);
      lower.push([x, ly]);
    }
    return mid.length > 0 ? { mid, upper, lower } : null;
  }
  hitTest(px, py, proj, tol) {
    const L = this.layout(proj);
    if (!L) return false;
    return polylineHit(px, py, L.mid, tol) || !isTransparentStrokeColor(this.vwap.upperColor) && polylineHit(px, py, L.upper, tol) || !isTransparentStrokeColor(this.vwap.lowerColor) && polylineHit(px, py, L.lower, tol);
  }
  handlePoints(proj) {
    const L = this.layout(proj);
    if (L && L.mid.length > 0) return [L.mid[0]];
    const a = this.anchors[0];
    if (!a) return [];
    const y = proj.yOf(a.price, this.paneId);
    return y == null ? [] : [[proj.xOf(a.time), y]];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const L = this.layout(proj);
    if (!L) return null;
    const pts = [...L.upper, ...L.lower];
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
  priceRange() {
    return this.cachedRange;
  }
  /** Spans anchor→last-bar (cached from the last compute); null before the first paint so it
   *  isn't culled from autoscale prematurely. */
  timeExtent() {
    return this.cachedExtent;
  }
  schema() {
    return {
      fields: [
        { path: "vwap.midColor", label: msg("drawing.anchoredvwap.vwapMidColor", "VWAP color"), kind: "color", group: "line" },
        { path: "vwap.midStyle", label: msg("drawing.anchoredvwap.vwapMidStyle", "VWAP style"), kind: "lineStyle", group: "line" },
        { path: "vwap.multiplier", label: msg("drawing.anchoredvwap.vwapMultiplier", "Band multiplier"), kind: "number", min: 0.5, max: 5, step: 0.5, group: "behavior" },
        { path: "vwap.upperColor", label: msg("drawing.anchoredvwap.vwapUpperColor", "Upper band color"), kind: "color", group: "line" },
        { path: "vwap.lowerColor", label: msg("drawing.anchoredvwap.vwapLowerColor", "Lower band color"), kind: "color", group: "line" },
        { path: "vwap.bandFill", label: msg("drawing.anchoredvwap.vwapBandFill", "Band fill"), kind: "color", group: "fill" }
      ]
    };
  }
  writeProps() {
    return { ...this.vwap };
  }
  readProps(props) {
    this.vwap = { ...defaultVwapStyle(), ...props };
  }
};
function polylineHit(px, py, pts, tol) {
  for (let i = 1; i < pts.length; i += 1) {
    if (distToSegment(px, py, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) <= tol) return true;
  }
  return false;
}

// src/core/drawings/types/FixedRangeVolumeProfile.ts
var OUTSIDE_UP = `${palette.BULLISH}66`;
var OUTSIDE_DOWN = `${palette.BEARISH}66`;
var VA_UP = `${palette.BULLISH}BF`;
var VA_DOWN = `${palette.BEARISH}BF`;
function defaultFrvpStyle() {
  return {
    rows: 24,
    valueAreaPct: 70,
    widthPct: 35,
    anchor: "left",
    upColor: OUTSIDE_UP,
    downColor: OUTSIDE_DOWN,
    vaUpColor: VA_UP,
    vaDownColor: VA_DOWN,
    showVah: true,
    vahColor: palette.NEUTRAL,
    vahStyle: "solid",
    showVal: true,
    valColor: palette.NEUTRAL,
    valStyle: "solid",
    showPoc: true,
    pocColor: void 0,
    // theme contrast ink until the user picks a color
    pocStyle: "solid",
    showDevelopingPoc: false,
    developingPocColor: palette.ACCENT,
    developingPocStyle: "dotted",
    showDevelopingVa: false,
    developingVaColor: palette.ACCENT,
    developingVaStyle: "dotted"
  };
}
function clampIndex(k, n) {
  return k < 0 ? 0 : k >= n ? n - 1 : k;
}
function growValueArea(rows, poc, valueAreaFrac) {
  const n = rows.length;
  let total = 0;
  let maxTotal = 0;
  for (let k = 0; k < n; k += 1) {
    const t2 = rows[k].up + rows[k].down;
    total += t2;
    if (t2 > maxTotal) maxTotal = t2;
  }
  const target = total * Math.min(1, Math.max(0, valueAreaFrac));
  let vaFrom = poc;
  let vaTo = poc;
  let acc = maxTotal;
  while (acc < target && (vaFrom > 0 || vaTo < n - 1)) {
    const below = vaFrom > 0 ? rows[vaFrom - 1].up + rows[vaFrom - 1].down : -1;
    const above = vaTo < n - 1 ? rows[vaTo + 1].up + rows[vaTo + 1].down : -1;
    if (above > below) {
      vaTo += 1;
      acc += above;
    } else {
      vaFrom -= 1;
      acc += below;
    }
  }
  return { vaFrom, vaTo };
}
function accumulateBar(rows, min, rowH, bar) {
  const v = bar.volume;
  if (!(v > 0)) return;
  const n = rows.length;
  const side = bar.close >= bar.open ? "up" : "down";
  const hit = /* @__PURE__ */ new Set();
  for (const p of [bar.open, bar.high, bar.low, bar.close]) {
    hit.add(clampIndex(Math.floor((p - min) / rowH), n));
  }
  for (const k of hit) rows[k][side] += v;
}
function findPoc(rows) {
  let maxTotal = 0;
  let poc = 0;
  for (let k = 0; k < rows.length; k += 1) {
    const t2 = rows[k].up + rows[k].down;
    if (t2 > maxTotal) {
      maxTotal = t2;
      poc = k;
    }
  }
  return maxTotal > 0 ? { poc, maxTotal } : null;
}
function buildEstimatedProfile(bars, rowCount, valueAreaFrac) {
  let min = Infinity;
  let max = -Infinity;
  for (const b of bars) {
    if (!(b.volume > 0)) continue;
    if (b.low < min) min = b.low;
    if (b.high > max) max = b.high;
  }
  if (!Number.isFinite(min)) return null;
  const n = max > min ? Math.max(1, Math.round(rowCount)) : 1;
  const rowH = max > min ? (max - min) / n : 1;
  const rows = Array.from({ length: n }, (_, k) => ({ price: min + k * rowH, up: 0, down: 0 }));
  for (const b of bars) accumulateBar(rows, min, rowH, b);
  const pocInfo = findPoc(rows);
  if (!pocInfo) return null;
  const { poc, maxTotal } = pocInfo;
  const { vaFrom, vaTo } = growValueArea(rows, poc, valueAreaFrac);
  return { rows, rowH, min, maxTotal, poc, vaFrom, vaTo };
}
function computeFixedRangeProfile(bars, rowCount, valueAreaFrac, wantDeveloping) {
  const profile = buildEstimatedProfile(bars, rowCount, valueAreaFrac);
  if (!profile) return null;
  if (!wantDeveloping || bars.length < 1) {
    return { profile, developingPoc: [], developingVaHigh: [], developingVaLow: [] };
  }
  const { min, rowH } = profile;
  const n = profile.rows.length;
  const rows = Array.from({ length: n }, (_, k) => ({ price: min + k * rowH, up: 0, down: 0 }));
  const developingPoc = [];
  const developingVaHigh = [];
  const developingVaLow = [];
  for (const bar of bars) {
    accumulateBar(rows, min, rowH, bar);
    const pocInfo = findPoc(rows);
    if (!pocInfo) continue;
    const { poc } = pocInfo;
    const { vaFrom, vaTo } = growValueArea(rows, poc, valueAreaFrac);
    developingPoc.push({ time: bar.time, price: rows[poc].price + rowH / 2 });
    developingVaHigh.push({ time: bar.time, price: rows[vaTo].price + rowH });
    developingVaLow.push({ time: bar.time, price: rows[vaFrom].price });
  }
  return { profile, developingPoc, developingVaHigh, developingVaLow };
}
var FixedRangeVolumeProfile = class extends Drawing {
  constructor(init) {
    super(init);
    this.type = "fixedrangevp";
    this.cachedRange = null;
    if (!this.frvp) this.frvp = defaultFrvpStyle();
  }
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "start", free: "x" }, { role: "end", free: "x" }] };
  }
  /** Bars in the anchor time-range (inclusive), or null when either anchor / feed is missing. */
  barsInSpan(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const from = Math.min(a.time, b.time);
    const to = Math.max(a.time, b.time);
    const raw = proj.barsInRange?.(from, to) ?? null;
    if (!raw || raw.length < 1) return null;
    return raw.map((bar) => ({
      time: bar.time,
      open: bar.open,
      high: bar.high,
      low: bar.low,
      close: bar.close,
      volume: bar.volume ?? 0
    }));
  }
  /** Compute the profile (+ developing series when enabled), caching the price span for autoscale. */
  compute(proj) {
    const bars = this.barsInSpan(proj);
    if (!bars) return null;
    const s = this.frvp;
    const wantDev = s.showDevelopingPoc || s.showDevelopingVa;
    const result = computeFixedRangeProfile(bars, s.rows, s.valueAreaPct / 100, wantDev);
    if (result) {
      const { profile } = result;
      this.cachedRange = {
        min: profile.min,
        max: profile.min + profile.rowH * profile.rows.length
      };
    }
    return result;
  }
  /** Resolve the compute to pixel geometry for the painter + hit-test. */
  layout(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const computed = this.compute(proj);
    if (!computed) return null;
    const { profile } = computed;
    const t0 = Math.min(a.time, b.time);
    const t1 = Math.max(a.time, b.time);
    const x0 = proj.xOf(t0);
    const x1 = proj.xOf(t1);
    const spanW = Math.abs(x1 - x0);
    const maxW = Math.max(1, Math.min(100, Math.max(0, this.frvp.widthPct)) / 100 * spanW);
    const growRight = this.frvp.anchor === "left";
    const anchorX = growRight ? Math.min(x0, x1) : Math.max(x0, x1);
    const grow = growRight ? 1 : -1;
    const yEdges = [];
    for (let k = 0; k <= profile.rows.length; k += 1) {
      const y = proj.yOf(profile.min + k * profile.rowH, this.paneId);
      if (y == null) return null;
      yEdges.push(y);
    }
    const yAt = (price) => proj.yOf(price, this.paneId);
    const vahPrice = profile.rows[profile.vaTo].price + profile.rowH;
    const valPrice = profile.rows[profile.vaFrom].price;
    const pocPrice = profile.rows[profile.poc].price + profile.rowH / 2;
    const toPoly = (pts) => {
      const out = [];
      for (const p of pts) {
        const y = yAt(p.price);
        if (y == null) continue;
        out.push([proj.xOf(p.time), y]);
      }
      return out;
    };
    return {
      x0: Math.min(x0, x1),
      x1: Math.max(x0, x1),
      anchorX,
      maxW,
      grow,
      profile,
      yEdges,
      vahY: yAt(vahPrice),
      valY: yAt(valPrice),
      pocY: yAt(pocPrice),
      developingPoc: toPoly(computed.developingPoc),
      developingVaHigh: toPoly(computed.developingVaHigh),
      developingVaLow: toPoly(computed.developingVaLow)
    };
  }
  hitTest(px, py, proj, tol) {
    const L = this.layout(proj);
    if (!L) return false;
    const left = L.grow === 1 ? L.anchorX : L.anchorX - L.maxW;
    const right = L.grow === 1 ? L.anchorX + L.maxW : L.anchorX;
    const yLo = Math.min(L.yEdges[0], L.yEdges[L.yEdges.length - 1]);
    const yHi = Math.max(L.yEdges[0], L.yEdges[L.yEdges.length - 1]);
    if (pointInPolygon(px, py, [
      [left, yLo],
      [right, yLo],
      [right, yHi],
      [left, yHi]
    ])) return true;
    const hLines = [
      [L.x0, L.vahY],
      [L.x0, L.valY],
      [L.x0, L.pocY]
    ];
    for (const [, y] of hLines) {
      if (y != null && distToSegment(px, py, L.x0, y, L.x1, y) <= tol) return true;
    }
    for (const poly of [L.developingPoc, L.developingVaHigh, L.developingVaLow]) {
      for (let i = 1; i < poly.length; i += 1) {
        if (distToSegment(px, py, poly[i - 1][0], poly[i - 1][1], poly[i][0], poly[i][1]) <= tol) return true;
      }
    }
    return false;
  }
  handlePoints(proj) {
    const L = this.layout(proj);
    if (L && L.pocY != null) return [[L.x0, L.pocY], [L.x1, L.pocY]];
    const pts = [];
    for (const a of this.anchors) {
      const y = proj.yOf(a.price, this.paneId);
      if (y == null) return [];
      pts.push([proj.xOf(a.time), y]);
    }
    return pts;
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const L = this.layout(proj);
    if (!L) return null;
    const left = Math.min(L.x0, L.grow === 1 ? L.anchorX : L.anchorX - L.maxW);
    const right = Math.max(L.x1, L.grow === 1 ? L.anchorX + L.maxW : L.anchorX);
    const yLo = Math.min(L.yEdges[0], L.yEdges[L.yEdges.length - 1]);
    const yHi = Math.max(L.yEdges[0], L.yEdges[L.yEdges.length - 1]);
    return { x: left, y: yLo, w: right - left, h: yHi - yLo };
  }
  priceRange() {
    if (this.cachedRange) return this.cachedRange;
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
  schema() {
    return {
      fields: [
        { path: "frvp.rows", label: msg("drawing.fixedrangevp.frvpRows", "Rows"), kind: "number", min: 1, max: 500, step: 1, group: "behavior" },
        { path: "frvp.valueAreaPct", label: msg("drawing.fixedrangevp.frvpValueAreaPct", "Value Area"), kind: "number", min: 0, max: 100, step: 1, group: "behavior" },
        { path: "frvp.widthPct", label: msg("drawing.fixedrangevp.frvpWidthPct", "Width %"), kind: "number", min: 0, max: 100, step: 1, group: "behavior" },
        {
          path: "frvp.anchor",
          label: msg("drawing.fixedrangevp.frvpAnchor", "Anchor"),
          kind: "select",
          options: [
            { value: "right", label: msg("drawing.fixedrangevp.option.right", "Right") },
            { value: "left", label: msg("drawing.fixedrangevp.option.left", "Left") }
          ],
          group: "behavior"
        },
        { path: "frvp.upColor", label: msg("drawing.fixedrangevp.frvpUpColor", "Up Volume"), kind: "color", group: "fill" },
        { path: "frvp.downColor", label: msg("drawing.fixedrangevp.frvpDownColor", "Down Volume"), kind: "color", group: "fill" },
        { path: "frvp.vaUpColor", label: msg("drawing.fixedrangevp.frvpVaUpColor", "Value Area Up"), kind: "color", group: "fill" },
        { path: "frvp.vaDownColor", label: msg("drawing.fixedrangevp.frvpVaDownColor", "Value Area Down"), kind: "color", group: "fill" },
        { path: "frvp.showVah", label: msg("drawing.fixedrangevp.frvpShowVah", "VAH"), kind: "boolean", group: "line" },
        { path: "frvp.vahColor", label: msg("drawing.fixedrangevp.frvpVahColor", "VAH color"), kind: "color", group: "line" },
        { path: "frvp.vahStyle", label: msg("drawing.fixedrangevp.frvpVahStyle", "VAH style"), kind: "lineStyle", options: LINE_STYLE_OPTIONS, group: "line" },
        { path: "frvp.showVal", label: msg("drawing.fixedrangevp.frvpShowVal", "VAL"), kind: "boolean", group: "line" },
        { path: "frvp.valColor", label: msg("drawing.fixedrangevp.frvpValColor", "VAL color"), kind: "color", group: "line" },
        { path: "frvp.valStyle", label: msg("drawing.fixedrangevp.frvpValStyle", "VAL style"), kind: "lineStyle", options: LINE_STYLE_OPTIONS, group: "line" },
        { path: "frvp.showPoc", label: msg("drawing.fixedrangevp.frvpShowPoc", "POC"), kind: "boolean", group: "line" },
        { path: "frvp.pocColor", label: msg("drawing.fixedrangevp.frvpPocColor", "POC color"), kind: "color", group: "line" },
        { path: "frvp.pocStyle", label: msg("drawing.fixedrangevp.frvpPocStyle", "POC style"), kind: "lineStyle", options: LINE_STYLE_OPTIONS, group: "line" },
        { path: "frvp.showDevelopingPoc", label: msg("drawing.fixedrangevp.frvpShowDevelopingPoc", "Developing POC"), kind: "boolean", group: "line" },
        { path: "frvp.developingPocColor", label: msg("drawing.fixedrangevp.frvpDevelopingPocColor", "Developing POC color"), kind: "color", group: "line" },
        { path: "frvp.developingPocStyle", label: msg("drawing.fixedrangevp.frvpDevelopingPocStyle", "Developing POC style"), kind: "lineStyle", options: LINE_STYLE_OPTIONS, group: "line" },
        { path: "frvp.showDevelopingVa", label: msg("drawing.fixedrangevp.frvpShowDevelopingVa", "Developing VA"), kind: "boolean", group: "line" },
        { path: "frvp.developingVaColor", label: msg("drawing.fixedrangevp.frvpDevelopingVaColor", "Developing VA color"), kind: "color", group: "line" },
        { path: "frvp.developingVaStyle", label: msg("drawing.fixedrangevp.frvpDevelopingVaStyle", "Developing VA style"), kind: "lineStyle", options: LINE_STYLE_OPTIONS, group: "line" }
      ]
    };
  }
  writeProps() {
    return { ...this.frvp };
  }
  readProps(props) {
    this.frvp = { ...defaultFrvpStyle(), ...props };
  }
};

// src/core/drawings/types/Pitchfork.ts
var Pitchfork = class extends SegmentDrawing {
  constructor() {
    super(...arguments);
    this.type = "pitchfork";
  }
  anchorSchema() {
    return {
      min: 3,
      max: 3,
      slots: [
        { role: "pivot", free: "both" },
        { role: "upper", free: "both" },
        { role: "lower", free: "both" }
      ]
    };
  }
  geometry(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const px = (p) => {
      const y = proj.yOf(p.price, this.paneId);
      return y == null ? null : [proj.xOf(p.time), y];
    };
    const P0 = px(a);
    const P1 = px(b);
    if (!P0 || !P1) return null;
    const c = this.anchors[2];
    if (!c) return { segments: [[P0[0], P0[1], P1[0], P1[1]]], fill: null };
    const P2 = px(c);
    if (!P2) return null;
    const mx = (P1[0] + P2[0]) / 2;
    const my = (P1[1] + P2[1]) / 2;
    const dx = mx - P0[0];
    const dy = my - P0[1];
    const w = proj.width;
    const h = proj.height;
    return {
      segments: [
        extendRay(P0[0], P0[1], mx, my, "right", w, h),
        // median
        extendRay(P1[0], P1[1], P1[0] + dx, P1[1] + dy, "right", w, h),
        // upper tine
        extendRay(P2[0], P2[1], P2[0] + dx, P2[1] + dy, "right", w, h),
        // lower tine
        [P1[0], P1[1], P2[0], P2[1]]
        // base line p2–p3
      ],
      fill: null
    };
  }
  priceRange() {
    if (this.anchors.length === 0) return null;
    const ps = this.anchors.map((p) => p.price);
    return { min: Math.min(...ps), max: Math.max(...ps) };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/PitchforkVariant.ts
var PitchforkVariant = class extends SegmentDrawing {
  anchorSchema() {
    return {
      min: 3,
      max: 3,
      slots: [
        { role: "pivot", free: "both" },
        { role: "upper", free: "both" },
        { role: "lower", free: "both" }
      ]
    };
  }
  geometry(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const px = (p) => {
      const y = proj.yOf(p.price, this.paneId);
      return y == null ? null : [proj.xOf(p.time), y];
    };
    const P0 = px(a);
    const P1 = px(b);
    if (!P0 || !P1) return null;
    const c = this.anchors[2];
    if (!c) return { segments: [[P0[0], P0[1], P1[0], P1[1]]], fill: null };
    const S = px(this.medianStart(a, b, c));
    const P2 = px(c);
    if (!S || !P2) return null;
    const mx = (P1[0] + P2[0]) / 2;
    const my = (P1[1] + P2[1]) / 2;
    const dx = mx - S[0];
    const dy = my - S[1];
    const w = proj.width;
    const h = proj.height;
    return {
      segments: [
        extendRay(S[0], S[1], mx, my, "right", w, h),
        // median
        extendRay(P1[0], P1[1], P1[0] + dx, P1[1] + dy, "right", w, h),
        // upper tine
        extendRay(P2[0], P2[1], P2[0] + dx, P2[1] + dy, "right", w, h),
        // lower tine
        [P1[0], P1[1], P2[0], P2[1]],
        // base line
        // The median leaves from the shifted origin, not the pivot — without this construction
        // line the pivot handle would float unattached to the shape it defines.
        [P0[0], P0[1], P1[0], P1[1]]
        // pivot → first tine anchor
      ],
      fill: null
    };
  }
  priceRange() {
    if (this.anchors.length === 0) return null;
    const ps = this.anchors.map((p) => p.price);
    return { min: Math.min(...ps), max: Math.max(...ps) };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/SchiffPitchfork.ts
var SchiffPitchfork = class extends PitchforkVariant {
  constructor() {
    super(...arguments);
    this.type = "schiffpitchfork";
  }
  medianStart(p0, p1) {
    return { time: p0.time, price: (p0.price + p1.price) / 2 };
  }
};

// src/core/drawings/types/ModifiedSchiffPitchfork.ts
var ModifiedSchiffPitchfork = class extends PitchforkVariant {
  constructor() {
    super(...arguments);
    this.type = "modifiedschiffpitchfork";
  }
  medianStart(p0, p1) {
    return { time: (p0.time + p1.time) / 2, price: (p0.price + p1.price) / 2 };
  }
};

// src/core/drawings/types/InsidePitchfork.ts
var InsidePitchfork = class extends SegmentDrawing {
  constructor() {
    super(...arguments);
    this.type = "insidepitchfork";
  }
  anchorSchema() {
    return {
      min: 3,
      max: 3,
      slots: [
        { role: "pivot", free: "both" },
        { role: "upper", free: "both" },
        { role: "lower", free: "both" }
      ]
    };
  }
  geometry(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const px = (p) => {
      const y = proj.yOf(p.price, this.paneId);
      return y == null ? null : [proj.xOf(p.time), y];
    };
    const P0 = px(a);
    const P1 = px(b);
    if (!P0 || !P1) return null;
    const c = this.anchors[2];
    if (!c) return { segments: [[P0[0], P0[1], P1[0], P1[1]]], fill: null };
    const B = px({ time: (a.time + b.time) / 2, price: (a.price + b.price) / 2 });
    const P2 = px(c);
    if (!B || !P2) return null;
    const mx = (P1[0] + P2[0]) / 2;
    const my = (P1[1] + P2[1]) / 2;
    const dx = P2[0] - B[0];
    const dy = P2[1] - B[1];
    const w = proj.width;
    const h = proj.height;
    return {
      segments: [
        extendRay(mx, my, mx + dx, my + dy, "right", w, h),
        // median through M
        extendRay(P1[0], P1[1], P1[0] + dx, P1[1] + dy, "right", w, h),
        // upper tine
        extendRay(P2[0], P2[1], P2[0] + dx, P2[1] + dy, "right", w, h),
        // lower tine
        [P1[0], P1[1], P2[0], P2[1]],
        // base line
        [B[0], B[1], P2[0], P2[1]],
        // construction: modified base → p3
        [P0[0], P0[1], P1[0], P1[1]]
        // construction: the back trend line p1 → p2
      ],
      fill: null
    };
  }
  priceRange() {
    if (this.anchors.length === 0) return null;
    const ps = this.anchors.map((p) => p.price);
    return { min: Math.min(...ps), max: Math.max(...ps) };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/Arrow.ts
var Arrow = class extends Drawing {
  constructor() {
    super(...arguments);
    this.type = "arrow";
  }
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "p1", free: "both" }, { role: "p2", free: "both" }] };
  }
  pixels(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const y1 = proj.yOf(a.price, this.paneId);
    const y2 = proj.yOf(b.price, this.paneId);
    if (y1 == null || y2 == null) return null;
    return [proj.xOf(a.time), y1, proj.xOf(b.time), y2];
  }
  hitTest(px, py, proj, tol) {
    const p = this.pixels(proj);
    return p != null && distToSegment(px, py, p[0], p[1], p[2], p[3]) <= tol;
  }
  handlePoints(proj) {
    const p = this.pixels(proj);
    return p ? [[p[0], p[1]], [p[2], p[3]]] : [];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const p = this.pixels(proj);
    if (!p) return null;
    return { x: Math.min(p[0], p[2]), y: Math.min(p[1], p[3]), w: Math.abs(p[2] - p[0]), h: Math.abs(p[3] - p[1]) };
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
  schema() {
    return {
      fields: [
        ...LINE_FIELDS,
        { path: "style.arrowRight", label: msg("drawing.arrow.arrowRight", "Head (end)"), kind: "boolean", group: "line" },
        { path: "style.arrowLeft", label: msg("drawing.arrow.arrowLeft", "Head (start)"), kind: "boolean", group: "line" },
        ...TEXT_FIELDS
      ]
    };
  }
};

// src/core/drawings/types/Ellipse.ts
var PERIM_SAMPLES = 48;
var Ellipse = class extends Drawing {
  constructor() {
    super(...arguments);
    this.type = "ellipse";
  }
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "c1", free: "both" }, { role: "c2", free: "both" }] };
  }
  oval(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const ya = proj.yOf(a.price, this.paneId);
    const yb = proj.yOf(b.price, this.paneId);
    if (ya == null || yb == null) return null;
    const xa = proj.xOf(a.time);
    const xb = proj.xOf(b.time);
    return { cx: (xa + xb) / 2, cy: (ya + yb) / 2, rx: Math.abs(xb - xa) / 2, ry: Math.abs(yb - ya) / 2 };
  }
  perimeter(o) {
    const pts = [];
    for (let i = 0; i <= PERIM_SAMPLES; i += 1) {
      const t2 = i / PERIM_SAMPLES * Math.PI * 2;
      pts.push([o.cx + o.rx * Math.cos(t2), o.cy + o.ry * Math.sin(t2)]);
    }
    return pts;
  }
  hitTest(px, py, proj, tol) {
    const o = this.oval(proj);
    if (!o || o.rx < 1 || o.ry < 1) return false;
    const f = ((px - o.cx) / o.rx) ** 2 + ((py - o.cy) / o.ry) ** 2;
    if (this.style.fillColor && f <= 1) return true;
    return distToPolyline(px, py, this.perimeter(o)) <= tol;
  }
  handlePoints(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return [];
    const ya = proj.yOf(a.price, this.paneId);
    const yb = proj.yOf(b.price, this.paneId);
    if (ya == null || yb == null) return [];
    return [[proj.xOf(a.time), ya], [proj.xOf(b.time), yb]];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const o = this.oval(proj);
    if (!o) return null;
    return { x: o.cx - o.rx, y: o.cy - o.ry, w: o.rx * 2, h: o.ry * 2 };
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...FILL_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/Triangle.ts
var Triangle = class extends SegmentDrawing {
  constructor() {
    super(...arguments);
    this.type = "triangle";
  }
  anchorSchema() {
    return {
      min: 3,
      max: 3,
      slots: [
        { role: "v1", free: "both" },
        { role: "v2", free: "both" },
        { role: "v3", free: "both" }
      ]
    };
  }
  geometry(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const px = (p) => {
      const y = proj.yOf(p.price, this.paneId);
      return y == null ? null : [proj.xOf(p.time), y];
    };
    const A = px(a);
    const B = px(b);
    if (!A || !B) return null;
    const c = this.anchors[2];
    if (!c) return { segments: [[A[0], A[1], B[0], B[1]]], fill: null };
    const C = px(c);
    if (!C) return null;
    return {
      segments: [
        [A[0], A[1], B[0], B[1]],
        [B[0], B[1], C[0], C[1]],
        [C[0], C[1], A[0], A[1]]
      ],
      fill: [A, B, C]
    };
  }
  priceRange() {
    if (this.anchors.length === 0) return null;
    const ps = this.anchors.map((p) => p.price);
    return { min: Math.min(...ps), max: Math.max(...ps) };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...FILL_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/PathDrawing.ts
var MAX_PATH_POINTS = 512;
var PathDrawing = class extends SegmentDrawing {
  anchorSchema() {
    return { min: 2, max: MAX_PATH_POINTS, slots: [] };
  }
  geometry(proj) {
    const pts = [];
    for (const a of this.anchors) {
      const y = proj.yOf(a.price, this.paneId);
      if (y == null) return null;
      pts.push([proj.xOf(a.time), y]);
    }
    if (pts.length < 2) return null;
    const segments = [];
    for (let i = 1; i < pts.length; i += 1) segments.push([pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]]);
    return { segments, fill: null };
  }
  priceRange() {
    if (this.anchors.length === 0) return null;
    const ps = this.anchors.map((a) => a.price);
    return { min: Math.min(...ps), max: Math.max(...ps) };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/Polyline.ts
var Polyline = class extends PathDrawing {
  constructor() {
    super(...arguments);
    this.type = "polyline";
  }
};

// src/core/drawings/types/Freehand.ts
var BrushStroke = class extends PathDrawing {
  placementMode() {
    return "freehand";
  }
  handlePoints(_proj) {
    return [];
  }
  bounds(proj) {
    const xs = [];
    const ys = [];
    for (const a of this.anchors) {
      const y2 = proj.yOf(a.price, this.paneId);
      if (y2 == null) continue;
      xs.push(proj.xOf(a.time));
      ys.push(y2);
    }
    if (xs.length === 0) return null;
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
};
var Freehand = class extends BrushStroke {
  constructor() {
    super(...arguments);
    this.type = "freehand";
  }
};

// src/core/drawings/types/Highlighter.ts
var HIGHLIGHTER_FIELDS = [
  { path: "style.lineColor", label: msg("drawing.highlighter.lineColor", "Color"), kind: "color", group: "line" },
  { path: "style.lineWidth", label: msg("drawing.highlighter.lineWidth", "Width"), kind: "number", min: 4, max: 60, step: 1, group: "line" }
];
var Highlighter = class extends BrushStroke {
  constructor() {
    super(...arguments);
    this.type = "highlighter";
  }
  schema() {
    return { fields: HIGHLIGHTER_FIELDS };
  }
};

// src/core/drawings/types/Circle.ts
var Circle = class extends Drawing {
  constructor() {
    super(...arguments);
    this.type = "circle";
  }
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "center", free: "both" }, { role: "edge", free: "both" }] };
  }
  geom(proj) {
    const c = this.anchors[0];
    const e = this.anchors[1];
    if (!c || !e) return null;
    const cy = proj.yOf(c.price, this.paneId);
    const ey = proj.yOf(e.price, this.paneId);
    if (cy == null || ey == null) return null;
    const cx = proj.xOf(c.time);
    const ex = proj.xOf(e.time);
    return { cx, cy, r: Math.hypot(ex - cx, ey - cy) };
  }
  hitTest(px, py, proj, tol) {
    const g = this.geom(proj);
    if (!g || g.r < 1) return false;
    const d = Math.hypot(px - g.cx, py - g.cy);
    if (this.style.fillColor && d <= g.r) return true;
    return Math.abs(d - g.r) <= tol;
  }
  handlePoints(proj) {
    const c = this.anchors[0];
    const e = this.anchors[1];
    if (!c || !e) return [];
    const cy = proj.yOf(c.price, this.paneId);
    const ey = proj.yOf(e.price, this.paneId);
    if (cy == null || ey == null) return [];
    return [[proj.xOf(c.time), cy], [proj.xOf(e.time), ey]];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const g = this.geom(proj);
    if (!g) return null;
    return { x: g.cx - g.r, y: g.cy - g.r, w: g.r * 2, h: g.r * 2 };
  }
  priceRange() {
    const c = this.anchors[0];
    const e = this.anchors[1];
    if (!c || !e) return null;
    return { min: Math.min(c.price, e.price), max: Math.max(c.price, e.price) };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...FILL_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/RotatedRect.ts
var RotatedRect = class extends SegmentDrawing {
  constructor() {
    super(...arguments);
    this.type = "rotatedrect";
  }
  anchorSchema() {
    return { min: 3, max: 3, slots: [{ role: "p1", free: "both" }, { role: "p2", free: "both" }, { role: "w", free: "both" }] };
  }
  px(proj, i) {
    const a = this.anchors[i];
    if (!a) return null;
    const y = proj.yOf(a.price, this.paneId);
    return y == null ? null : [proj.xOf(a.time), y];
  }
  geometry(proj) {
    const A = this.px(proj, 0);
    const B = this.px(proj, 1);
    if (!A || !B) return null;
    const W = this.px(proj, 2);
    if (!W || this.anchors.length < 3) {
      return { segments: [[A[0], A[1], B[0], B[1]]], fill: null };
    }
    const vx = B[0] - A[0];
    const vy = B[1] - A[1];
    const len = Math.hypot(vx, vy);
    if (len < 1e-6) return { segments: [[A[0], A[1], B[0], B[1]]], fill: null };
    const nx = -vy / len;
    const ny = vx / len;
    const h = (W[0] - A[0]) * nx + (W[1] - A[1]) * ny;
    const ox = nx * h;
    const oy = ny * h;
    const C0 = A;
    const C1 = B;
    const C2 = [B[0] + ox, B[1] + oy];
    const C3 = [A[0] + ox, A[1] + oy];
    return {
      segments: [
        [C0[0], C0[1], C1[0], C1[1]],
        [C1[0], C1[1], C2[0], C2[1]],
        [C2[0], C2[1], C3[0], C3[1]],
        [C3[0], C3[1], C0[0], C0[1]]
      ],
      fill: [C0, C1, C2, C3]
    };
  }
  priceRange() {
    if (this.anchors.length === 0) return null;
    const ps = this.anchors.map((a) => a.price);
    return { min: Math.min(...ps), max: Math.max(...ps) };
  }
  schema() {
    return { fields: [...BORDER_FIELDS, ...FILL_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/Path.ts
var Path = class extends PathDrawing {
  constructor() {
    super(...arguments);
    this.type = "path";
  }
};

// src/core/drawings/types/Arc.ts
var ARC_SAMPLES = 40;
var Arc = class extends SegmentDrawing {
  constructor() {
    super(...arguments);
    this.type = "arc";
  }
  anchorSchema() {
    return { min: 3, max: 3, slots: [{ role: "p1", free: "both" }, { role: "p2", free: "both" }, { role: "apex", free: "both" }] };
  }
  pinApex() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    const apex = this.anchors[2];
    if (a && b && apex) apex.time = (a.time + b.time) / 2;
  }
  onPlaced() {
    this.pinApex();
  }
  constrainHandleDrag() {
    this.pinApex();
  }
  px(proj, i) {
    const a = this.anchors[i];
    if (!a) return null;
    const y = proj.yOf(a.price, this.paneId);
    return y == null ? null : [proj.xOf(a.time), y];
  }
  geometry(proj) {
    const A = this.px(proj, 0);
    const B = this.px(proj, 1);
    if (!A || !B) return null;
    const apex = this.anchors[2];
    if (!apex || this.anchors.length < 3) {
      return { segments: [[A[0], A[1], B[0], B[1]]], fill: null };
    }
    const ay = proj.yOf(apex.price, this.paneId);
    if (ay == null) return null;
    const Mx = (A[0] + B[0]) / 2;
    const My = (A[1] + B[1]) / 2;
    const hx = (B[0] - A[0]) / 2;
    const hy = (B[1] - A[1]) / 2;
    const len = Math.hypot(hx, hy);
    if (len < 1e-6) return { segments: [[A[0], A[1], B[0], B[1]]], fill: null };
    let nx = -hy / len;
    let ny = hx / len;
    const off = (ay - My) * ny;
    if (off < 0) {
      nx = -nx;
      ny = -ny;
    }
    const h = Math.abs(off);
    const pts = [];
    for (let i = 0; i <= ARC_SAMPLES; i += 1) {
      const t2 = i / ARC_SAMPLES * Math.PI;
      const c = Math.cos(t2);
      const s = Math.sin(t2);
      pts.push([Mx + c * hx + s * h * nx, My + c * hy + s * h * ny]);
    }
    const segments = [];
    for (let i = 1; i < pts.length; i += 1) segments.push([pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]]);
    segments.push([pts[pts.length - 1][0], pts[pts.length - 1][1], pts[0][0], pts[0][1]]);
    return { segments, fill: pts };
  }
  priceRange() {
    if (this.anchors.length === 0) return null;
    const ps = this.anchors.map((a) => a.price);
    return { min: Math.min(...ps), max: Math.max(...ps) };
  }
  schema() {
    return { fields: [...BORDER_FIELDS, ...FILL_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/Curve.ts
var CURVE_SAMPLES = 40;
var Curve = class extends SegmentDrawing {
  constructor() {
    super(...arguments);
    this.type = "curve";
  }
  anchorSchema() {
    return { min: 3, max: 3, slots: [{ role: "p1", free: "both" }, { role: "p2", free: "both" }, { role: "control", free: "both" }] };
  }
  px(proj, i) {
    const a = this.anchors[i];
    if (!a) return null;
    const y = proj.yOf(a.price, this.paneId);
    return y == null ? null : [proj.xOf(a.time), y];
  }
  geometry(proj) {
    const P0 = this.px(proj, 0);
    const P2 = this.px(proj, 1);
    if (!P0 || !P2) return null;
    const C = this.px(proj, 2);
    if (!C || this.anchors.length < 3) {
      return { segments: [[P0[0], P0[1], P2[0], P2[1]]], fill: null };
    }
    const pts = [];
    for (let i = 0; i <= CURVE_SAMPLES; i += 1) {
      const t2 = i / CURVE_SAMPLES;
      const u = 1 - t2;
      pts.push([u * u * P0[0] + 2 * u * t2 * C[0] + t2 * t2 * P2[0], u * u * P0[1] + 2 * u * t2 * C[1] + t2 * t2 * P2[1]]);
    }
    const segments = [];
    for (let i = 1; i < pts.length; i += 1) segments.push([pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]]);
    return { segments, fill: pts };
  }
  priceRange() {
    if (this.anchors.length === 0) return null;
    const ps = this.anchors.map((a) => a.price);
    return { min: Math.min(...ps), max: Math.max(...ps) };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...FILL_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/ArrowMark.ts
var GLYPH = { head: 11, headW: 9, stemW: 3.5, len: 22 };
var ArrowMark = class extends Drawing {
  anchorSchema() {
    return { min: 1, max: 1, slots: [{ role: "p", free: "both" }] };
  }
  /** The filled glyph polygon in pixel space, tip at the anchor. */
  glyphPoints(proj) {
    const a = this.anchors[0];
    if (!a) return null;
    const y = proj.yOf(a.price, this.paneId);
    if (y == null) return null;
    const x = proj.xOf(a.time);
    const { head, headW, stemW, len } = GLYPH;
    const base = [
      [0, 0],
      [-headW, head],
      [-stemW, head],
      [-stemW, len],
      [stemW, len],
      [stemW, head],
      [headW, head]
    ];
    const dir = this.dir();
    const rot = ([bx, by]) => {
      switch (dir) {
        case "up":
          return [bx, by];
        case "down":
          return [bx, -by];
        case "left":
          return [by, bx];
        default:
          return [-by, bx];
      }
    };
    return base.map((p) => {
      const [rx, ry] = rot(p);
      return [x + rx, y + ry];
    });
  }
  hitTest(px, py, proj, _tol) {
    const g = this.glyphPoints(proj);
    return g != null && pointInPolygon(px, py, g);
  }
  handlePoints(proj) {
    const a = this.anchors[0];
    if (!a) return [];
    const y = proj.yOf(a.price, this.paneId);
    return y == null ? [] : [[proj.xOf(a.time), y]];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const g = this.glyphPoints(proj);
    if (!g) return null;
    const xs = g.map((p) => p[0]);
    const ys = g.map((p) => p[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
  priceRange() {
    const a = this.anchors[0];
    return a ? { min: a.price, max: a.price } : null;
  }
  schema() {
    return { fields: [{ path: "style.lineColor", label: msg("drawing.arrowmarkup.lineColor", "Color"), kind: "color", group: "line" }, ...TEXT_FIELDS] };
  }
};
var ArrowMarkUp = class extends ArrowMark {
  constructor() {
    super(...arguments);
    this.type = "arrowmarkup";
  }
  dir() {
    return "up";
  }
};
var ArrowMarkDown = class extends ArrowMark {
  constructor() {
    super(...arguments);
    this.type = "arrowmarkdown";
  }
  dir() {
    return "down";
  }
};

// src/core/drawings/types/GlyphStamp.ts
var GLYPH_OPTIONS = ["★", "☆", "●", "◆", "▲", "▼", "➤", "⚑", "✚", "✕", "❤", "♦"];
var STAMP_SIZE_OPTIONS = ["small", "normal", "large", "huge"];
var STAMP_PX = { small: 16, normal: 22, large: 32, huge: 44 };
var GlyphStamp = class extends Drawing {
  constructor(init) {
    super(init);
    if (!this.glyph) this.glyph = this.defaultGlyph();
    if (!this.size) this.size = "normal";
  }
  /** The on-screen glyph size in px for the current named size. */
  sizePx() {
    return STAMP_PX[this.size] ?? STAMP_PX.normal;
  }
  anchorSchema() {
    return { min: 1, max: 1, slots: [{ role: "p", free: "both" }] };
  }
  /** The anchor pixel (the glyph box is sizePx() square, centered here). */
  center(proj) {
    const a = this.anchors[0];
    if (!a) return null;
    const y = proj.yOf(a.price, this.paneId);
    return y == null ? null : [proj.xOf(a.time), y];
  }
  hitTest(px, py, proj, tol) {
    const c = this.center(proj);
    if (!c) return false;
    const r = this.sizePx() / 2 + tol;
    return Math.abs(px - c[0]) <= r && Math.abs(py - c[1]) <= r;
  }
  handlePoints(proj) {
    const c = this.center(proj);
    return c ? [c] : [];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const c = this.center(proj);
    if (!c) return null;
    const s = this.sizePx();
    return { x: c[0] - s / 2, y: c[1] - s / 2, w: s, h: s };
  }
  priceRange() {
    const a = this.anchors[0];
    return a ? { min: a.price, max: a.price } : null;
  }
  schema() {
    return {
      fields: [
        { path: "glyph", label: msg("drawing.flagmark.glyph", "Icon"), kind: "select", options: GLYPH_OPTIONS.map((g) => ({ value: g, label: g })), group: "line" },
        { path: "size", label: msg("drawing.flagmark.size", "Size"), kind: "select", options: STAMP_SIZE_OPTIONS.map((s) => ({ value: s, label: s })), group: "line" },
        { path: "style.lineColor", label: msg("drawing.flagmark.lineColor", "Color"), kind: "color", group: "line" },
        ...TEXT_FIELDS
      ]
    };
  }
  writeProps() {
    return { glyph: this.glyph, size: this.size };
  }
  readProps(props) {
    if (typeof props.glyph === "string") this.glyph = props.glyph;
    if (typeof props.size === "string") this.size = props.size;
  }
};
var FlagMark = class extends GlyphStamp {
  constructor() {
    super(...arguments);
    this.type = "flagmark";
  }
  defaultGlyph() {
    return "⚑";
  }
};
var IconStamp = class extends GlyphStamp {
  constructor() {
    super(...arguments);
    this.type = "iconstamp";
  }
  defaultGlyph() {
    return "★";
  }
};

// src/core/drawings/types/FibRatios.ts
var isFibSize = (v) => v === "small" || v === "normal" || v === "large" || v === "huge";
function sanitizeLevel(v) {
  if (!v || typeof v !== "object") return null;
  const o = v;
  if (typeof o.ratio !== "number" || typeof o.color !== "string") return null;
  return {
    ratio: o.ratio,
    color: o.color,
    enabled: o.enabled !== false,
    ...typeof o.label === "string" && o.label ? { label: o.label } : {}
  };
}
var FibRatios = class extends Drawing {
  constructor(init) {
    super(init);
    if (!this.levels) this.levels = this.defaultLevels().map((l) => ({ ...l }));
    if (!this.numbersSize) this.numbersSize = "small";
    if (!this.labelsSize) this.labelsSize = "normal";
  }
  /** Optional fill bands between entries (retracement/extension override); default none. */
  fillBands(_proj) {
    return [];
  }
  editableLevels() {
    return this.levels;
  }
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "p1", free: "both" }, { role: "p2", free: "both" }] };
  }
  hitTest(px, py, proj, tol) {
    const lines = this.entryLines(proj);
    return lines != null && lines.some((l) => distToSegment(px, py, l.x1, l.y1, l.x2, l.y2) <= tol);
  }
  handlePoints(proj) {
    const pts = [];
    for (const a of this.anchors) {
      const y = proj.yOf(a.price, this.paneId);
      if (y == null) return [];
      pts.push([proj.xOf(a.time), y]);
    }
    return pts;
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const pts = this.handlePoints(proj);
    if (pts.length === 0) return null;
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
  schema() {
    return { fields: LINE_FIELDS.filter((f) => f.path !== "style.lineColor") };
  }
  writeProps() {
    return { levels: this.levels.map((l) => ({ ...l })), numbersSize: this.numbersSize, labelsSize: this.labelsSize };
  }
  /**
   * Labels this tool used to seed on its default levels and no longer does. A saved level
   * that still carries one is read without it, so its number follows its ratio. Only these
   * exact labels are dropped: any other label, a number included, is the user's own.
   */
  retiredLevelLabels() {
    return null;
  }
  readProps(props) {
    if (Array.isArray(props.levels)) {
      const parsed2 = props.levels.map(sanitizeLevel).filter((l) => l != null);
      const retired = this.retiredLevelLabels();
      if (retired) {
        for (const level of parsed2) if (level.label !== void 0 && retired.has(level.label)) delete level.label;
      }
      if (parsed2.length) this.levels = parsed2;
    }
    if (isFibSize(props.numbersSize)) this.numbersSize = props.numbersSize;
    if (isFibSize(props.labelsSize)) this.labelsSize = props.labelsSize;
  }
};

// src/core/drawings/types/FibLevels.ts
var FibLevels = class extends FibRatios {
  // `declare`d: the base constructor reads saved props before these could be initialized.
  constructor(init) {
    super(init);
    if (this.showRatios === void 0) this.showRatios = true;
    if (this.showPrices === void 0) this.showPrices = true;
    if (this.labelSide === void 0) this.labelSide = "left";
    if (this.background === void 0) this.background = true;
  }
  /** Price of a level for the two anchor prices; subclasses override to change which anchor ratio 0 sits on. */
  levelPrice(ratio, p1, p2) {
    return p1 + ratio * (p2 - p1);
  }
  /** Per-level pixel line + price for the ENABLED levels, spanning the anchors' time range. */
  levelLines(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const xa = proj.xOf(a.time);
    const xb = proj.xOf(b.time);
    const x1 = this.style.extendLeft ? 0 : Math.min(xa, xb);
    const x2 = this.style.extendRight ? proj.width : Math.max(xa, xb);
    const out = [];
    for (const lv of this.levels) {
      if (!lv.enabled) continue;
      const price = this.levelPrice(lv.ratio, a.price, b.price);
      const y = proj.yOf(price, this.paneId);
      if (y == null) continue;
      out.push({ ratio: lv.ratio, color: lv.color, label: lv.label, price, x1, x2, y });
    }
    return out;
  }
  entryLines(proj) {
    const lines = this.levelLines(proj);
    if (!lines) return null;
    const right = this.labelSide === "right";
    const decimals = proj.priceDecimals?.(this.paneId) ?? 2;
    return lines.map((l) => ({
      color: l.color,
      label: l.label,
      x1: l.x1,
      y1: l.y,
      x2: l.x2,
      y2: l.y,
      numberText: this.levelText(l.ratio, l.price, decimals),
      numberX: right ? l.x2 - 4 : l.x1 + 4,
      numberY: l.y - 7,
      numberAlign: right ? "right" : "left",
      labelX: (l.x1 + l.x2) / 2,
      labelY: l.y - 7
    }));
  }
  /** The text beside a level: its ratio, its price, both, or nothing. */
  levelText(ratio, price, decimals) {
    const p = price.toFixed(decimals);
    if (this.showRatios && this.showPrices) return `${ratio} (${p})`;
    if (this.showRatios) return String(ratio);
    return this.showPrices ? p : "";
  }
  fillBands(proj) {
    if (!this.background) return [];
    const lines = this.levelLines(proj)?.sort((p, q) => p.ratio - q.ratio);
    if (!lines) return [];
    const bands = [];
    for (let i = 1; i < lines.length; i += 1) {
      const a = lines[i - 1];
      const b = lines[i];
      bands.push({ color: b.color, x: a.x1, y: Math.min(a.y, b.y), w: a.x2 - a.x1, h: Math.abs(b.y - a.y) });
    }
    return bands;
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const prices = this.levels.filter((l) => l.enabled).map((l) => this.levelPrice(l.ratio, a.price, b.price));
    if (prices.length === 0) return null;
    return { min: Math.min(...prices), max: Math.max(...prices) };
  }
  schema() {
    const base = super.schema();
    return {
      fields: [
        ...base.fields,
        { path: "style.extendLeft", label: msg("drawing.field.extendLeft", "Extend left"), kind: "boolean", group: "line" },
        { path: "style.extendRight", label: msg("drawing.field.extendRight", "Extend right"), kind: "boolean", group: "line" }
      ]
    };
  }
  writeProps() {
    return { ...super.writeProps(), showRatios: this.showRatios, showPrices: this.showPrices, labelSide: this.labelSide, background: this.background };
  }
  readProps(props) {
    super.readProps(props);
    if (typeof props.showRatios === "boolean") this.showRatios = props.showRatios;
    if (typeof props.showPrices === "boolean") this.showPrices = props.showPrices;
    if (props.labelSide === "left" || props.labelSide === "right") this.labelSide = props.labelSide;
    if (typeof props.background === "boolean") this.background = props.background;
  }
};

// src/core/drawings/levelPalette.ts
var LEVEL_ANCHOR = palette.NEUTRAL;
var LEVEL_RED = palette.BEARISH;
var LEVEL_ORANGE = palette.WARNING;
var LEVEL_GREEN = "#4caf50";
var LEVEL_TEAL = palette.BULLISH;
var LEVEL_BLUE = palette.INFO;
var LEVEL_PURPLE = "#9c27b0";
var LEVEL_PINK = "#e91e63";
var LEVEL_AQUA = "#26a69a";
var LEVEL_VIOLET = "#ab47bc";
var LEVEL_CORAL = "#ef5350";
var LEVEL_AMBER = "#ffb74d";
var LEVEL_CYAN = "#38c0fd";
var LEVEL_UNITY = "#b2b5be";
var LEVEL_CYCLE = [
  LEVEL_CYAN,
  LEVEL_BLUE,
  LEVEL_TEAL,
  LEVEL_GREEN,
  LEVEL_ORANGE,
  LEVEL_RED,
  LEVEL_PINK,
  LEVEL_PURPLE,
  LEVEL_ANCHOR,
  LEVEL_AQUA,
  LEVEL_VIOLET,
  LEVEL_CORAL
];
function cycleColor(index) {
  return LEVEL_CYCLE[(index % LEVEL_CYCLE.length + LEVEL_CYCLE.length) % LEVEL_CYCLE.length];
}
var RATIO_COLORS = [
  [0, LEVEL_ANCHOR],
  [0.125, LEVEL_RED],
  [0.236, LEVEL_RED],
  [0.25, LEVEL_RED],
  [0.382, LEVEL_ORANGE],
  [0.5, LEVEL_GREEN],
  [0.618, LEVEL_TEAL],
  [0.75, LEVEL_BLUE],
  [0.786, LEVEL_BLUE],
  [1, LEVEL_ANCHOR],
  [0.705, LEVEL_AMBER],
  [0.886, LEVEL_PURPLE],
  [1.272, LEVEL_BLUE],
  [1.382, LEVEL_ORANGE],
  [1.414, LEVEL_AQUA],
  [1.618, LEVEL_RED],
  [2, LEVEL_ANCHOR],
  [2.272, LEVEL_VIOLET],
  [2.382, LEVEL_ORANGE],
  [2.414, LEVEL_PINK],
  [2.618, LEVEL_ORANGE],
  [3, LEVEL_ANCHOR],
  [3.272, LEVEL_CORAL],
  [3.618, LEVEL_PURPLE],
  [4.236, LEVEL_GREEN],
  [4.618, LEVEL_PINK],
  // Beyond the swing's end (targets): blues, deepening with distance.
  [-0.27, LEVEL_CYAN],
  [-0.272, LEVEL_CYAN],
  [-0.62, LEVEL_BLUE],
  [-0.618, LEVEL_BLUE],
  [-1, LEVEL_AQUA],
  [-1.5, LEVEL_VIOLET],
  [-2, LEVEL_PURPLE],
  [-2.5, LEVEL_PINK],
  [6.854, LEVEL_TEAL],
  [11.09, LEVEL_BLUE]
];
function levelColor(ratio, index = 0) {
  return RATIO_COLORS.find(([r]) => r === ratio)?.[1] ?? cycleColor(index);
}
function fibLevels(specs) {
  return specs.map((spec, i) => {
    const s = typeof spec === "number" ? { ratio: spec } : spec;
    return {
      ratio: s.ratio,
      color: s.color ?? levelColor(s.ratio, i),
      enabled: s.enabled !== false,
      ...s.label ? { label: s.label } : {}
    };
  });
}
function cycleLevels(count, enabledCount = count) {
  return Array.from({ length: count }, (_, i) => ({
    ratio: i + 1,
    color: cycleColor(i),
    enabled: i < enabledCount,
    label: String(i + 1)
  }));
}

// src/core/drawings/fibPresets.ts
var LADDER = [0, 0.236, 0.382, 0.5, 0.618, 0.705, 0.786, 0.886, 1, 1.272, 1.414, 1.618, 2, 2.272, 2.414, 2.618, 3, 3.272, 3.618, 4.236, 4.618, -0.272, -0.618, -1];
var OTE_LADDER = [0, 0.236, 0.382, 0.5, 0.62, 0.705, 0.79, 0.886, 1, 1.272, 1.414, 1.618, 2, 2.618, 3, 3.618, 4.236, 4.618, -0.27, -0.62, -1, -1.5, -2, -2.5];
function ladder(ratios, on, colors = {}) {
  return fibLevels(ratios.map((ratio) => ({ ratio, enabled: on.includes(ratio), color: colors[String(ratio)] })));
}
var FIB_PRESETS = [
  {
    key: "classic",
    label: msg("drawing.fibPreset.classic", "Classic"),
    reverse: false,
    levels: ladder(LADDER, [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1])
  },
  {
    key: "extension",
    label: msg("drawing.fibPreset.extension", "Extension"),
    reverse: true,
    levels: ladder(LADDER, [0, 1, 1.272, 1.414, 1.618, 2, 2.618, 3.618, 4.236])
  },
  {
    key: "ote",
    label: msg("drawing.fibPreset.ote", "OTE"),
    reverse: false,
    // The entry zone reads as one band.
    levels: ladder(OTE_LADDER, [0, 0.5, 0.62, 0.705, 0.79, 1, -0.27, -0.62], { "0.62": LEVEL_AMBER, "0.79": LEVEL_AMBER })
  }
];

// src/core/drawings/types/FibRetracement.ts
var LEVELS = FIB_PRESETS[0].levels;
var FibRetracement = class extends FibLevels {
  constructor(init) {
    super(init);
    this.type = "fibretracement";
    if (this.reverse === void 0) this.reverse = false;
  }
  defaultLevels() {
    return LEVELS;
  }
  levelPrice(ratio, p1, p2) {
    return this.reverse ? p1 + ratio * (p2 - p1) : p2 + ratio * (p1 - p2);
  }
  writeProps() {
    return { ...super.writeProps(), reverse: this.reverse };
  }
  readProps(props) {
    super.readProps(props);
    this.reverse = typeof props.reverse === "boolean" ? props.reverse : true;
  }
};

// src/core/drawings/types/FibExtension.ts
var LEVELS2 = ladder(
  [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.414, 1.618, 2, 2.272, 2.414, 2.618, 3, 3.272, 3.618, 4.236, 4.618],
  [0, 0.382, 0.618, 1, 1.272, 1.618, 2.618],
  { "2.618": LEVEL_PURPLE }
);
var FibExtension = class extends FibLevels {
  constructor() {
    super(...arguments);
    this.type = "fibextension";
  }
  defaultLevels() {
    return LEVELS2;
  }
};

// src/core/drawings/types/FibExtensionTrend.ts
var LEVELS3 = fibLevels([0, 0.382, 0.5, 0.618, 1, 1.618, { ratio: 2.618, color: LEVEL_PURPLE }]);
var FibExtensionTrend = class extends FibRatios {
  constructor() {
    super(...arguments);
    this.type = "fibextensiontrend";
  }
  anchorSchema() {
    return {
      min: 3,
      max: 3,
      slots: [
        { role: "a", free: "both" },
        { role: "b", free: "both" },
        { role: "c", free: "both" }
      ]
    };
  }
  defaultLevels() {
    return LEVELS3;
  }
  entryLines(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    const c = this.anchors[2];
    if (!a || !b || !c) return null;
    const move = b.price - a.price;
    const xs = [proj.xOf(a.time), proj.xOf(b.time), proj.xOf(c.time)];
    const x1 = Math.min(...xs);
    const x2 = Math.max(...xs);
    const decimals = proj.priceDecimals?.(this.paneId) ?? 2;
    const out = [];
    for (const lv of this.levels) {
      if (!lv.enabled) continue;
      const price = c.price + lv.ratio * move;
      const y = proj.yOf(price, this.paneId);
      if (y == null) continue;
      out.push({
        color: lv.color,
        label: lv.label,
        x1,
        y1: y,
        x2,
        y2: y,
        numberText: `${lv.ratio} (${price.toFixed(decimals)})`,
        numberX: x1 + 4,
        numberY: y - 7,
        numberAlign: "left",
        labelX: (x1 + x2) / 2,
        labelY: y - 7
      });
    }
    return out;
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    const c = this.anchors[2];
    if (!a || !b || !c) return null;
    const move = b.price - a.price;
    const prices = this.levels.filter((l) => l.enabled).map((l) => c.price + l.ratio * move);
    prices.push(a.price, b.price, c.price);
    return { min: Math.min(...prices), max: Math.max(...prices) };
  }
};

// src/core/drawings/types/FibFan.ts
var FAN_LEVELS = fibLevels([0.236, 0.382, 0.5, 0.618, 0.786, 1]);
var FibFan = class extends FibRatios {
  constructor() {
    super(...arguments);
    this.type = "fibfan";
  }
  defaultLevels() {
    return FAN_LEVELS;
  }
  fanLines(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const x0 = proj.xOf(a.time);
    const y0 = proj.yOf(a.price, this.paneId);
    if (y0 == null) return null;
    const xb = proj.xOf(b.time);
    const delta = b.price - a.price;
    const out = [];
    for (const lv of this.levels) {
      if (!lv.enabled) continue;
      const ty = proj.yOf(a.price + lv.ratio * delta, this.paneId);
      if (ty == null) continue;
      const [x1, y1, x2, y2] = extendRay(x0, y0, xb, ty, "right", proj.width, proj.height);
      out.push({ ratio: lv.ratio, color: lv.color, label: lv.label, x1, y1, x2, y2, labelX: xb + 5, labelY: ty });
    }
    return out;
  }
  entryLines(proj) {
    const lines = this.fanLines(proj);
    if (!lines) return null;
    return lines.map((l) => ({
      color: l.color,
      label: l.label,
      x1: l.x1,
      y1: l.y1,
      x2: l.x2,
      y2: l.y2,
      numberText: String(l.ratio),
      numberX: l.labelX,
      numberY: l.labelY,
      numberAlign: "left",
      labelX: l.labelX,
      labelY: l.labelY + 13
    }));
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
};

// src/core/drawings/types/FibTimeZones.ts
var TZ_LEVELS = [0, 1, 2, 3, 5, 8, 13, 21, 34].map((n) => ({ ratio: n, color: DEFAULT_DRAWING_COLOR, enabled: true }));
var FibTimeZones = class extends FibRatios {
  constructor() {
    super(...arguments);
    this.type = "fibtimezones";
  }
  defaultLevels() {
    return TZ_LEVELS;
  }
  zoneLines(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const unit = b.time - a.time;
    if (Math.abs(unit) < 1e-9) return null;
    const out = [];
    for (const lv of this.levels) {
      if (!lv.enabled) continue;
      out.push({ n: lv.ratio, color: lv.color, label: lv.label, x: proj.xOf(a.time + lv.ratio * unit) });
    }
    return out;
  }
  entryLines(proj) {
    const lines = this.zoneLines(proj);
    if (!lines) return null;
    const h = proj.height;
    return lines.map((l) => ({
      color: l.color,
      label: l.label,
      x1: l.x,
      y1: 0,
      x2: l.x,
      y2: h,
      numberText: String(l.n),
      numberX: l.x,
      numberY: 9,
      numberAlign: "center",
      labelX: l.x,
      labelY: 24
    }));
  }
  priceRange() {
    return null;
  }
  timeExtent() {
    return null;
  }
};

// src/core/drawings/types/FibChannel.ts
var CHANNEL_LEVELS = fibLevels([0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618]);
var FibChannel = class extends FibRatios {
  constructor() {
    super(...arguments);
    this.type = "fibchannel";
  }
  defaultLevels() {
    return CHANNEL_LEVELS;
  }
  anchorSchema() {
    return { min: 3, max: 3, slots: [{ role: "p1", free: "both" }, { role: "p2", free: "both" }, { role: "offset", free: "both" }] };
  }
  entryLines(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const y0 = proj.yOf(a.price, this.paneId);
    const y1 = proj.yOf(b.price, this.paneId);
    if (y0 == null || y1 == null) return null;
    const x0 = proj.xOf(a.time);
    const x1 = proj.xOf(b.time);
    let dX = 0;
    let dY = 0;
    const c = this.anchors[2];
    if (c) {
      const y2 = proj.yOf(c.price, this.paneId);
      if (y2 == null) return null;
      dX = proj.xOf(c.time) - x0;
      dY = y2 - y0;
    }
    const out = [];
    for (const lv of this.levels) {
      if (!lv.enabled) continue;
      const ox = lv.ratio * dX;
      const oy = lv.ratio * dY;
      const lx2 = x1 + ox;
      const ly2 = y1 + oy;
      out.push({
        color: lv.color,
        label: lv.label,
        x1: x0 + ox,
        y1: y0 + oy,
        x2: lx2,
        y2: ly2,
        numberText: String(lv.ratio),
        numberX: lx2 + 5,
        numberY: ly2,
        numberAlign: "left",
        labelX: lx2 + 5,
        labelY: ly2 + 13
      });
    }
    return out;
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    const c = this.anchors[2];
    if (!a || !b) return null;
    const dPrice = c ? c.price - a.price : 0;
    let min = Infinity;
    let max = -Infinity;
    for (const lv of this.levels) {
      if (!lv.enabled) continue;
      for (const base of [a.price, b.price]) {
        const p = base + lv.ratio * dPrice;
        if (p < min) min = p;
        if (p > max) max = p;
      }
    }
    return min <= max ? { min, max } : null;
  }
};

// src/core/drawings/types/FibSpeedFan.ts
var FAN_LEVELS2 = fibLevels([0, 0.236, 0.382, 0.5, 0.618, 0.786, 1]);
var FibSpeedFan = class extends FibRatios {
  constructor() {
    super(...arguments);
    this.type = "fibspeedfan";
  }
  defaultLevels() {
    return FAN_LEVELS2;
  }
  entryLines(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const y1 = proj.yOf(a.price, this.paneId);
    const y2 = proj.yOf(b.price, this.paneId);
    if (y1 == null || y2 == null) return null;
    const x1 = proj.xOf(a.time);
    const x2 = proj.xOf(b.time);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dir = dx >= 0 ? "right" : "left";
    const w = proj.width;
    const h = proj.height;
    const out = [];
    for (const lv of this.levels) {
      if (!lv.enabled) continue;
      const pex = x1 + dx;
      const pey = y1 + dy * lv.ratio;
      const pr = extendRay(x1, y1, pex, pey, dir, w, h);
      out.push({
        color: lv.color,
        label: lv.label,
        x1: pr[0],
        y1: pr[1],
        x2: pr[2],
        y2: pr[3],
        numberText: String(lv.ratio),
        numberX: dir === "right" ? pex + 5 : pex - 5,
        numberY: pey,
        numberAlign: dir === "right" ? "left" : "right",
        labelX: pex,
        labelY: pey
      });
      if (lv.ratio === 1) continue;
      const tex = x1 + dx * lv.ratio;
      const tey = y1 + dy;
      const tr = extendRay(x1, y1, tex, tey, dir, w, h);
      out.push({
        color: lv.color,
        label: lv.label,
        x1: tr[0],
        y1: tr[1],
        x2: tr[2],
        y2: tr[3],
        numberText: String(lv.ratio),
        numberX: tex,
        numberY: tey + (dy >= 0 ? 12 : -12),
        numberAlign: "center",
        labelX: tex,
        labelY: tey + 12
      });
    }
    return out;
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
};

// src/core/drawings/types/TrendFibTime.ts
var TIME_LEVELS = fibLevels([
  0,
  0.382,
  { ratio: 0.5, enabled: false },
  // hidden by default
  0.618,
  1,
  1.382,
  1.618,
  2,
  2.382,
  2.618,
  3
]);
var TrendFibTime = class extends FibRatios {
  constructor() {
    super(...arguments);
    this.type = "trendfibtime";
  }
  defaultLevels() {
    return TIME_LEVELS;
  }
  anchorSchema() {
    return { min: 3, max: 3, slots: [{ role: "p1", free: "both" }, { role: "p2", free: "both" }, { role: "p3", free: "both" }] };
  }
  entryLines(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    const c = this.anchors[2];
    if (!a || !b || !c) return null;
    const unit = b.time - a.time;
    if (Math.abs(unit) < 1e-9) return null;
    const h = proj.height;
    const out = [];
    for (const lv of this.levels) {
      if (!lv.enabled) continue;
      const x = proj.xOf(c.time + lv.ratio * unit);
      out.push({
        color: lv.color,
        label: lv.label,
        x1: x,
        y1: 0,
        x2: x,
        y2: h,
        numberText: String(lv.ratio),
        numberX: x,
        numberY: 9,
        numberAlign: "center",
        labelX: x,
        labelY: 24
      });
    }
    return out;
  }
  priceRange() {
    return null;
  }
  timeExtent() {
    return null;
  }
};

// src/core/drawings/types/RadialFib.ts
function angleInSweep(ang, a0, a1) {
  if (a1 - a0 >= Math.PI * 2 - 1e-3) return true;
  let d = ang - a0;
  const TWO_PI = Math.PI * 2;
  while (d < 0) d += TWO_PI;
  while (d >= TWO_PI) d -= TWO_PI;
  return d <= a1 - a0 + 1e-6;
}
var RadialFib = class extends FibRatios {
  /** Straight lines drawn alongside the rings (baseline / wedge rays); previewed before `radial` resolves. */
  boundingLines(_proj) {
    return [];
  }
  // Ring tools hit-test by radius, not line segments → entryLines is unused (the painter dispatches
  // them to the arc branch). Satisfy the abstract with an empty set.
  entryLines(_proj) {
    return [];
  }
  hitTest(px, py, proj, tol) {
    const g = this.radial(proj);
    if (g) {
      const dist = Math.hypot(px - g.cx, py - g.cy);
      const ang = Math.atan2(py - g.cy, px - g.cx);
      if (angleInSweep(ang, g.a0, g.a1)) {
        for (const lv of this.levels) {
          if (lv.enabled && Math.abs(dist - g.R0 * lv.ratio) <= tol) return true;
        }
      }
    }
    return this.boundingLines(proj).some((b) => distToSegment(px, py, b[0], b[1], b[2], b[3]) <= tol);
  }
  priceRange() {
    if (this.anchors.length === 0) return null;
    const ps = this.anchors.map((a) => a.price);
    return { min: Math.min(...ps), max: Math.max(...ps) };
  }
};

// src/core/drawings/types/FibCircles.ts
var CIRCLE_LEVELS = fibLevels([0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618]);
var FibCircles = class extends RadialFib {
  constructor() {
    super(...arguments);
    this.type = "fibcircles";
  }
  defaultLevels() {
    return CIRCLE_LEVELS;
  }
  radial(proj) {
    const c = this.anchors[0];
    const e = this.anchors[1];
    if (!c || !e) return null;
    const cy = proj.yOf(c.price, this.paneId);
    const ey = proj.yOf(e.price, this.paneId);
    if (cy == null || ey == null) return null;
    const cx = proj.xOf(c.time);
    const ex = proj.xOf(e.time);
    return { cx, cy, R0: Math.hypot(ex - cx, ey - cy), a0: 0, a1: Math.PI * 2 };
  }
};

// src/core/drawings/types/FibArcs.ts
var ARC_LEVELS = fibLevels([0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618]);
var FibArcs = class extends RadialFib {
  constructor() {
    super(...arguments);
    this.type = "fibarcs";
  }
  defaultLevels() {
    return ARC_LEVELS;
  }
  pts(proj) {
    const c = this.anchors[0];
    const e = this.anchors[1];
    if (!c || !e) return null;
    const cy = proj.yOf(c.price, this.paneId);
    const ey = proj.yOf(e.price, this.paneId);
    if (cy == null || ey == null) return null;
    return { cx: proj.xOf(c.time), cy, ex: proj.xOf(e.time), ey };
  }
  radial(proj) {
    const p = this.pts(proj);
    if (!p) return null;
    const R0 = Math.hypot(p.ex - p.cx, p.ey - p.cy);
    const phi = Math.atan2(p.ey - p.cy, p.ex - p.cx);
    return { cx: p.cx, cy: p.cy, R0, a0: phi - Math.PI / 2, a1: phi + Math.PI / 2 };
  }
  boundingLines(proj) {
    const p = this.pts(proj);
    return p ? [[p.cx, p.cy, p.ex, p.ey]] : [];
  }
};

// src/core/drawings/types/FibWedge.ts
var WEDGE_LEVELS = fibLevels([0.236, 0.382, 0.5, 0.618, 0.786, 1]);
var FibWedge = class extends RadialFib {
  constructor() {
    super(...arguments);
    this.type = "fibwedge";
  }
  defaultLevels() {
    return WEDGE_LEVELS;
  }
  anchorSchema() {
    return { min: 3, max: 3, slots: [{ role: "apex", free: "both" }, { role: "radius", free: "both" }, { role: "angle", free: "both" }] };
  }
  px(proj, i) {
    const a = this.anchors[i];
    if (!a) return null;
    const y = proj.yOf(a.price, this.paneId);
    return y == null ? null : [proj.xOf(a.time), y];
  }
  radial(proj) {
    const p0 = this.px(proj, 0);
    const p1 = this.px(proj, 1);
    const p2 = this.px(proj, 2);
    if (!p0 || !p1 || !p2) return null;
    const R0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    if (R0 < 1) return null;
    const angle1 = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
    const angle2 = Math.atan2(p2[1] - p0[1], p2[0] - p0[0]);
    let lo = Math.min(angle1, angle2);
    let hi = Math.max(angle1, angle2);
    if (hi - lo > Math.PI) [lo, hi] = [hi, lo + Math.PI * 2];
    return { cx: p0[0], cy: p0[1], R0, a0: lo, a1: hi };
  }
  boundingLines(proj) {
    const p0 = this.px(proj, 0);
    const p1 = this.px(proj, 1);
    if (!p0 || !p1) return [];
    const out = [[p0[0], p0[1], p1[0], p1[1]]];
    const p2 = this.px(proj, 2);
    if (p2) {
      const R0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const len = Math.hypot(p2[0] - p0[0], p2[1] - p0[1]);
      if (len > 1e-6) {
        out.push([p0[0], p0[1], p0[0] + (p2[0] - p0[0]) / len * R0, p0[1] + (p2[1] - p0[1]) / len * R0]);
      }
    }
    return out;
  }
};

// src/core/drawings/types/FibSpiral.ts
var PHI = 1.6180339887;
var GROWTH = Math.log(PHI) / (Math.PI / 2);
var STEP = Math.PI / 64;
var MAX_S = Math.PI;
var MIN_R = 0.5;
var FibSpiral = class extends Drawing {
  constructor() {
    super(...arguments);
    this.type = "fibspiral";
  }
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "center", free: "both" }, { role: "edge", free: "both" }] };
  }
  /** The spiral sampled to pixel points (eye → through the edge anchor → a little beyond). */
  spiralPoints(proj) {
    const c = this.anchors[0];
    const e = this.anchors[1];
    if (!c || !e) return null;
    const cy = proj.yOf(c.price, this.paneId);
    const ey = proj.yOf(e.price, this.paneId);
    if (cy == null || ey == null) return null;
    const cx = proj.xOf(c.time);
    const ex = proj.xOf(e.time);
    const R0 = Math.hypot(ex - cx, ey - cy);
    if (R0 < 1) return null;
    const theta0 = Math.atan2(ey - cy, ex - cx);
    const sMin = Math.max(Math.log(MIN_R / R0) / GROWTH, -8 * Math.PI * 2);
    const pts = [];
    for (let s = sMin; s <= MAX_S; s += STEP) {
      const r = R0 * Math.exp(GROWTH * s);
      const ang = theta0 + s;
      pts.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
    }
    return pts;
  }
  hitTest(px, py, proj, tol) {
    const pts = this.spiralPoints(proj);
    return pts != null && pts.length >= 2 && distToPolyline(px, py, pts) <= tol;
  }
  handlePoints(proj) {
    const c = this.anchors[0];
    const e = this.anchors[1];
    if (!c || !e) return [];
    const cy = proj.yOf(c.price, this.paneId);
    const ey = proj.yOf(e.price, this.paneId);
    if (cy == null || ey == null) return [];
    return [[proj.xOf(c.time), cy], [proj.xOf(e.time), ey]];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const pts = this.handlePoints(proj);
    if (pts.length < 2) return null;
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
  priceRange() {
    const c = this.anchors[0];
    const e = this.anchors[1];
    if (!c || !e) return null;
    return { min: Math.min(c.price, e.price), max: Math.max(c.price, e.price) };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...TEXT_FIELDS] };
  }
};

// src/core/drawings/types/GannFan.ts
var GANN_FAN_LEVELS = fibLevels([
  { ratio: 0.125, color: LEVEL_RED, label: "1/8" },
  { ratio: 0.25, color: LEVEL_ORANGE, label: "1/4" },
  { ratio: 0.333, color: LEVEL_AMBER, label: "1/3" },
  { ratio: 0.5, color: LEVEL_GREEN, label: "1/2" },
  { ratio: 1, color: LEVEL_UNITY, label: "1/1" },
  { ratio: 2, color: LEVEL_TEAL, label: "2/1" },
  { ratio: 3, color: LEVEL_BLUE, label: "3/1" },
  { ratio: 4, color: LEVEL_AQUA, label: "4/1" },
  { ratio: 8, color: LEVEL_PURPLE, label: "8/1" }
]);
var GannFan = class extends FibRatios {
  constructor() {
    super(...arguments);
    this.type = "gannfan";
  }
  defaultLevels() {
    return GANN_FAN_LEVELS;
  }
  entryLines(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const x0 = proj.xOf(a.time);
    const y0 = proj.yOf(a.price, this.paneId);
    if (y0 == null) return null;
    const xb = proj.xOf(b.time);
    const dp = b.price - a.price;
    const out = [];
    for (const lv of this.levels) {
      if (!lv.enabled) continue;
      const ty = proj.yOf(a.price + dp * lv.ratio, this.paneId);
      if (ty == null) continue;
      const [x1, y1, x2, y2] = extendRay(x0, y0, xb, ty, "right", proj.width, proj.height);
      out.push({
        color: lv.color,
        x1,
        y1,
        x2,
        y2,
        numberText: lv.label ?? String(lv.ratio),
        numberX: xb + 5,
        numberY: ty,
        numberAlign: "left",
        labelX: xb + 5,
        labelY: ty
      });
    }
    return out;
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
};

// src/core/drawings/types/GannBox.ts
var GANN_BOX_LEVELS = fibLevels([0, 0.25, 0.382, 0.5, 0.618, 0.75, 1]);
var SEEDED_LABELS = new Set(GANN_BOX_LEVELS.map((level) => String(level.ratio)));
var GannBox = class extends FibRatios {
  constructor() {
    super(...arguments);
    this.type = "gannbox";
  }
  defaultLevels() {
    return GANN_BOX_LEVELS;
  }
  retiredLevelLabels() {
    return SEEDED_LABELS;
  }
  // Placed click-move-click (the inherited 'click' mode): first click sets a corner, the second
  // sets the opposite one — matching the plain Rectangle tool.
  corners(proj) {
    const c1 = this.anchors[0];
    const c2 = this.anchors[1];
    if (!c1 || !c2) return null;
    const xa = proj.xOf(c1.time);
    const xb = proj.xOf(c2.time);
    const ya = proj.yOf(c1.price, this.paneId);
    const yb = proj.yOf(c2.price, this.paneId);
    if (ya == null || yb == null) return null;
    return { c1, c2, left: Math.min(xa, xb), right: Math.max(xa, xb), top: Math.min(ya, yb), bot: Math.max(ya, yb) };
  }
  entryLines(proj) {
    const g = this.corners(proj);
    if (!g) return null;
    const { c1, c2, left, right, top, bot } = g;
    const out = [];
    for (const lv of this.levels) {
      if (!lv.enabled) continue;
      const py = proj.yOf(c1.price + lv.ratio * (c2.price - c1.price), this.paneId);
      if (py != null) {
        out.push({ color: lv.color, x1: left, y1: py, x2: right, y2: py, numberText: lv.label ?? String(lv.ratio), numberX: left - 5, numberY: py, numberAlign: "right", labelX: left, labelY: py });
      }
      const vx = proj.xOf(c1.time + lv.ratio * (c2.time - c1.time));
      out.push({ color: lv.color, x1: vx, y1: top, x2: vx, y2: bot, numberText: "", numberX: vx, numberY: top, numberAlign: "center", labelX: vx, labelY: top });
    }
    const diag = this.levels.find((l) => l.ratio === 1)?.color ?? LEVEL_ANCHOR;
    out.push({ color: diag, x1: left, y1: top, x2: right, y2: bot, numberText: "", numberX: 0, numberY: 0, numberAlign: "left", labelX: 0, labelY: 0 });
    out.push({ color: diag, x1: left, y1: bot, x2: right, y2: top, numberText: "", numberX: 0, numberY: 0, numberAlign: "left", labelX: 0, labelY: 0 });
    return out;
  }
  hitTest(px, py, proj, tol) {
    const g = this.corners(proj);
    return g != null && pointInBox(px, py, g.left, g.top, g.right, g.bot, tol);
  }
  priceRange() {
    const c1 = this.anchors[0];
    const c2 = this.anchors[1];
    if (!c1 || !c2) return null;
    return { min: Math.min(c1.price, c2.price), max: Math.max(c1.price, c2.price) };
  }
};

// src/core/drawings/types/GannSquare.ts
var GRID_LEVELS = fibLevels([0, 0.25, 0.382, 0.5, 0.618, 0.75, 1]);
var SEEDED_LABELS2 = new Set(GRID_LEVELS.map((level) => String(level.ratio)));
var FAN = [
  { label: "3x1", x: 3, y: 1, color: LEVEL_RED },
  { label: "2x1", x: 2, y: 1, color: LEVEL_ORANGE },
  { label: "1x1", x: 1, y: 1, color: LEVEL_UNITY },
  { label: "1x2", x: 1, y: 2, color: LEVEL_TEAL },
  { label: "1x3", x: 1, y: 3, color: LEVEL_BLUE }
];
var GannSquare = class extends FibRatios {
  constructor() {
    super(...arguments);
    this.type = "gannsquare";
  }
  defaultLevels() {
    return GRID_LEVELS;
  }
  retiredLevelLabels() {
    return SEEDED_LABELS2;
  }
  // Placed click-move-click (the inherited 'click' mode): first click sets a corner, the second
  // sets the opposite one — matching the plain Rectangle tool.
  box(proj) {
    const c1 = this.anchors[0];
    const c2 = this.anchors[1];
    if (!c1 || !c2) return null;
    const oy = proj.yOf(c1.price, this.paneId);
    const ey = proj.yOf(c2.price, this.paneId);
    if (oy == null || ey == null) return null;
    const ox = proj.xOf(c1.time);
    const ex = proj.xOf(c2.time);
    return { ox, oy, bx: ex - ox, py: ey - oy, left: Math.min(ox, ex), top: Math.min(oy, ey), right: Math.max(ox, ex), bot: Math.max(oy, ey) };
  }
  /** The origin corner + box pixel deltas, consumed by the arc painter. */
  arcGeom(proj) {
    const b = this.box(proj);
    return b ? { ox: b.ox, oy: b.oy, bx: b.bx, py: b.py } : null;
  }
  entryLines(proj) {
    const b = this.box(proj);
    if (!b) return null;
    const c1 = this.anchors[0];
    const c2 = this.anchors[1];
    const out = [];
    for (const lv of this.levels) {
      if (!lv.enabled) continue;
      const hy = proj.yOf(c1.price + lv.ratio * (c2.price - c1.price), this.paneId);
      if (hy != null) {
        out.push({ color: lv.color, x1: b.left, y1: hy, x2: b.right, y2: hy, numberText: lv.label ?? String(lv.ratio), numberX: b.left - 5, numberY: hy, numberAlign: "right", labelX: b.left, labelY: hy });
      }
      const vx = proj.xOf(c1.time + lv.ratio * (c2.time - c1.time));
      out.push({ color: lv.color, x1: vx, y1: b.top, x2: vx, y2: b.bot, numberText: "", numberX: vx, numberY: b.top, numberAlign: "center", labelX: vx, labelY: b.top });
    }
    for (const f of FAN) {
      let u;
      let v;
      if (f.x > f.y) {
        u = b.ox + b.bx;
        v = b.oy + f.y / f.x * b.py;
      } else {
        v = b.oy + b.py;
        u = b.ox + f.x / f.y * b.bx;
      }
      out.push({ color: f.color, x1: b.ox, y1: b.oy, x2: u, y2: v, numberText: f.label, numberX: u + 4, numberY: v, numberAlign: "left", labelX: u + 4, labelY: v });
    }
    return out;
  }
  hitTest(px, py, proj, tol) {
    const b = this.box(proj);
    return b != null && pointInBox(px, py, b.left, b.top, b.right, b.bot, tol);
  }
  priceRange() {
    const c1 = this.anchors[0];
    const c2 = this.anchors[1];
    if (!c1 || !c2) return null;
    return { min: Math.min(c1.price, c2.price), max: Math.max(c1.price, c2.price) };
  }
};

// src/core/drawings/types/DedekindTessellation.ts
var DEFAULT_MAX_CURVATURE = 24;
var MIN_ARC_PX = 0.75;
function isDedekindCenter(k, n) {
  if (!Number.isInteger(k) || !Number.isInteger(n) || n <= 0) return false;
  const k2m1 = k * k - 1;
  if (n % 2 === 1) return k2m1 % n === 0;
  if (n % 8 === 0) {
    if (k2m1 % n !== 0) return false;
    return k2m1 / n % 2 !== 0;
  }
  return false;
}
function dedekindCentersInUnit(n) {
  const out = [];
  for (let k = 0; k < n; k += 1) {
    if (isDedekindCenter(k, n)) out.push(k);
  }
  return out;
}
var DedekindTessellation = class extends Drawing {
  constructor(init) {
    super(init);
    this.type = "dedekind";
    if (this.maxCurvature === void 0) this.maxCurvature = DEFAULT_MAX_CURVATURE;
  }
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "c1", free: "both" }, { role: "c2", free: "both" }] };
  }
  /** Pixel box + isotropic hyperbolic scale (null until both corners resolve). */
  box(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const ya = proj.yOf(a.price, this.paneId);
    const yb = proj.yOf(b.price, this.paneId);
    if (ya == null || yb == null) return null;
    const left = Math.min(proj.xOf(a.time), proj.xOf(b.time));
    const right = Math.max(proj.xOf(a.time), proj.xOf(b.time));
    const top = Math.min(ya, yb);
    const bot = Math.max(ya, yb);
    const w = right - left;
    const h = bot - top;
    if (w < 1 || h < 1) return null;
    const unitPx = h;
    const realSpan = w / unitPx;
    return { left, right, top, bot, unitPx, x0: 0, realSpan };
  }
  /**
   * Semicircles + vertical geodesics in media pixels, already culled to the box.
   * Verticals are at every half-integer (Kocik case B); arcs use curvatures 1…maxCurvature.
   */
  geodesics(proj) {
    const box = this.box(proj);
    if (!box) return null;
    const { left, top, bot, unitPx, x0, realSpan } = box;
    const maxN = Math.max(1, Math.min(64, Math.round(this.maxCurvature)));
    const xMin = x0 - 1 / maxN;
    const xMax = x0 + realSpan + 1 / maxN;
    const right = left + realSpan * unitPx;
    const out = [];
    const k0 = Math.floor(xMin * 2);
    const k1 = Math.ceil(xMax * 2);
    for (let k = k0; k <= k1; k += 1) {
      if (k % 2 === 0) continue;
      const x = left + (k / 2 - x0) * unitPx;
      if (x < left - 0.5 || x > right + 0.5) continue;
      out.push({ kind: "vline", x, y0: bot, y1: top });
    }
    for (let n = 1; n <= maxN; n += 1) {
      const r = 1 / n;
      const rPx = r * unitPx;
      if (rPx < MIN_ARC_PX) continue;
      const ks = dedekindCentersInUnit(n);
      if (ks.length === 0) continue;
      const tLo = Math.floor(xMin) - 1;
      const tHi = Math.ceil(xMax) + 1;
      for (let t2 = tLo; t2 <= tHi; t2 += 1) {
        for (const k of ks) {
          const c = k / n + t2;
          if (c + r < xMin || c - r > xMax) continue;
          const cx = left + (c - x0) * unitPx;
          if (cx + rPx < left - 1 || cx - rPx > right + 1) continue;
          out.push({ kind: "arc", cx, cy: bot, r: rPx });
        }
      }
    }
    return out;
  }
  hitTest(px, py, proj, tol) {
    const b = this.box(proj);
    return b != null && pointInBox(px, py, b.left, b.top, b.right, b.bot, tol);
  }
  handlePoints(proj) {
    const b = this.box(proj);
    return b ? [[b.left, b.top], [b.right, b.bot]] : [];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const b = this.box(proj);
    if (!b) return null;
    return { x: b.left, y: b.top, w: b.right - b.left, h: b.bot - b.top };
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
  schema() {
    return {
      fields: [
        ...LINE_FIELDS,
        {
          path: "maxCurvature",
          label: msg("drawing.dedekind.maxCurvature", "Max curvature"),
          kind: "number",
          min: 4,
          max: 64,
          step: 4,
          group: "behavior"
        },
        ...TEXT_FIELDS
      ]
    };
  }
  writeProps() {
    return { maxCurvature: this.maxCurvature };
  }
  readProps(props) {
    if (typeof props.maxCurvature === "number" && Number.isFinite(props.maxCurvature)) {
      this.maxCurvature = Math.max(1, Math.min(64, Math.round(props.maxCurvature)));
    }
  }
};

// src/core/drawings/types/MachFigure.ts
var DEFAULT_WAVES = 6;
var DEFAULT_MACH = 2;
function linearMachLevels(enabledCount = DEFAULT_WAVES) {
  return [...cycleLevels(LEVEL_CYCLE.length, enabledCount)];
}
function sanitizeLevel2(v) {
  if (!v || typeof v !== "object") return null;
  const o = v;
  if (typeof o.ratio !== "number" || typeof o.color !== "string") return null;
  return {
    ratio: o.ratio,
    color: o.color,
    enabled: o.enabled !== false,
    ...typeof o.label === "string" && o.label ? { label: o.label } : {}
  };
}
var SHOW_RATIOS_FIELD = {
  path: "showRatios",
  label: msg("drawing.sonic.showRatios", "Show ratios"),
  kind: "boolean",
  group: "behavior"
};
var MachFigure = class extends Drawing {
  constructor(init) {
    super(init);
    if (this.waveCount === void 0) this.waveCount = DEFAULT_WAVES;
    if (this.showRatios === void 0) this.showRatios = true;
    const levelsFromProps = Array.isArray(init.props?.levels);
    if (!this.levels) this.levels = this.defaultLevels().map((l) => ({ ...l }));
    if (!levelsFromProps && this.shouldSyncWaveCount()) this.syncLevelsToWaveCount();
  }
  /** Linear Sonic/Supersonic sync `waveCount` → enabled levels; Golden tools return false. */
  shouldSyncWaveCount() {
    return true;
  }
  syncLevelsToWaveCount() {
    const n = Math.max(1, Math.min(this.levels.length, Math.round(this.waveCount)));
    this.waveCount = n;
    for (let i = 0; i < this.levels.length; i += 1) this.levels[i].enabled = i < n;
  }
  editableLevels() {
    return this.levels;
  }
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "d1", free: "both" }, { role: "d2", free: "both" }] };
  }
  /** Pixel geometry for the current anchors, or null until both ends resolve. */
  geom(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const ay = proj.yOf(a.price, this.paneId);
    const by = proj.yOf(b.price, this.paneId);
    if (ay == null || by == null) return null;
    const ax = proj.xOf(a.time);
    const bx = proj.xOf(b.time);
    const c0x = (ax + bx) / 2;
    const c0y = (ay + by) / 2;
    const R = Math.hypot(bx - ax, by - ay) / 2;
    if (R < 1) return null;
    let fx = bx - ax;
    let fy = by - ay;
    const flen = Math.hypot(fx, fy);
    if (flen < 1e-9) {
      fx = 1;
      fy = 0;
    } else {
      fx /= flen;
      fy /= flen;
    }
    const active = this.levels.filter((l) => l.enabled && l.ratio > 0).slice().sort((p, q) => p.ratio - q.ratio);
    if (active.length === 0) return null;
    const M = Math.max(1, this.machNumber());
    const circles = [];
    for (const lv of active) {
      const r = lv.ratio * R;
      circles.push({
        cx: c0x + M * (r - R) * fx,
        cy: c0y + M * (r - R) * fy,
        r,
        color: lv.color,
        ratio: lv.ratio
      });
    }
    const noseX = c0x - M * R * fx;
    const noseY = c0y - M * R * fy;
    const maxR = circles[circles.length - 1].r;
    const rayLen = M * maxR + 2 * R;
    const rays = [];
    if (M <= 1 + 1e-9) {
      const px = -fy;
      const py = fx;
      rays.push([noseX - px * rayLen, noseY - py * rayLen, noseX + px * rayLen, noseY + py * rayLen]);
    } else {
      const mu = Math.asin(1 / M);
      const cos = Math.cos(mu);
      const sin = Math.sin(mu);
      const rot = (dx, dy, s) => [dx * cos - dy * s * sin, dx * s * sin + dy * cos];
      const [d1x, d1y] = rot(fx, fy, 1);
      const [d2x, d2y] = rot(fx, fy, -1);
      rays.push([noseX, noseY, noseX + d1x * rayLen, noseY + d1y * rayLen]);
      rays.push([noseX, noseY, noseX + d2x * rayLen, noseY + d2y * rayLen]);
    }
    return { c0x, c0y, R, fx, fy, noseX, noseY, circles, rays };
  }
  hitTest(px, py, proj, tol) {
    const g = this.geom(proj);
    if (!g) return false;
    for (const c of g.circles) {
      if (Math.abs(Math.hypot(px - c.cx, py - c.cy) - c.r) <= tol) return true;
    }
    return g.rays.some((r) => distToSegment(px, py, r[0], r[1], r[2], r[3]) <= tol);
  }
  handlePoints(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return [];
    const ay = proj.yOf(a.price, this.paneId);
    const by = proj.yOf(b.price, this.paneId);
    if (ay == null || by == null) return [];
    return [
      [proj.xOf(a.time), ay],
      [proj.xOf(b.time), by]
    ];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const g = this.geom(proj);
    if (!g) return null;
    let loX = g.noseX;
    let hiX = g.noseX;
    let loY = g.noseY;
    let hiY = g.noseY;
    for (const c of g.circles) {
      loX = Math.min(loX, c.cx - c.r);
      hiX = Math.max(hiX, c.cx + c.r);
      loY = Math.min(loY, c.cy - c.r);
      hiY = Math.max(hiY, c.cy + c.r);
    }
    for (const r of g.rays) {
      loX = Math.min(loX, r[0], r[2]);
      hiX = Math.max(hiX, r[0], r[2]);
      loY = Math.min(loY, r[1], r[3]);
      hiY = Math.max(hiY, r[1], r[3]);
    }
    return { x: loX, y: loY, w: hiX - loX, h: hiY - loY };
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
  /** Sync the Waves dropdown onto `levels[].enabled` (first N on). */
  applySettings(patch) {
    super.applySettings(patch);
    if (Object.prototype.hasOwnProperty.call(patch, "waveCount") && typeof this.waveCount === "number") {
      const n = Math.max(1, Math.min(this.levels.length, Math.round(this.waveCount)));
      this.waveCount = n;
      for (let i = 0; i < this.levels.length; i += 1) this.levels[i].enabled = i < n;
    }
  }
  schema() {
    return {
      fields: [
        ...LINE_FIELDS,
        {
          path: "waveCount",
          label: msg("drawing.sonic.waveCount", "Waves"),
          kind: "number",
          min: 3,
          max: 12,
          step: 1,
          group: "behavior"
        },
        SHOW_RATIOS_FIELD,
        ...TEXT_FIELDS
      ]
    };
  }
  writeProps() {
    return {
      waveCount: this.waveCount,
      showRatios: this.showRatios,
      levels: this.levels.map((l) => ({ ...l }))
    };
  }
  readProps(props) {
    if (typeof props.waveCount === "number" && Number.isFinite(props.waveCount)) {
      this.waveCount = Math.max(2, Math.min(12, Math.round(props.waveCount)));
    }
    if (typeof props.showRatios === "boolean") this.showRatios = props.showRatios;
    if (Array.isArray(props.levels)) {
      const parsed2 = props.levels.map(sanitizeLevel2).filter((l) => l != null);
      if (parsed2.length) this.levels = parsed2;
    }
  }
};
var Sonic = class extends MachFigure {
  constructor() {
    super(...arguments);
    this.type = "sonic";
  }
  defaultLevels() {
    return linearMachLevels(DEFAULT_WAVES);
  }
  machNumber() {
    return 1;
  }
};
var Supersonic = class extends MachFigure {
  constructor(init) {
    super(init);
    this.type = "supersonic";
    if (this.mach === void 0) this.mach = DEFAULT_MACH;
  }
  defaultLevels() {
    return linearMachLevels(DEFAULT_WAVES);
  }
  machNumber() {
    return Math.max(1.01, this.mach);
  }
  schema() {
    return {
      fields: [
        ...LINE_FIELDS,
        {
          path: "mach",
          label: msg("drawing.supersonic.mach", "Mach number"),
          kind: "number",
          min: 1.5,
          max: 5,
          step: 0.5,
          group: "behavior"
        },
        {
          path: "waveCount",
          label: msg("drawing.supersonic.waveCount", "Waves"),
          kind: "number",
          min: 3,
          max: 12,
          step: 1,
          group: "behavior"
        },
        SHOW_RATIOS_FIELD,
        ...TEXT_FIELDS
      ]
    };
  }
  writeProps() {
    return { ...super.writeProps(), mach: this.mach };
  }
  readProps(props) {
    super.readProps(props);
    if (typeof props.mach === "number" && Number.isFinite(props.mach)) {
      this.mach = Math.max(1.01, Math.min(20, props.mach));
    }
  }
};

// src/core/drawings/types/GoldenMach.ts
var GOLDEN_MACH_LEVELS = fibLevels([0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618, 4.236, 6.854, 11.09]);
var DEFAULT_MACH2 = 2;
var GoldenSonic = class extends MachFigure {
  constructor() {
    super(...arguments);
    this.type = "goldensonic";
  }
  shouldSyncWaveCount() {
    return false;
  }
  defaultLevels() {
    return GOLDEN_MACH_LEVELS;
  }
  machNumber() {
    return 1;
  }
  schema() {
    return { fields: [...LINE_FIELDS, SHOW_RATIOS_FIELD, ...TEXT_FIELDS] };
  }
};
var GoldenSupersonic = class extends MachFigure {
  constructor(init) {
    super(init);
    this.type = "goldensupersonic";
    if (this.mach === void 0) this.mach = DEFAULT_MACH2;
  }
  shouldSyncWaveCount() {
    return false;
  }
  defaultLevels() {
    return GOLDEN_MACH_LEVELS;
  }
  machNumber() {
    return Math.max(1.01, this.mach);
  }
  schema() {
    return {
      fields: [
        ...LINE_FIELDS,
        {
          path: "mach",
          label: msg("drawing.goldensupersonic.mach", "Mach number"),
          kind: "number",
          min: 1.5,
          max: 5,
          step: 0.5,
          group: "behavior"
        },
        SHOW_RATIOS_FIELD,
        ...TEXT_FIELDS
      ]
    };
  }
  writeProps() {
    return { ...super.writeProps(), mach: this.mach };
  }
  readProps(props) {
    super.readProps(props);
    if (typeof props.mach === "number" && Number.isFinite(props.mach)) {
      this.mach = Math.max(1.01, Math.min(20, props.mach));
    }
  }
};

// src/core/drawings/types/PatternDrawing.ts
var PatternDrawing = class extends Drawing {
  /** Show consecutive-leg retracement ratios (harmonic patterns). */
  legRatios() {
    return false;
  }
  /** Vertex-index triples to tint (the harmonic body), or none. */
  fillTriangles() {
    return [];
  }
  /** Two vertex indices whose line is drawn as an extended neckline (head & shoulders), or null. */
  necklineIndices() {
    return null;
  }
  anchorSchema() {
    const n = this.vertexLabels().length;
    const slots = [];
    for (let i = 0; i < n; i += 1) slots.push({ role: `p${i}`, free: "both" });
    return { min: n, max: n, slots };
  }
  handlePoints(proj) {
    const pts = [];
    for (const a of this.anchors) {
      const y = proj.yOf(a.price, this.paneId);
      if (y == null) return [];
      pts.push([proj.xOf(a.time), y]);
    }
    return pts;
  }
  hitTest(px, py, proj, tol) {
    const pts = this.handlePoints(proj);
    return pts.length >= 2 && distToPolyline(px, py, pts) <= tol;
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const pts = this.handlePoints(proj);
    if (pts.length === 0) return null;
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
  priceRange() {
    if (this.anchors.length === 0) return null;
    const ps = this.anchors.map((a) => a.price);
    return { min: Math.min(...ps), max: Math.max(...ps) };
  }
  // ── harmonic validation hooks (overridden by HarmonicPattern; null = not a validated pattern) ──
  /** The harmonic pattern's name (drawn as a badge), or null for a plain pattern. */
  patternName() {
    return null;
  }
  /** Whether the leg ratio shown at vertex `i` is within the pattern's ideal band (null = no rule). */
  ratioOk(_i) {
    return null;
  }
  /** Whether ALL the pattern's defining ratios are satisfied (null = not enough points / not harmonic). */
  valid() {
    return null;
  }
  /** Consecutive-leg ratio at vertex `i` (≥2): |leg(i-1,i)| / |leg(i-2,i-1)| in price. */
  ratioAt(i) {
    const a = this.anchors[i - 2];
    const b = this.anchors[i - 1];
    const c = this.anchors[i];
    if (!a || !b || !c) return null;
    const prev2 = Math.abs(b.price - a.price);
    return prev2 < 1e-9 ? null : Math.abs(c.price - b.price) / prev2;
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...this.fillTriangles().length ? FILL_FIELDS : []] };
  }
};

// src/core/drawings/types/XABCD.ts
var XABCD = class extends PatternDrawing {
  constructor() {
    super(...arguments);
    this.type = "xabcd";
  }
  vertexLabels() {
    return ["X", "A", "B", "C", "D"];
  }
  legRatios() {
    return true;
  }
  fillTriangles() {
    return [
      [0, 1, 2],
      [2, 3, 4]
    ];
  }
};

// src/core/drawings/types/ABCDPattern.ts
var ABCDPattern = class extends PatternDrawing {
  constructor() {
    super(...arguments);
    this.type = "abcd";
  }
  vertexLabels() {
    return ["A", "B", "C", "D"];
  }
  legRatios() {
    return true;
  }
};

// src/core/drawings/types/ElliottImpulse.ts
var ElliottImpulse = class extends PatternDrawing {
  constructor() {
    super(...arguments);
    this.type = "elliottimpulse";
  }
  vertexLabels() {
    return ["1", "2", "3", "4", "5"];
  }
};

// src/core/drawings/types/ElliottCorrection.ts
var ElliottCorrection = class extends PatternDrawing {
  constructor() {
    super(...arguments);
    this.type = "elliottcorrection";
  }
  vertexLabels() {
    return ["A", "B", "C"];
  }
};

// src/core/drawings/types/HeadShoulders.ts
var LEFT_SHOULDER = msg("drawing.headshoulders.leftShoulder", "LS");
var HEAD = msg("drawing.headshoulders.head", "H");
var RIGHT_SHOULDER = msg("drawing.headshoulders.rightShoulder", "RS");
var HeadShoulders = class extends PatternDrawing {
  constructor() {
    super(...arguments);
    this.type = "headshoulders";
  }
  vertexLabels() {
    return ["", LEFT_SHOULDER, "", HEAD, "", RIGHT_SHOULDER, ""];
  }
  necklineIndices() {
    return [2, 4];
  }
};

// src/core/drawings/types/HarmonicPattern.ts
var HarmonicPattern = class extends PatternDrawing {
  vertexLabels() {
    return ["X", "A", "B", "C", "D"];
  }
  legRatios() {
    return true;
  }
  fillTriangles() {
    return [
      [0, 1, 2],
      [2, 3, 4]
    ];
  }
  /** A named leg ratio in price space (absolute), or null if a leg is degenerate. */
  legValue(name) {
    const [x, a, b, c, d] = this.anchors;
    if (!x || !a || !b || !c || !d) return null;
    const leg = (p, q) => Math.abs(q.price - p.price);
    const xa = leg(x, a);
    const ab = leg(a, b);
    const bc = leg(b, c);
    switch (name) {
      case "ab":
        return xa < 1e-9 ? null : ab / xa;
      case "bc":
        return ab < 1e-9 ? null : bc / ab;
      case "cd":
        return bc < 1e-9 ? null : leg(c, d) / bc;
      default:
        return xa < 1e-9 ? null : leg(a, d) / xa;
    }
  }
  inBand(v, b) {
    return v != null && v >= b.min && v <= b.max;
  }
  ratioOk(i) {
    const r = this.ranges();
    if (i === 2) return this.inBand(this.legValue("ab"), r.ab);
    if (i === 3) return this.inBand(this.legValue("bc"), r.bc);
    if (i === 4) return this.inBand(this.legValue("cd"), r.cd);
    return null;
  }
  valid() {
    if (this.anchors.length < 5) return null;
    const r = this.ranges();
    return this.inBand(this.legValue("ab"), r.ab) && this.inBand(this.legValue("bc"), r.bc) && this.inBand(this.legValue("cd"), r.cd) && this.inBand(this.legValue("ad"), r.ad);
  }
};

// src/core/drawings/types/Gartley.ts
var Gartley = class extends HarmonicPattern {
  constructor() {
    super(...arguments);
    this.type = "gartley";
  }
  patternName() {
    return msg("drawing.gartley.patternName", "Gartley");
  }
  ranges() {
    return { ab: { min: 0.55, max: 0.68 }, bc: { min: 0.382, max: 0.886 }, cd: { min: 1.13, max: 1.618 }, ad: { min: 0.74, max: 0.83 } };
  }
};

// src/core/drawings/types/Bat.ts
var Bat = class extends HarmonicPattern {
  constructor() {
    super(...arguments);
    this.type = "bat";
  }
  patternName() {
    return msg("drawing.bat.patternName", "Bat");
  }
  ranges() {
    return { ab: { min: 0.382, max: 0.5 }, bc: { min: 0.382, max: 0.886 }, cd: { min: 1.618, max: 2.618 }, ad: { min: 0.84, max: 0.92 } };
  }
};

// src/core/drawings/types/Butterfly.ts
var Butterfly = class extends HarmonicPattern {
  constructor() {
    super(...arguments);
    this.type = "butterfly";
  }
  patternName() {
    return msg("drawing.butterfly.patternName", "Butterfly");
  }
  ranges() {
    return { ab: { min: 0.74, max: 0.83 }, bc: { min: 0.382, max: 0.886 }, cd: { min: 1.618, max: 2.618 }, ad: { min: 1.272, max: 1.618 } };
  }
};

// src/core/drawings/types/Crab.ts
var Crab = class extends HarmonicPattern {
  constructor() {
    super(...arguments);
    this.type = "crab";
  }
  patternName() {
    return msg("drawing.crab.patternName", "Crab");
  }
  ranges() {
    return { ab: { min: 0.382, max: 0.618 }, bc: { min: 0.382, max: 0.886 }, cd: { min: 2.618, max: 3.618 }, ad: { min: 1.55, max: 1.69 } };
  }
};

// src/core/drawings/types/Shark.ts
var Shark = class extends HarmonicPattern {
  constructor() {
    super(...arguments);
    this.type = "shark";
  }
  patternName() {
    return msg("drawing.shark.patternName", "Shark");
  }
  ranges() {
    return { ab: { min: 0.382, max: 0.618 }, bc: { min: 1.13, max: 1.618 }, cd: { min: 1.618, max: 2.24 }, ad: { min: 0.886, max: 1.13 } };
  }
};

// src/core/drawings/types/Cypher.ts
var XC_OVER_XA = { min: 1.272, max: 1.414 };
var CD_OVER_XC = { min: 0.74, max: 0.83 };
var Cypher = class extends HarmonicPattern {
  constructor() {
    super(...arguments);
    this.type = "cypher";
  }
  patternName() {
    return msg("drawing.cypher.patternName", "Cypher");
  }
  ranges() {
    return { ab: { min: 0.382, max: 0.618 }, bc: { min: 0, max: Infinity }, cd: { min: 0, max: Infinity }, ad: { min: 0, max: Infinity } };
  }
  /** XC/XA — point C is a projection of the XA leg beyond A. */
  xcOverXa() {
    const x = this.anchors[0];
    const a = this.anchors[1];
    const c = this.anchors[3];
    if (!x || !a || !c) return null;
    const xa = Math.abs(a.price - x.price);
    return xa < 1e-9 ? null : Math.abs(c.price - x.price) / xa;
  }
  /** CD/XC — D is a retracement of the XC line. */
  cdOverXc() {
    const x = this.anchors[0];
    const c = this.anchors[3];
    const d = this.anchors[4];
    if (!x || !c || !d) return null;
    const xc = Math.abs(c.price - x.price);
    return xc < 1e-9 ? null : Math.abs(d.price - c.price) / xc;
  }
  ratioOk(i) {
    if (i === 2) return this.inBand(this.legValue("ab"), this.ranges().ab);
    return null;
  }
  valid() {
    if (this.anchors.length < 5) return null;
    return this.inBand(this.legValue("ab"), this.ranges().ab) && this.inBand(this.xcOverXa(), XC_OVER_XA) && this.inBand(this.cdOverXc(), CD_OVER_XC);
  }
};

// src/core/drawings/measureText.ts
function fallbackDecimals(a, b) {
  const size = Math.max(Math.abs(a), Math.abs(b));
  return size >= 1 ? 2 : size >= 0.01 ? 4 : 6;
}
var finitePositive = (n) => n !== void 0 && n > 0 && Number.isFinite(n);
function priceMove(from, to, proj, paneId) {
  const steps = proj.priceSteps?.(paneId);
  const tick = finitePositive(steps?.tick) ? steps.tick : void 0;
  const ticks = tick ? Math.round((to - from) / tick) : 0;
  const delta = tick ? ticks * tick : to - from;
  const decimals = proj.priceDecimals?.(paneId) ?? (tick ? tickDecimals(tick) || 2 : fallbackDecimals(from, to));
  const base = Math.abs(from);
  const percent = base > 0 ? delta / base * 100 : null;
  let move = null;
  if (tick) {
    const pip = steps?.pip;
    move = finitePositive(pip) ? { unit: "pip", value: delta / pip, decimals: Math.max(0, tickDecimals(tick) - tickDecimals(pip)) } : { unit: "tick", value: ticks, decimals: 0 };
  }
  return { delta, decimals, percent, steps: move };
}
var MEASURE_TEXT = {
  headline: msg("drawing.measure.headline", "{move} · {percent}%"),
  pips: msg("drawing.measure.pips", "{count, plural, one {{pips} pip} other {{pips} pips}}"),
  ticks: msg("drawing.measure.ticks", "{count, plural, one {{ticks} tick} other {{ticks} ticks}}"),
  bars: msg("drawing.measure.bars", "{count, plural, one {{bars} bar} other {{bars} bars}}")
};
var SEPARATOR = " · ";
var RTL_LETTERS = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;
var LRI = "⁦";
var RLI = "⁧";
var PDI = "⁩";
function segment(i18n, message, args, numbers) {
  const text = textOf(i18n, message, args);
  if (!RTL_LETTERS.test(text)) return text;
  const isolated = { ...args };
  for (const key of numbers) isolated[key] = `${LRI}${String(args[key])}${PDI}`;
  return textOf(i18n, message, isolated);
}
var directed = (line) => RTL_LETTERS.test(line) ? `${RLI}${line}${PDI}` : line;
function signedNumber(n, decimals, settings) {
  const size = Number(Math.abs(n).toFixed(decimals));
  const text = formatGrouped(size, decimals, settings);
  return size === 0 ? text : `${n > 0 ? "+" : "−"}${text}`;
}
function measureLines(a, b, proj, paneId, i18n, show = { price: true, time: true }) {
  const settings = formatSettingsOf(i18n);
  const lines = [];
  const detail = [];
  if (show.price) {
    const m = priceMove(a.price, b.price, proj, paneId);
    const change = signedNumber(m.delta, m.decimals, settings);
    let steps = null;
    if (m.steps) {
      const count = Number(Math.abs(m.steps.value).toFixed(m.steps.decimals));
      const value = signedNumber(m.steps.value, m.steps.decimals, settings);
      steps = m.steps.unit === "pip" ? segment(i18n, MEASURE_TEXT.pips, { count, pips: value }, ["pips"]) : segment(i18n, MEASURE_TEXT.ticks, { count, ticks: value }, ["ticks"]);
    }
    lines.push(m.percent == null ? change : segment(i18n, MEASURE_TEXT.headline, { move: change, percent: signedNumber(m.percent, 2, settings) }, ["move", "percent"]));
    if (steps) detail.push(steps);
  }
  if (show.time) {
    const bars = proj.barsBetween ? Math.round(proj.barsBetween(a.time, b.time)) : null;
    if (bars != null) detail.push(segment(i18n, MEASURE_TEXT.bars, { count: bars, bars: formatGrouped(bars, 0, settings) }, ["bars"]));
    detail.push((i18n ?? englishTranslator()).format.duration(b.time - a.time, { style: "span", surface: "drawing" }));
  }
  if (detail.length) lines.push(detail.join(SEPARATOR));
  return lines.map(directed);
}

// src/core/drawings/types/MeasureBox.ts
var MeasureBox = class extends Drawing {
  constructor(init) {
    super(init);
    if (this.showPrice === void 0) this.showPrice = true;
    if (this.showDate === void 0) this.showDate = true;
  }
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "c1", free: "both" }, { role: "c2", free: "both" }] };
  }
  // Placed click-move-click (the inherited 'click' mode): first click sets a corner, the second
  // sets the opposite one — consistent with the box/Gann tools.
  /** The measurement lines, filtered by the enabled toggles, in `i18n`'s language
   *  (English without one): the headline, then the quieter detail line. */
  measureLabel(proj, i18n) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return [];
    return measureLines(a, b, proj, this.paneId, i18n, { price: this.showPrice, time: this.showDate });
  }
  /** Up (later price ≥ earlier) → green; else red. */
  isUp() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    return a != null && b != null && b.price >= a.price;
  }
  rect(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const ya = proj.yOf(a.price, this.paneId);
    const yb = proj.yOf(b.price, this.paneId);
    if (ya == null || yb == null) return null;
    return { x1: proj.xOf(a.time), y1: ya, x2: proj.xOf(b.time), y2: yb };
  }
  hitTest(px, py, proj, tol) {
    const r = this.rect(proj);
    return r != null && pointInBox(px, py, r.x1, r.y1, r.x2, r.y2, tol);
  }
  handlePoints(proj) {
    const r = this.rect(proj);
    return r ? [[r.x1, r.y1], [r.x2, r.y2]] : [];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const r = this.rect(proj);
    if (!r) return null;
    return { x: Math.min(r.x1, r.x2), y: Math.min(r.y1, r.y2), w: Math.abs(r.x2 - r.x1), h: Math.abs(r.y2 - r.y1) };
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
  schema() {
    return {
      fields: [
        { path: "showPrice", label: msg("drawing.measure.showPrice", "Show price"), kind: "boolean", group: "behavior" },
        { path: "showDate", label: msg("drawing.measure.showDate", "Show date"), kind: "boolean", group: "behavior" },
        ...LINE_FIELDS.filter((f) => f.path !== "style.lineColor"),
        // box border (the fill is direction-tinted)
        { path: "text.color", label: msg("drawing.field.textColor", "Text color"), kind: "color", group: "text" },
        { path: "text.size", label: msg("drawing.field.textSize", "Text size"), kind: "select", options: TEXT_SIZE_OPTIONS, group: "text" }
      ]
    };
  }
  writeProps() {
    return { showPrice: this.showPrice, showDate: this.showDate };
  }
  readProps(props) {
    if (typeof props.showPrice === "boolean") this.showPrice = props.showPrice;
    if (typeof props.showDate === "boolean") this.showDate = props.showDate;
  }
};

// src/core/drawings/types/DatePriceRange.ts
var DatePriceRange = class extends MeasureBox {
  constructor() {
    super(...arguments);
    this.type = "datepricerange";
  }
};

// src/core/drawings/units.ts
function clean(n, scale) {
  const magnitude = Math.floor(Math.log10(Math.max(Math.abs(scale), Number.MIN_VALUE)));
  return Number(n.toFixed(Math.max(0, Math.min(20, 13 - magnitude))));
}
function usable(n) {
  return typeof n === "number" && Number.isFinite(n);
}
function priceUnits(base, tick) {
  const out = ["price"];
  if (!usable(base)) return out;
  out.push("points");
  if (base !== 0) out.push("percent");
  return out;
}
function priceInUnit(price, base, unit, tick) {
  if (unit === "price" || !priceUnits(base).includes(unit)) return clean(price, price);
  const b = base;
  const scale = Math.max(Math.abs(price), Math.abs(b));
  const offset = clean(price - b, scale);
  if (unit === "points") return offset;
  if (unit === "percent") return clean(offset / b * 100, scale / Math.abs(b) * 100);
  return clean(offset / tick, scale / tick);
}
function priceFromUnit(value, base, unit, tick) {
  if (!priceUnits(base).includes(unit)) return value;
  const b = base;
  const offset = value ;
  return clean(b + offset, Math.max(Math.abs(b), Math.abs(offset)));
}

// src/core/drawings/types/PositionTool.ts
var POSITION_TEXT = {
  header: msg("drawing.position.header", "{direction, select, long {LONG} other {SHORT}}  ·  R:R {ratio}"),
  lossSize: msg("drawing.position.lossSize", "Loss {loss}  ·  Size {size}"),
  target: msg("drawing.position.targetLabel", "Target +{percent}%"),
  targetAt: msg("drawing.position.targetLabelAt", "Target +{percent}%  @ {price}"),
  stop: msg("drawing.position.stopLabel", "Stop −{percent}%"),
  stopAt: msg("drawing.position.stopLabelAt", "Stop −{percent}%  @ {price}"),
  /** Appended to the header once price has filled the entry; `sign` is `+` or `−`. */
  open: msg("drawing.position.state.open", "{header}  ·  Open {sign}{percent}%"),
  targetHit: msg("drawing.position.state.targetHit", "{header}  ·  Target hit +{percent}%"),
  stopped: msg("drawing.position.state.stopped", "{header}  ·  Stopped −{percent}%")
};
function computePositionTrade(bars, entry, stop, target) {
  if (!((target - entry) * (entry - stop) > 0)) return { status: "pending" };
  const long = target > entry;
  const hitsTarget = (b) => long ? b.high >= target : b.low <= target;
  const hitsStop = (b) => long ? b.low <= stop : b.high >= stop;
  const closesPastTarget = (b) => long ? b.close >= target : b.close <= target;
  let fill = -1;
  for (let i = 0; i < bars.length; i += 1) {
    const b = bars[i];
    const prev2 = i > 0 ? bars[i - 1].close : null;
    const touched = b.low <= entry && b.high >= entry;
    const gapped = prev2 !== null && (prev2 - entry) * (b.open - entry) < 0;
    if (touched || gapped) {
      fill = i;
      break;
    }
  }
  if (fill < 0) return { status: "pending" };
  const fillTime = bars[fill].time;
  for (let i = fill; i < bars.length; i += 1) {
    const b = bars[i];
    const stopHit = hitsStop(b);
    const targetHit = i === fill ? closesPastTarget(b) : hitsTarget(b);
    if (stopHit) return { status: "closed", fillTime, exitTime: b.time, exitPrice: stop, outcome: "stop" };
    if (targetHit) return { status: "closed", fillTime, exitTime: b.time, exitPrice: target, outcome: "target" };
  }
  const last = bars[bars.length - 1];
  return { status: "open", fillTime, lastTime: last.time, lastPrice: last.close };
}
var DIRECTION_OPTIONS = [
  { value: "long", label: msg("drawing.position.option.long", "Long") },
  { value: "short", label: msg("drawing.position.option.short", "Short") }
];
var _PositionTool = class _PositionTool extends Drawing {
  constructor(init) {
    super(init);
    this.type = "position";
    /** Last replay, keyed by the bars fingerprint + the levels + the time span. */
    this.tradeCache = null;
    if (this.riskPercent === void 0) this.riskPercent = _PositionTool.DEFAULT_RISK_PERCENT;
    if (this.accountBalance === void 0) this.accountBalance = _PositionTool.DEFAULT_ACCOUNT_BALANCE;
    if (this.showText === void 0) this.showText = true;
    if (this.showHeader === void 0) this.showHeader = true;
    if (this.showPrices === void 0) this.showPrices = false;
    if (this.showLossSize === void 0) this.showLossSize = true;
    if (this.showTargetLabel === void 0) this.showTargetLabel = true;
    if (this.showStopLabel === void 0) this.showStopLabel = true;
    if (this.profitColor === void 0) this.profitColor = _PositionTool.DEFAULT_PROFIT_COLOR;
    if (this.lossColor === void 0) this.lossColor = _PositionTool.DEFAULT_LOSS_COLOR;
    if (this.showProgress === void 0) this.showProgress = true;
  }
  /**
   * The trade's state against the chart's bars inside the box (from the bar that holds
   * the entry anchor through the box's right edge). `pending` while placing, when the
   * renderer exposes no bars, or when progress is switched off. Cached on the bars
   * fingerprint so a paint with unchanged bars doesn't rescan the series.
   */
  trade(proj) {
    const pending = { status: "pending" };
    const entry = this.anchors[0];
    const stop = this.anchors[1];
    const target = this.anchors[2];
    if (!this.showProgress || !entry || !stop || !target || !proj.barsInRange) return pending;
    const end = Math.max(entry.time, stop.time, target.time);
    const from = proj.barMs ? entry.time - proj.barMs + 1 : entry.time;
    const key = proj.barsKey === void 0 ? null : `${proj.barsKey}#${from}|${end}|${entry.price}|${stop.price}|${target.price}`;
    if (key !== null && this.tradeCache?.key === key) return this.tradeCache.trade;
    const raw = proj.barsInRange(from, end);
    let start = 0;
    while (start + 1 < raw.length && raw[start + 1].time <= entry.time) start += 1;
    const bars = start > 0 ? raw.slice(start) : raw;
    const trade = computePositionTrade(bars, entry.price, stop.price, target.price);
    if (key !== null) this.tradeCache = { key, trade };
    return trade;
  }
  /** `'LONG'` or `'SHORT'`, computed from geometry so it flips live as the drag crosses the
   *  entry (target above entry → long; below → short). */
  directionLabel() {
    const p = this.prices();
    return p && p.target >= p.entry ? "LONG" : "SHORT";
  }
  /** Direction as a settings path: reading reflects the geometry; writing the opposite value
   *  mirrors the stop AND the target across the entry, turning the trade around in place
   *  while preserving each side's distance (and therefore the R:R). */
  get direction() {
    return this.directionLabel() === "LONG" ? "long" : "short";
  }
  set direction(v) {
    const entry = this.anchors[0];
    const stop = this.anchors[1];
    const target = this.anchors[2];
    if (!entry || !stop || !target) return;
    if ((v === "long" || v === "short") && v !== this.direction) {
      stop.price = 2 * entry.price - stop.price;
      target.price = 2 * entry.price - target.price;
    }
  }
  /** Position size as a settings path: reading returns the computed size; writing back-solves
   *  the risk % so that `size × stop distance = balance × risk%` holds for the typed size. */
  get quantity() {
    return this.positionSize();
  }
  set quantity(v) {
    const p = this.prices();
    if (!p || !Number.isFinite(v) || v < 0) return;
    const dist = Math.abs(p.entry - p.stop);
    if (dist < 1e-9 || this.accountBalance <= 0) return;
    this.riskPercent = v * dist / this.accountBalance * 100;
  }
  // ── price levels as settings paths (the gear panel patches these directly) ──
  get entryPrice() {
    return this.anchors[0]?.price ?? 0;
  }
  set entryPrice(v) {
    const a = this.anchors[0];
    if (a && Number.isFinite(v)) {
      a.price = v;
      this.constrainHandleDrag(0);
    }
  }
  get stopPrice() {
    return this.anchors[1]?.price ?? 0;
  }
  set stopPrice(v) {
    const a = this.anchors[1];
    if (a && Number.isFinite(v)) {
      a.price = v;
      this.constrainHandleDrag(1);
    }
  }
  get targetPrice() {
    return this.anchors[2]?.price ?? 0;
  }
  set targetPrice(v) {
    const a = this.anchors[2];
    if (a && Number.isFinite(v)) {
      a.price = v;
      this.constrainHandleDrag(2);
    }
  }
  anchorSchema() {
    return {
      min: 2,
      max: 2,
      slots: [
        { role: "entry", free: "both" },
        { role: "stop", free: "both" },
        { role: "target", free: "both" }
      ]
    };
  }
  // Placed click-move-click (the inherited 'click' mode), consistent with the box/Gann/range tools.
  /**
   * Resolve the two placed anchors (entry + target) into the final entry/stop/target box,
   * computing the stop/width in PIXEL space so the box has a consistent visual size at any
   * scale. The second click is the profit direction — a target above the entry yields a long
   * (stop below); below yields a short. A degenerate second click (≈ the entry) falls back to
   * a default-sized long-facing box.
   */
  onPlaced(proj) {
    const e = this.anchors[0];
    if (!e) return;
    const ex = proj.xOf(e.time);
    const ey = proj.yOf(e.price, this.paneId);
    if (ey == null) return;
    const t2 = this.anchors[1];
    const ty = t2 ? proj.yOf(t2.price, this.paneId) : null;
    let targetPx;
    let endPx;
    if (t2 && ty != null && Math.abs(ty - ey) >= _PositionTool.MIN_DRAG_PX) {
      targetPx = ty;
      endPx = ex + Math.max(Math.abs(proj.xOf(t2.time) - ex), _PositionTool.MIN_WIDTH_PX);
    } else {
      targetPx = ey - _PositionTool.DEFAULT_RISK_PX * _PositionTool.DEFAULT_RR;
      endPx = ex + _PositionTool.DEFAULT_WIDTH_PX;
    }
    const stopPx = ey - (targetPx - ey) / _PositionTool.DEFAULT_RR;
    const endTime = proj.pxToPoint(endPx, ey, this.paneId).time;
    this.anchors = [
      { time: e.time, price: e.price },
      { time: endTime, price: proj.pxToPoint(ex, stopPx, this.paneId).price },
      { time: endTime, price: proj.pxToPoint(ex, targetPx, this.paneId).price }
    ];
  }
  /**
   * Keep the stop (loss) and target (reward) on OPPOSITE sides of the entry. When a handle
   * drag would put them on the same side — e.g. dragging the stop of a long up past the entry
   * (flipping it to a short) — reflect the *other* side across the entry so the two never
   * collapse onto one direction. R:R (each side's distance from entry) is preserved.
   */
  constrainHandleDrag(index) {
    const entry = this.anchors[0];
    const stop = this.anchors[1];
    const target = this.anchors[2];
    if (!entry || !stop || !target) return;
    const stopSide = Math.sign(stop.price - entry.price);
    const targetSide = Math.sign(target.price - entry.price);
    if (stopSide === 0 || targetSide === 0 || stopSide !== targetSide) return;
    if (index === 2) stop.price = 2 * entry.price - stop.price;
    else target.price = 2 * entry.price - target.price;
  }
  /** The three levels — entry, stop, target — deriving the stop while only two anchors exist
   *  (the live drag preview, before onPlaced sets the precise box). During preview the second
   *  anchor is the target (profit); after placement anchors are [entry, stop, target]. */
  resolved() {
    const e = this.anchors[0];
    const a1 = this.anchors[1];
    if (!e || !a1) return null;
    if (this.anchors[2]) return [e, a1, this.anchors[2]];
    const stop = {
      time: a1.time,
      price: e.price - (a1.price - e.price) / _PositionTool.DEFAULT_RR
    };
    return [e, stop, a1];
  }
  prices() {
    const r = this.resolved();
    return r ? { entry: r[0].price, stop: r[1].price, target: r[2].price } : null;
  }
  /** Risk:reward ratio = |target − entry| / |entry − stop| (0 when risk is degenerate). */
  rr() {
    const p = this.prices();
    if (!p) return 0;
    const risk = Math.abs(p.entry - p.stop);
    return risk < 1e-9 ? 0 : Math.abs(p.target - p.entry) / risk;
  }
  /** Reward % = |target − entry| / entry · 100. */
  rewardPct() {
    const p = this.prices();
    return p && p.entry !== 0 ? Math.abs(p.target - p.entry) / p.entry * 100 : 0;
  }
  /** Risk % of price = |entry − stop| / entry · 100 (distinct from the account riskPercent). */
  riskPct() {
    const p = this.prices();
    return p && p.entry !== 0 ? Math.abs(p.entry - p.stop) / p.entry * 100 : 0;
  }
  /** Amount risked at the stop, in the balance's units = accountBalance × riskPercent / 100. */
  dollarLoss() {
    return Math.max(0, this.accountBalance) * (Math.max(0, this.riskPercent) / 100);
  }
  /** Position size in units = dollarLoss / |entry − stop| (0 when risk is degenerate). */
  positionSize() {
    const p = this.prices();
    if (!p) return 0;
    const risk = Math.abs(p.entry - p.stop);
    return risk < 1e-9 ? 0 : this.dollarLoss() / risk;
  }
  // ── painted label lines (each respects its own toggle; the painter checks showText) ──
  /** `DIR · R:R x.xx` — the always-on header when text is shown, in `i18n`'s language
   *  (English without one). */
  headerLabel(i18n, trade) {
    const header = textOf(i18n, POSITION_TEXT.header, {
      direction: this.directionLabel() === "LONG" ? "long" : "short",
      ratio: localizeNumberText(this.rr().toFixed(2), i18n)
    });
    const p = this.prices();
    if (!trade || trade.status === "pending" || !p || p.entry === 0) return header;
    if (trade.status === "closed") {
      const percent = localizeNumberText((trade.outcome === "target" ? this.rewardPct() : this.riskPct()).toFixed(2), i18n);
      return textOf(i18n, trade.outcome === "target" ? POSITION_TEXT.targetHit : POSITION_TEXT.stopped, { header, percent });
    }
    const side = p.target >= p.entry ? 1 : -1;
    const change = (trade.lastPrice - p.entry) / p.entry * 100 * side;
    const rounded = Math.round(change * 100) / 100;
    return textOf(i18n, POSITION_TEXT.open, {
      header,
      sign: rounded < 0 ? "−" : "+",
      percent: localizeNumberText(Math.abs(rounded).toFixed(2), i18n)
    });
  }
  /** `Loss … · Size …` — the painter hides it when showLossSize is off. */
  lossSizeLabel(i18n) {
    return textOf(i18n, POSITION_TEXT.lossSize, {
      loss: localizeNumberText(formatMoney(this.dollarLoss()), i18n),
      size: localizeNumberText(formatQty(this.positionSize()), i18n)
    });
  }
  /** `Target +x.xx%`, with the level price appended when showPrices is on. */
  targetLabel(i18n) {
    const p = this.prices();
    const percent = localizeNumberText(this.rewardPct().toFixed(2), i18n);
    if (this.showPrices && p) return textOf(i18n, POSITION_TEXT.targetAt, { percent, price: localizeNumberText(formatPrice2(p.target), i18n) });
    return textOf(i18n, POSITION_TEXT.target, { percent });
  }
  /** `Stop −x.xx%`, with the level price appended when showPrices is on. */
  stopLabel(i18n) {
    const p = this.prices();
    const percent = localizeNumberText(this.riskPct().toFixed(2), i18n);
    if (this.showPrices && p) return textOf(i18n, POSITION_TEXT.stopAt, { percent, price: localizeNumberText(formatPrice2(p.stop), i18n) });
    return textOf(i18n, POSITION_TEXT.stop, { percent });
  }
  // ── stop/target input units (the gear panel's Price / Points dropdowns) ──
  /** The stop or target expressed in the given unit: the absolute price, or the distance from
   *  the entry in price points. */
  levelDisplayValue(level, mode) {
    const p = this.prices();
    if (!p) return 0;
    const price = level === "stop" ? p.stop : p.target;
    const shown = priceInUnit(price, p.entry, mode);
    return mode === "price" ? shown : Math.abs(shown);
  }
  /** The absolute price a typed value in the given unit resolves to. Points measure the
   *  distance from the entry; the level keeps its current side (target defaults to the profit
   *  side, stop to the loss side, when it sits exactly on the entry). */
  levelPriceFromDisplay(level, mode, value) {
    const p = this.prices();
    if (!p || mode === "price") return value;
    const current = level === "stop" ? p.stop : p.target;
    let side = Math.sign(current - p.entry);
    if (side === 0) side = (level === "target" ? 1 : -1) * (this.direction === "long" ? 1 : -1);
    return priceFromUnit(side * Math.abs(value), p.entry, "points");
  }
  box(proj) {
    const pts = this.handlePoints(proj);
    if (pts.length < 3) return null;
    const xs = pts.map((p) => p[0]);
    return { x1: Math.min(...xs), x2: Math.max(...xs), ey: pts[0][1], sy: pts[1][1], ty: pts[2][1] };
  }
  /** Pixel layout for the painter: the box x-range + each level's y. */
  layout(proj) {
    return this.box(proj);
  }
  hitTest(px, py, proj, tol) {
    const b = this.box(proj);
    if (!b) return false;
    const top = Math.min(b.ey, b.sy, b.ty);
    const bot = Math.max(b.ey, b.sy, b.ty);
    return pointInBox(px, py, b.x1, top, b.x2, bot, tol);
  }
  handlePoints(proj) {
    const r = this.resolved();
    if (!r) return [];
    const pts = [];
    for (const a of r) {
      const y = proj.yOf(a.price, this.paneId);
      if (y == null) return [];
      pts.push([proj.xOf(a.time), y]);
    }
    return pts;
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const b = this.box(proj);
    if (!b) return null;
    const y = Math.min(b.ey, b.sy, b.ty);
    return { x: b.x1, y, w: b.x2 - b.x1, h: Math.max(b.ey, b.sy, b.ty) - y };
  }
  priceRange() {
    const r = this.resolved();
    if (!r) return null;
    const ps = r.map((a) => a.price);
    return { min: Math.min(...ps), max: Math.max(...ps) };
  }
  schema() {
    return {
      fields: [
        { path: "riskPercent", label: msg("drawing.position.riskPercent", "Risk %"), kind: "number", min: 0, max: 100, step: 0.1, group: "behavior" },
        { path: "accountBalance", label: msg("drawing.position.accountBalance", "Account balance"), kind: "number", min: 0, max: 1e12, step: 1, group: "behavior" },
        { path: "quantity", label: msg("drawing.position.quantity", "Position size"), kind: "number", group: "behavior" },
        { path: "direction", label: msg("drawing.position.direction", "Direction"), kind: "select", options: DIRECTION_OPTIONS, group: "behavior" },
        { path: "entryPrice", label: msg("drawing.position.entryPrice", "Entry price"), kind: "number", group: "behavior" },
        { path: "stopPrice", label: msg("drawing.position.stopPrice", "Stop price"), kind: "number", group: "behavior" },
        { path: "targetPrice", label: msg("drawing.position.targetPrice", "Target price"), kind: "number", group: "behavior" },
        { path: "showText", label: msg("drawing.position.showText", "Show text"), kind: "boolean", group: "behavior" },
        { path: "showHeader", label: msg("drawing.position.showHeader", "Show direction & ratio"), kind: "boolean", group: "behavior" },
        { path: "showLossSize", label: msg("drawing.position.showLossSize", "Show loss & size"), kind: "boolean", group: "behavior" },
        { path: "showTargetLabel", label: msg("drawing.position.showTargetLabel", "Show target label"), kind: "boolean", group: "behavior" },
        { path: "showStopLabel", label: msg("drawing.position.showStopLabel", "Show stop label"), kind: "boolean", group: "behavior" },
        { path: "showPrices", label: msg("drawing.position.showPrices", "Show level prices"), kind: "boolean", group: "behavior" },
        { path: "showProgress", label: msg("drawing.position.showProgress", "Show trade progress"), kind: "boolean", group: "behavior" },
        { path: "profitColor", label: msg("drawing.position.profitColor", "Profit zone"), kind: "color", group: "fill" },
        { path: "lossColor", label: msg("drawing.position.lossColor", "Loss zone"), kind: "color", group: "fill" },
        ...LINE_FIELDS.filter((f) => f.path !== "style.lineColor"),
        { path: "text.color", label: msg("drawing.position.textColor", "Text color"), kind: "color", group: "text" },
        { path: "text.size", label: msg("drawing.position.textSize", "Text size"), kind: "select", options: TEXT_SIZE_OPTIONS, group: "text" }
      ]
    };
  }
  writeProps() {
    return {
      riskPercent: this.riskPercent,
      accountBalance: this.accountBalance,
      showText: this.showText,
      showHeader: this.showHeader,
      showPrices: this.showPrices,
      showLossSize: this.showLossSize,
      showTargetLabel: this.showTargetLabel,
      showStopLabel: this.showStopLabel,
      profitColor: this.profitColor,
      lossColor: this.lossColor,
      showProgress: this.showProgress
    };
  }
  readProps(props) {
    if (typeof props.riskPercent === "number" && Number.isFinite(props.riskPercent)) {
      this.riskPercent = props.riskPercent;
    }
    if (typeof props.accountBalance === "number" && Number.isFinite(props.accountBalance)) {
      this.accountBalance = props.accountBalance;
    }
    if (typeof props.showText === "boolean") this.showText = props.showText;
    if (typeof props.showHeader === "boolean") this.showHeader = props.showHeader;
    if (typeof props.showPrices === "boolean") this.showPrices = props.showPrices;
    if (typeof props.showLossSize === "boolean") this.showLossSize = props.showLossSize;
    if (typeof props.showTargetLabel === "boolean") this.showTargetLabel = props.showTargetLabel;
    if (typeof props.showStopLabel === "boolean") this.showStopLabel = props.showStopLabel;
    if (typeof props.profitColor === "string") this.profitColor = props.profitColor;
    if (typeof props.lossColor === "string") this.lossColor = props.lossColor;
    if (typeof props.showProgress === "boolean") this.showProgress = props.showProgress;
  }
};
/** Default reward:risk used to derive the stop from the placed (or default) target. */
_PositionTool.DEFAULT_RR = 2;
/** Below this vertical drag (media px) a placement is treated as a bare click → default box. */
_PositionTool.MIN_DRAG_PX = 6;
_PositionTool.DEFAULT_RISK_PX = 64;
_PositionTool.DEFAULT_WIDTH_PX = 150;
_PositionTool.MIN_WIDTH_PX = 48;
_PositionTool.DEFAULT_RISK_PERCENT = 1;
_PositionTool.DEFAULT_ACCOUNT_BALANCE = 1e4;
_PositionTool.DEFAULT_PROFIT_COLOR = palette.VALID;
_PositionTool.DEFAULT_LOSS_COLOR = palette.INVALID;
var PositionTool = _PositionTool;
function formatMoney(n) {
  if (!Number.isFinite(n)) return "0";
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}
function formatQty(n) {
  if (!Number.isFinite(n) || n === 0) return "0";
  if (n >= 100) return n.toFixed(2);
  if (n >= 1) return n.toFixed(4).replace(/\.?0+$/, "");
  return n.toPrecision(4).replace(/\.?0+$/, "");
}
function formatPrice2(n) {
  if (!Number.isFinite(n)) return "0";
  if (Math.abs(n) >= 1) return n.toFixed(2);
  return n.toPrecision(4).replace(/\.?0+$/, "");
}

// src/core/drawings/types/Magnifier.ts
var MAGNIFIER_TIMEFRAME_OPTIONS = [
  { value: "auto", label: msg("drawing.magnifier.option.auto", "Auto"), ms: 0 },
  { value: "1", label: msg("drawing.magnifier.option.n1", "1m"), ms: 6e4 },
  { value: "5", label: msg("drawing.magnifier.option.n5", "5m"), ms: 3e5 },
  { value: "15", label: msg("drawing.magnifier.option.n15", "15m"), ms: 9e5 },
  { value: "30", label: msg("drawing.magnifier.option.n30", "30m"), ms: 18e5 },
  { value: "60", label: msg("drawing.magnifier.option.n60", "1h"), ms: 36e5 },
  { value: "240", label: msg("drawing.magnifier.option.n240", "4h"), ms: 144e5 },
  { value: "D", label: msg("drawing.magnifier.option.d", "1D"), ms: 864e5 }
];
function defaultMagnifierStyle() {
  return { timeframe: "auto", upColor: "", downColor: "" };
}
var Magnifier = class extends Drawing {
  constructor(init) {
    super(init);
    this.type = "magnifier";
    /** Pixel rect of the timeframe chip as painted last frame, caret included — the chip is
     *  an interactive dropdown trigger, so the interaction layer needs the exact rect the
     *  painter measured. Renderer-transient: never serialized, null while unpainted. */
    this.chipRect = null;
    if (!this.magnifier) this.magnifier = defaultMagnifierStyle();
  }
  anchorSchema() {
    return { min: 2, max: 2, slots: [{ role: "c1", free: "both" }, { role: "c2", free: "both" }] };
  }
  placementMode() {
    return "drag";
  }
  /** The pixel rectangle between the two corner anchors (painter + hit-test share it). */
  rect(proj) {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    const ya = proj.yOf(a.price, this.paneId);
    const yb = proj.yOf(b.price, this.paneId);
    if (ya == null || yb == null) return null;
    return { x1: proj.xOf(a.time), y1: ya, x2: proj.xOf(b.time), y2: yb };
  }
  hitTest(px, py, proj, tol) {
    const r = this.rect(proj);
    if (!r) return false;
    if (pointInBox(px, py, r.x1, r.y1, r.x2, r.y2)) return true;
    const edges = [
      [r.x1, r.y1, r.x2, r.y1],
      [r.x2, r.y1, r.x2, r.y2],
      [r.x2, r.y2, r.x1, r.y2],
      [r.x1, r.y2, r.x1, r.y1]
    ];
    return edges.some((e) => distToSegment(px, py, e[0], e[1], e[2], e[3]) <= tol);
  }
  handlePoints(proj) {
    const r = this.rect(proj);
    return r ? [[r.x1, r.y1], [r.x2, r.y2]] : [];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  bounds(proj) {
    const r = this.rect(proj);
    if (!r) return null;
    return { x: Math.min(r.x1, r.x2), y: Math.min(r.y1, r.y2), w: Math.abs(r.x2 - r.x1), h: Math.abs(r.y2 - r.y1) };
  }
  priceRange() {
    const a = this.anchors[0];
    const b = this.anchors[1];
    if (!a || !b) return null;
    return { min: Math.min(a.price, b.price), max: Math.max(a.price, b.price) };
  }
  schema() {
    return {
      fields: [
        {
          path: "magnifier.timeframe",
          label: msg("drawing.magnifier.magnifierTimeframe", "Timeframe"),
          kind: "select",
          options: MAGNIFIER_TIMEFRAME_OPTIONS,
          group: "behavior"
        },
        ...BORDER_FIELDS,
        { path: "magnifier.upColor", label: msg("drawing.magnifier.magnifierUpColor", "Up candles"), kind: "color", group: "fill" },
        { path: "magnifier.downColor", label: msg("drawing.magnifier.magnifierDownColor", "Down candles"), kind: "color", group: "fill" }
      ]
    };
  }
  writeProps() {
    return { ...this.magnifier };
  }
  readProps(props) {
    this.magnifier = { ...defaultMagnifierStyle(), ...props };
  }
};

// src/core/drawings/priceAction.ts
var GAP_REACH = 3;
function nearestBarIndex(bars, time) {
  if (bars.length === 0) return -1;
  let lo = 0;
  let hi = bars.length - 1;
  while (lo < hi) {
    const mid = lo + hi >> 1;
    if (bars[mid].time < time) lo = mid + 1;
    else hi = mid;
  }
  if (lo > 0 && Math.abs(bars[lo - 1].time - time) <= Math.abs(bars[lo].time - time)) return lo - 1;
  return lo;
}
function gapAt(bars, i) {
  const prev2 = bars[i - 1];
  const next = bars[i + 1];
  if (!prev2 || !next || !bars[i]) return null;
  if (next.low > prev2.high) return { bull: true, top: next.low, bottom: prev2.high };
  if (next.high < prev2.low) return { bull: false, top: prev2.low, bottom: next.high };
  return null;
}
function nearestGap(bars, i) {
  for (let k = 0; k <= GAP_REACH; k += 1) {
    for (const j of k === 0 ? [i] : [i - k, i + k]) {
      const g = gapAt(bars, j);
      if (g) return { index: j, ...g };
    }
  }
  return null;
}
function gapState(bars, i) {
  const g = nearestGap(bars, i);
  if (!g) return null;
  const { index, bull, top, bottom } = g;
  const mid = (top + bottom) / 2;
  let tested = null;
  let half = null;
  let filled = null;
  let inverted = null;
  for (let j = index + 2; j < bars.length && inverted === null; j += 1) {
    const b = bars[j];
    const reach = bull ? b.low : b.high;
    const into = (v) => bull ? reach <= v : reach >= v;
    if (tested === null && into(bull ? top : bottom)) tested = j;
    if (half === null && into(mid)) half = j;
    if (filled === null && into(bull ? bottom : top)) filled = j;
    if (filled !== null && (bull ? b.close < bottom : b.close > top)) inverted = j;
  }
  return { index, bull, top, bottom, mid, tested, half, filled, inverted };
}
function blockState(bars, i, range) {
  const c = bars[i];
  if (!c) return null;
  const bull = c.close < c.open;
  const top = range === "body" ? Math.max(c.open, c.close) : c.high;
  const bottom = range === "body" ? Math.min(c.open, c.close) : c.low;
  const mid = (top + bottom) / 2;
  let left = false;
  let tested = null;
  let half = null;
  let broken = null;
  let leftAfterBreak = false;
  let retest = null;
  for (let j = i + 1; j < bars.length && retest === null; j += 1) {
    const b = bars[j];
    if (broken === null) {
      if (!left) left = bull ? b.low > top : b.high < bottom;
      else {
        if (tested === null && (bull ? b.low <= top : b.high >= bottom)) tested = j;
        if (half === null && (bull ? b.low <= mid : b.high >= mid)) half = j;
      }
      if (bull ? b.close < bottom : b.close > top) broken = j;
    } else if (!leftAfterBreak) leftAfterBreak = bull ? b.high < bottom : b.low > top;
    else if (bull ? b.high >= bottom : b.low <= top) retest = j;
  }
  return { index: i, bull, top, bottom, mid, tested, half, broken, retest };
}
function liquidityState(bars, i, side) {
  const c = bars[i];
  if (!c) return null;
  const high = side === "high";
  const price = high ? c.high : c.low;
  let swept = null;
  let broken = null;
  for (let j = i + 1; j < bars.length && broken === null; j += 1) {
    const b = bars[j];
    if (high ? b.close > price : b.close < price) broken = j;
    else if (swept === null && (high ? b.high > price : b.low < price)) swept = j;
  }
  return { index: i, high, price, swept, broken };
}

// src/core/drawings/types/PriceActionZone.ts
var candlesSeen = /* @__PURE__ */ new WeakMap();
var PriceActionTool = class extends Drawing {
  anchorSchema() {
    return { min: 1, max: 1, slots: [{ role: "candle", free: "x" }] };
  }
  /** The chart's candles, and the one nearest the anchor. */
  candles(proj) {
    const a = this.anchors[0];
    if (!a) return null;
    let bars = candlesSeen.get(proj);
    if (!bars) {
      bars = proj.barsInRange?.(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY) ?? [];
      candlesSeen.set(proj, bars);
    }
    return bars.length > 0 ? { bars, at: nearestBarIndex(bars, a.time) } : null;
  }
  /** Half a candle's width at bar `i`, in pixels. */
  halfBar(proj, bars, i) {
    const a = bars[Math.max(0, i - 1)];
    const b = bars[Math.min(bars.length - 1, Math.max(1, i))];
    if (!a || !b || a === b) return 3;
    return Math.max(1, Math.abs(proj.xOf(b.time) - proj.xOf(a.time)) / 2);
  }
  /** Pixel x for the right edge of a zone that stops at bar `end`, or runs on to the chart's edge. */
  rightEdge(proj, bars, end) {
    if (end === null) return Math.max(proj.width, proj.xOf(bars[bars.length - 1].time));
    return proj.xOf(bars[end].time) + this.halfBar(proj, bars, end);
  }
  /** The anchor itself, for a tool with nothing on the candles to hang its handle on. */
  anchorHandle(proj) {
    const a = this.anchors[0];
    const y = a ? proj.yOf(a.price, this.paneId) : null;
    return a && y != null ? [[proj.xOf(a.time), y]] : [];
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  priceRange() {
    return null;
  }
};
var PriceActionZone = class extends PriceActionTool {
  /** The zone's pixel layout, or null when the candles don't form one. */
  zone(proj) {
    const c = this.candles(proj);
    const f = c && this.formation(c.bars, c.at);
    if (!c || !f) return null;
    const yt = proj.yOf(f.top, this.paneId);
    const yb = proj.yOf(f.bottom, this.paneId);
    if (yt == null || yb == null) return null;
    const { bars } = c;
    const s = this.settings();
    const left = (i) => proj.xOf(bars[i].time) - this.halfBar(proj, bars, i);
    const yTop = Math.min(yt, yb);
    const yBottom = Math.max(yt, yb);
    const midY = proj.yOf(f.mid, this.paneId) ?? (yTop + yBottom) / 2;
    const flip = f.flip && { x1: left(f.flip.from), x2: this.rightEdge(proj, bars, f.flip.to), fill: f.bull ? s.downColor : s.upColor };
    const edge = s.extend === "tested" ? f.bull ? f.top : f.bottom : s.extend === "half" ? f.mid : f.bull ? f.bottom : f.top;
    const edgeY = proj.yOf(edge, this.paneId);
    return {
      x1: left(f.start),
      x2: this.rightEdge(proj, bars, f.end),
      yTop,
      yBottom,
      fill: f.bull ? s.upColor : s.downColor,
      border: s.border,
      midY: s.midline ? midY : null,
      faded: f.end !== null && s.fade && !flip,
      marker: f.end !== null && !flip && edgeY != null ? { x: proj.xOf(bars[f.end].time), y: edgeY } : null,
      flip,
      handle: [proj.xOf(bars[f.index].time), midY]
    };
  }
  hitTest(px, py, proj, tol) {
    const z = this.zone(proj);
    if (!z) {
      const a = this.anchors[0];
      return a != null && Math.abs(px - proj.xOf(a.time)) <= tol;
    }
    const inY = py >= z.yTop - tol && py <= z.yBottom + tol;
    if (inY && px >= z.x1 - tol && px <= z.x2 + tol) return true;
    return z.flip != null && inY && px >= z.flip.x1 - tol && px <= z.flip.x2 + tol;
  }
  handlePoints(proj) {
    const z = this.zone(proj);
    return z ? [z.handle] : this.anchorHandle(proj);
  }
  bounds(proj) {
    const z = this.zone(proj);
    if (!z) return null;
    const right = Math.min(proj.width, z.flip ? z.flip.x2 : z.x2);
    return { x: z.x1, y: z.yTop, w: Math.max(1, right - z.x1), h: Math.max(1, z.yBottom - z.yTop) };
  }
};

// src/core/drawings/types/FairValueGap.ts
var EXTEND_OPTIONS = [
  { value: "tested", label: msg("drawing.fairvaluegap.option.tested", "Until tested") },
  { value: "half", label: msg("drawing.fairvaluegap.option.half", "Until 50%") },
  { value: "filled", label: msg("drawing.fairvaluegap.option.filled", "Until filled") },
  { value: "always", label: msg("drawing.fairvaluegap.option.always", "Always") }
];
function defaults4() {
  return { extend: "filled", upColor: `${palette.BULLISH}33`, downColor: `${palette.BEARISH}33`, midline: true, border: false, fade: true, inverse: false };
}
var FairValueGap = class extends PriceActionZone {
  constructor(init) {
    super(init);
    this.type = "fairvaluegap";
    if (!this.gap) this.gap = defaults4();
  }
  settings() {
    return this.gap;
  }
  formation(bars, at) {
    const s = gapState(bars, at);
    if (!s) return null;
    const { extend, inverse } = this.gap;
    const flip = inverse && extend === "filled" && s.inverted !== null ? { from: s.inverted, to: null } : null;
    return { ...s, start: s.index - 1, end: extend === "always" ? null : s[extend], flip };
  }
  schema() {
    return {
      fields: [
        { path: "gap.extend", label: msg("drawing.fairvaluegap.gapExtend", "Extend right"), kind: "select", options: EXTEND_OPTIONS, group: "behavior" },
        { path: "gap.upColor", label: msg("drawing.fairvaluegap.gapUpColor", "Bullish"), kind: "color", group: "fill" },
        { path: "gap.downColor", label: msg("drawing.fairvaluegap.gapDownColor", "Bearish"), kind: "color", group: "fill" },
        { path: "gap.midline", label: msg("drawing.fairvaluegap.gapMidline", "Midline"), kind: "boolean", group: "line" },
        { path: "gap.border", label: msg("drawing.fairvaluegap.gapBorder", "Border"), kind: "boolean", group: "line" },
        { path: "gap.fade", label: msg("drawing.fairvaluegap.gapFade", "Fade at end"), kind: "boolean", group: "behavior", when: { path: "gap.extend", in: ["tested", "half", "filled"] } },
        { path: "gap.inverse", label: msg("drawing.fairvaluegap.gapInverse", "Flip on close"), kind: "boolean", group: "behavior", when: { path: "gap.extend", in: ["filled"] } }
      ]
    };
  }
  writeProps() {
    return { ...this.gap };
  }
  readProps(props) {
    const d = defaults4();
    const p = props;
    this.gap = {
      extend: EXTEND_OPTIONS.some((o) => o.value === p.extend) ? p.extend : d.extend,
      upColor: typeof p.upColor === "string" ? p.upColor : d.upColor,
      downColor: typeof p.downColor === "string" ? p.downColor : d.downColor,
      midline: typeof p.midline === "boolean" ? p.midline : d.midline,
      border: typeof p.border === "boolean" ? p.border : d.border,
      fade: typeof p.fade === "boolean" ? p.fade : d.fade,
      inverse: typeof p.inverse === "boolean" ? p.inverse : d.inverse
    };
  }
};

// src/core/drawings/types/OrderBlock.ts
var RANGE_OPTIONS = [
  { value: "body", label: msg("drawing.orderblock.option.body", "Body") },
  { value: "wick", label: msg("drawing.orderblock.option.wick", "Full range") }
];
var EXTEND_OPTIONS2 = [
  { value: "tested", label: msg("drawing.orderblock.option.tested", "Until tested") },
  { value: "half", label: msg("drawing.orderblock.option.half", "Until 50%") },
  { value: "broken", label: msg("drawing.orderblock.option.broken", "Until broken") },
  { value: "always", label: msg("drawing.orderblock.option.always", "Always") }
];
function defaults5() {
  return { range: "body", extend: "broken", upColor: `${palette.BULLISH}29`, downColor: `${palette.BEARISH}29`, midline: true, border: true, fade: true, breaker: true };
}
var OrderBlock = class extends PriceActionZone {
  constructor(init) {
    super(init);
    this.type = "orderblock";
    if (!this.block) this.block = defaults5();
  }
  settings() {
    return this.block;
  }
  formation(bars, at) {
    const s = blockState(bars, at, this.block.range);
    if (!s) return null;
    const { extend, breaker } = this.block;
    const flip = breaker && extend === "broken" && s.broken !== null ? { from: s.broken, to: s.retest } : null;
    return { ...s, start: s.index, end: extend === "always" ? null : s[extend], flip };
  }
  schema() {
    return {
      fields: [
        { path: "block.range", label: msg("drawing.orderblock.blockRange", "Zone"), kind: "select", options: RANGE_OPTIONS, group: "behavior" },
        { path: "block.extend", label: msg("drawing.orderblock.blockExtend", "Extend right"), kind: "select", options: EXTEND_OPTIONS2, group: "behavior" },
        { path: "block.upColor", label: msg("drawing.orderblock.blockUpColor", "Bullish"), kind: "color", group: "fill" },
        { path: "block.downColor", label: msg("drawing.orderblock.blockDownColor", "Bearish"), kind: "color", group: "fill" },
        { path: "block.midline", label: msg("drawing.orderblock.blockMidline", "Midline"), kind: "boolean", group: "line" },
        { path: "block.border", label: msg("drawing.orderblock.blockBorder", "Border"), kind: "boolean", group: "line" },
        { path: "block.fade", label: msg("drawing.orderblock.blockFade", "Fade at end"), kind: "boolean", group: "behavior", when: { path: "block.extend", in: ["tested", "half", "broken"] } },
        { path: "block.breaker", label: msg("drawing.orderblock.blockBreaker", "Breaker"), kind: "boolean", group: "behavior", when: { path: "block.extend", in: ["broken"] } }
      ]
    };
  }
  writeProps() {
    return { ...this.block };
  }
  readProps(props) {
    const d = defaults5();
    const p = props;
    this.block = {
      range: p.range === "body" || p.range === "wick" ? p.range : d.range,
      extend: EXTEND_OPTIONS2.some((o) => o.value === p.extend) ? p.extend : d.extend,
      upColor: typeof p.upColor === "string" ? p.upColor : d.upColor,
      downColor: typeof p.downColor === "string" ? p.downColor : d.downColor,
      midline: typeof p.midline === "boolean" ? p.midline : d.midline,
      border: typeof p.border === "boolean" ? p.border : d.border,
      fade: typeof p.fade === "boolean" ? p.fade : d.fade,
      breaker: typeof p.breaker === "boolean" ? p.breaker : d.breaker
    };
  }
};

// src/core/drawings/types/Liquidity.ts
var EXTEND_OPTIONS3 = [
  { value: "swept", label: msg("drawing.liquidity.option.swept", "Until swept") },
  { value: "broken", label: msg("drawing.liquidity.option.broken", "Until broken") },
  { value: "always", label: msg("drawing.liquidity.option.always", "Always") }
];
function defaults6() {
  return { extend: "swept", markSweep: true };
}
var Liquidity = class extends PriceActionTool {
  constructor(init) {
    super(init);
    this.type = "liquidity";
    if (!this.liq) this.liq = defaults6();
  }
  anchorSchema() {
    return { min: 1, max: 1, slots: [{ role: "candle", free: "both" }] };
  }
  state(proj) {
    const c = this.candles(proj);
    const a = this.anchors[0];
    if (!c || !a) return null;
    const bar = c.bars[c.at];
    return liquidityState(c.bars, c.at, a.price >= (bar.high + bar.low) / 2 ? "high" : "low");
  }
  line(proj) {
    const c = this.candles(proj);
    const s = this.state(proj);
    if (!c || !s) return null;
    const y = proj.yOf(s.price, this.paneId);
    if (y == null) return null;
    const { bars } = c;
    const { extend, markSweep } = this.liq;
    const end = extend === "always" ? null : extend === "broken" ? s.broken : s.swept ?? s.broken;
    const x1 = proj.xOf(bars[s.index].time);
    let sweep = null;
    if (markSweep && s.swept !== null && (end === null || s.swept <= end)) {
      const b = bars[s.swept];
      const wick = proj.yOf(s.high ? b.high : b.low, this.paneId);
      if (wick != null) sweep = { x: proj.xOf(b.time), y: wick + (s.high ? -9 : 9) };
    }
    return { x1, x2: this.rightEdge(proj, bars, end), y, sweep, handle: [x1, y] };
  }
  hitTest(px, py, proj, tol) {
    const l = this.line(proj);
    return l != null && px >= l.x1 - tol && px <= l.x2 + tol && Math.abs(py - l.y) <= tol;
  }
  handlePoints(proj) {
    const l = this.line(proj);
    return l ? [l.handle] : this.anchorHandle(proj);
  }
  bounds(proj) {
    const l = this.line(proj);
    if (!l) return null;
    return { x: l.x1, y: l.y - 4, w: Math.max(1, Math.min(proj.width, l.x2) - l.x1), h: 8 };
  }
  schema() {
    return {
      fields: [
        ...LINE_FIELDS,
        { path: "liq.extend", label: msg("drawing.liquidity.liqExtend", "Extend right"), kind: "select", options: EXTEND_OPTIONS3, group: "behavior" },
        { path: "liq.markSweep", label: msg("drawing.liquidity.liqMarkSweep", "Mark sweep"), kind: "boolean", group: "behavior" }
      ]
    };
  }
  writeProps() {
    return { ...this.liq };
  }
  readProps(props) {
    const d = defaults6();
    const p = props;
    this.liq = {
      extend: EXTEND_OPTIONS3.some((o) => o.value === p.extend) ? p.extend : d.extend,
      markSweep: typeof p.markSweep === "boolean" ? p.markSweep : d.markSweep
    };
  }
};

// src/core/drawings/types/UnknownDrawing.ts
var UnknownDrawing = class extends Drawing {
  constructor(init) {
    super(init);
    this.type = init.type ?? "unknown";
  }
  anchorSchema() {
    return { min: 0, max: this.anchors.length, slots: [] };
  }
  hitTest(px, py, proj, tol) {
    const pts = this.handlePoints(proj);
    if (pts.length === 1) return Math.hypot(px - pts[0][0], py - pts[0][1]) <= tol + 4;
    return distToPolyline(px, py, pts) <= tol;
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  handlePoints(proj) {
    const out = [];
    for (const a of this.anchors) {
      const y = proj.yOf(a.price, this.paneId);
      if (y == null) return [];
      out.push([proj.xOf(a.time), y]);
    }
    return out;
  }
  bounds(proj) {
    const pts = this.handlePoints(proj);
    if (pts.length === 0) return null;
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
  priceRange() {
    return null;
  }
  schema() {
    return { fields: [] };
  }
  shapes(ctx) {
    const stroke = { color: ctx.theme.text, width: 1, dash: "dashed" };
    if (ctx.points.length === 1) return [{ kind: "marker", at: ctx.points[0], shape: "diamond", size: 9, stroke, fill: null, opacity: 0.7 }];
    return [{ kind: "path", points: ctx.points, stroke, opacity: 0.7 }];
  }
  writeProps() {
    return this.saved;
  }
  readProps(props) {
    this.saved = props;
  }
};

// src/core/drawings/registry.ts
var REGISTRY2 = /* @__PURE__ */ new Map();
var GROUPS = /* @__PURE__ */ new Map();
var listeners = /* @__PURE__ */ new Set();
function changed() {
  for (const cb of [...listeners]) cb();
}
function onDrawingTypesChange(cb) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
function registerDrawingType(meta) {
  REGISTRY2.set(meta.type, meta);
  changed();
}
function unregisterDrawingType(type) {
  const ok = REGISTRY2.delete(type);
  if (ok) changed();
  return ok;
}
function registerDrawingGroup(meta) {
  GROUPS.set(meta.id, meta);
  changed();
}
function unregisterDrawingGroup(id) {
  const ok = GROUPS.delete(id);
  if (ok) changed();
  return ok;
}
function resolved2(meta, i18n) {
  if (typeof meta.label === "string" && (meta.placementHint === void 0 || typeof meta.placementHint === "string")) return meta;
  const out = { ...meta, label: textOf(i18n, meta.label), placementHint: void 0 };
  if (meta.placementHint !== void 0) out.placementHint = textOf(i18n, meta.placementHint);
  else delete out.placementHint;
  return out;
}
function getDrawingType(type, i18n) {
  const meta = REGISTRY2.get(type);
  return meta ? resolved2(meta, i18n) : void 0;
}
function drawingTypes(i18n) {
  return [...REGISTRY2.values()].map((meta) => resolved2(meta, i18n));
}
function drawingTypeEntry(type) {
  return REGISTRY2.get(type);
}
function createDrawing(type, init) {
  const meta = REGISTRY2.get(type);
  if (!meta) return null;
  const style = { ...meta.defaultStyle, ...init.style ?? {} };
  return meta.create({ ...init, style });
}
function deserializeDrawing(doc) {
  const meta = REGISTRY2.get(doc.type);
  return meta ? meta.create(doc) : null;
}
function reviveDrawing(doc) {
  return deserializeDrawing(doc) ?? new UnknownDrawing(doc);
}
var BUILTIN = /* @__PURE__ */ new Set();
function isBuiltinDrawingType(type) {
  return BUILTIN.has(type);
}
var LINE_ICON = icons.svg24('<line x1="4" y1="19" x2="20" y2="5"/>');
var HLINE_ICON = icons.svg24('<line x1="3" y1="12" x2="21" y2="12"/>');
registerDrawingType({
  type: "trendline",
  group: "lines",
  label: msg("drawing.trendline.label", "Trend Line"),
  icon: LINE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new TrendLine(init)
});
registerDrawingType({
  type: "hline",
  group: "lines",
  label: msg("drawing.hline.label", "Horizontal Line"),
  icon: HLINE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "dashed" },
  create: (init) => new HorizontalLine(init)
});
var RAY_ICON = icons.svg24('<line x1="3" y1="20" x2="21" y2="6"/><circle cx="3" cy="20" r="1.6" fill="currentColor"/>');
var BOX_ICON = icons.svg24('<rect x="4" y="6" width="16" height="12" rx="1"/>');
var TEXT_ICON = icons.svg24('<path d="M5 6h14M12 6v13"/>');
registerDrawingType({
  type: "ray",
  group: "lines",
  label: msg("drawing.ray.label", "Ray"),
  icon: RAY_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new Ray(init)
});
var EXTLINE_ICON = icons.svg24('<path d="M5 19 19 5"/><path d="M5 19 8.5 19M5 19 5 15.5"/><path d="M19 5 15.5 5M19 5 19 8.5"/>');
var VLINE_ICON = icons.svg24('<line x1="12" y1="3" x2="12" y2="21"/>');
var HRAY_ICON = icons.svg24('<line x1="5" y1="12" x2="21" y2="12"/><circle cx="5" cy="12" r="1.6" fill="currentColor"/>');
var CROSSLINE_ICON = icons.svg24('<line x1="3" y1="12" x2="21" y2="12"/><line x1="12" y1="3" x2="12" y2="21"/>');
var INFOLINE_ICON = icons.svg24('<path d="M4 20 20 4"/><rect x="9" y="9" width="9" height="6" rx="1"/>');
var TRENDANGLE_ICON = icons.svg24('<path d="M4 20 20 6"/><path d="M4 20 15 20"/><path d="M11 20a7 7 0 0 0-2-4.9"/>');
registerDrawingType({
  type: "extendedline",
  group: "lines",
  label: msg("drawing.extendedline.label", "Extended Line"),
  icon: EXTLINE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new ExtendedLine(init)
});
registerDrawingType({
  type: "vline",
  group: "lines",
  label: msg("drawing.vline.label", "Vertical Line"),
  icon: VLINE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new VerticalLine(init)
});
registerDrawingType({
  type: "hray",
  group: "lines",
  label: msg("drawing.hray.label", "Horizontal Ray"),
  icon: HRAY_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new HorizontalRay(init)
});
registerDrawingType({
  type: "crossline",
  group: "lines",
  label: msg("drawing.crossline.label", "Cross Line"),
  icon: CROSSLINE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new CrossLine(init)
});
registerDrawingType({
  type: "infoline",
  group: "lines",
  label: msg("drawing.infoline.label", "Info Line"),
  icon: INFOLINE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new InfoLine(init)
});
registerDrawingType({
  type: "trendangle",
  group: "lines",
  label: msg("drawing.trendangle.label", "Trend Angle"),
  icon: TRENDANGLE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new TrendAngle(init)
});
registerDrawingType({
  type: "box",
  group: "shapes",
  label: msg("drawing.box.label", "Rectangle"),
  icon: BOX_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid", fillColor: `${DEFAULT_DRAWING_COLOR}26` },
  create: (init) => new Box(init)
});
registerDrawingType({
  type: "text",
  group: "annotations",
  label: msg("drawing.text.label", "Text"),
  icon: TEXT_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new TextLabel(init)
});
var CALLOUT_ICON = icons.svg24('<path d="M5 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-5 5v-5H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/>');
registerDrawingType({
  type: "callout",
  group: "annotations",
  label: msg("drawing.callout.label", "Callout"),
  icon: CALLOUT_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid", fillColor: `${DEFAULT_DRAWING_COLOR}d9` },
  create: (init) => new Callout(init)
});
var NOTE_ICON = icons.svg24('<path d="M5 4h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-7l-4 4v-4H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z"/><path d="M8 8.5h8M8 12h5"/>');
var PRICE_NOTE_ICON = icons.svg24('<rect x="10" y="4.5" width="11" height="8" rx="1.5"/><path d="M10 8.5 4 16"/><circle cx="3.5" cy="16.5" r="1.6" fill="currentColor" stroke="none"/>');
var COMMENT_ICON = icons.svg24('<path d="M5 4.5h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-7l-4 4v-4H5a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Z"/>');
var PRICE_LABEL_ICON = icons.svg24('<path d="M3 12 7 8h12a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H7Z"/><path d="M10.5 12.5h6" stroke-width="1.4"/>');
var SIGNPOST_ICON = icons.svg24('<path d="M12 11.5V21"/><rect x="5" y="4" width="14" height="7" rx="1"/><path d="M9 7.5h6"/>');
registerDrawingType({
  type: "note",
  group: "annotations",
  label: msg("drawing.note.label", "Note"),
  icon: NOTE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid", fillColor: `${DEFAULT_DRAWING_COLOR}d9` },
  create: (init) => new Note(init)
});
registerDrawingType({
  type: "pricenote",
  group: "annotations",
  label: msg("drawing.pricenote.label", "Price Note"),
  icon: PRICE_NOTE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid", fillColor: `${DEFAULT_DRAWING_COLOR}d9` },
  create: (init) => new PriceNote(init)
});
registerDrawingType({
  type: "comment",
  group: "annotations",
  label: msg("drawing.comment.label", "Comment"),
  icon: COMMENT_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid", fillColor: `${DEFAULT_DRAWING_COLOR}d9` },
  create: (init) => new Comment(init)
});
registerDrawingType({
  type: "pricelabel",
  group: "annotations",
  label: msg("drawing.pricelabel.label", "Price Label"),
  icon: PRICE_LABEL_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid", fillColor: `${DEFAULT_DRAWING_COLOR}d9` },
  create: (init) => new PriceLabel(init)
});
registerDrawingType({
  type: "signpost",
  group: "annotations",
  label: msg("drawing.signpost.label", "Signpost"),
  icon: SIGNPOST_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid", fillColor: `${DEFAULT_DRAWING_COLOR}d9` },
  create: (init) => new Signpost(init)
});
var PARALLEL_ICON = icons.svg24('<line x1="3" y1="16" x2="21" y2="8"/><line x1="3" y1="21" x2="21" y2="13"/>');
var DISJOINT_ICON = icons.svg24('<line x1="3" y1="7" x2="21" y2="10"/><line x1="3" y1="18" x2="21" y2="14"/>');
var PITCHFORK_ICON = icons.svg24('<circle cx="4" cy="12" r="1.6" fill="currentColor"/><line x1="4" y1="12" x2="10" y2="12"/><line x1="10" y1="6" x2="10" y2="18"/><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/>');
registerDrawingType({
  type: "parallelchannel",
  group: "channels",
  label: msg("drawing.parallelchannel.label", "Parallel Channel"),
  icon: PARALLEL_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid", fillColor: `${DEFAULT_DRAWING_COLOR}1a` },
  create: (init) => new ParallelChannel(init)
});
registerDrawingType({
  type: "disjointchannel",
  group: "channels",
  label: msg("drawing.disjointchannel.label", "Disjoint Channel"),
  icon: DISJOINT_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid", fillColor: `${DEFAULT_DRAWING_COLOR}1a` },
  create: (init) => new DisjointChannel(init)
});
var FLATTOP_ICON = icons.svg24('<line x1="3" y1="7" x2="21" y2="7"/><line x1="3" y1="18" x2="21" y2="11"/>');
registerDrawingType({
  type: "flattopbottom",
  group: "channels",
  label: msg("drawing.flattopbottom.label", "Flat Top/Bottom"),
  icon: FLATTOP_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid", fillColor: `${DEFAULT_DRAWING_COLOR}1a` },
  create: (init) => new FlatTopBottom(init)
});
var REGRESSION_ICON = icons.svg24('<line x1="3" y1="8" x2="21" y2="4"/><line x1="3" y1="16" x2="21" y2="12"/><line x1="3" y1="12" x2="21" y2="8" stroke-dasharray="3 3"/>');
registerDrawingType({
  type: "regressionchannel",
  group: "channels",
  label: msg("drawing.regressionchannel.label", "Linear Regression"),
  icon: REGRESSION_ICON,
  defaultStyle: { lineColor: palette.NEUTRAL, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new RegressionChannel(init)
});
registerDrawingType({
  type: "pitchfork",
  group: "pitchforks",
  label: msg("drawing.pitchfork.label", "Pitchfork"),
  icon: PITCHFORK_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new Pitchfork(init)
});
var SCHIFF_ICON = icons.svg24('<circle cx="4" cy="8" r="1.6" fill="currentColor"/><line x1="4" y1="8" x2="10" y2="12"/><line x1="10" y1="6" x2="10" y2="18"/><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/>');
var MODSCHIFF_ICON = icons.svg24('<circle cx="6" cy="9" r="1.6" fill="currentColor"/><line x1="6" y1="9" x2="10" y2="12"/><line x1="10" y1="6" x2="10" y2="18"/><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/>');
var INSIDE_ICON = icons.svg24('<line x1="4" y1="12" x2="10" y2="12"/><line x1="10" y1="8" x2="10" y2="16"/><line x1="10" y1="8" x2="21" y2="8"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="16" x2="21" y2="16"/>');
registerDrawingType({
  type: "schiffpitchfork",
  group: "pitchforks",
  label: msg("drawing.schiffpitchfork.label", "Schiff Pitchfork"),
  icon: SCHIFF_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new SchiffPitchfork(init)
});
registerDrawingType({
  type: "modifiedschiffpitchfork",
  group: "pitchforks",
  label: msg("drawing.modifiedschiffpitchfork.label", "Modified Schiff Pitchfork"),
  icon: MODSCHIFF_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new ModifiedSchiffPitchfork(init)
});
registerDrawingType({
  type: "insidepitchfork",
  group: "pitchforks",
  label: msg("drawing.insidepitchfork.label", "Inside Pitchfork"),
  icon: INSIDE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new InsidePitchfork(init)
});
var ARROW_ICON = icons.svg24('<path d="M7 7h10v10"/><path d="M7 17 17 7"/>');
var ELLIPSE_ICON = icons.svg24('<ellipse cx="12" cy="12" rx="9" ry="6"/>');
var TRIANGLE_ICON = icons.svg24('<path d="M12 4 20 19 4 19Z"/>');
registerDrawingType({
  type: "arrow",
  group: "shapes",
  label: msg("drawing.arrow.label", "Arrow"),
  icon: ARROW_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid", arrowRight: true },
  create: (init) => new Arrow(init)
});
registerDrawingType({
  type: "ellipse",
  group: "shapes",
  label: msg("drawing.ellipse.label", "Ellipse"),
  icon: ELLIPSE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid", fillColor: `${DEFAULT_DRAWING_COLOR}1a` },
  create: (init) => new Ellipse(init)
});
registerDrawingType({
  type: "triangle",
  group: "shapes",
  label: msg("drawing.triangle.label", "Triangle"),
  icon: TRIANGLE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid", fillColor: `${DEFAULT_DRAWING_COLOR}1a` },
  create: (init) => new Triangle(init)
});
var POLYLINE_ICON = icons.svg24('<polyline points="3 17 9 10 13 14 21 5"/>');
var FREEHAND_ICON = icons.svg24('<path d="M9.5 12 17 4.5a2.12 2.12 0 0 1 3 3L12.5 15"/><path d="M7 14a3 3 0 0 0-3 3c0 1.3-1.2 1.5-1.5 2 .8.9 2 1.5 3.5 1.5a3.5 3.5 0 0 0 3.5-3.5 3 3 0 0 0-2.5-3Z"/>');
var HIGHLIGHTER_ICON = icons.svg24('<path d="M9 11 15 5l4 4-6 6H9Z"/><path d="M9 15l-2 2"/><path d="M4 21h6"/>');
registerDrawingType({
  type: "polyline",
  group: "shapes",
  label: msg("drawing.polyline.label", "Polyline"),
  icon: POLYLINE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new Polyline(init)
});
registerDrawingType({
  type: "freehand",
  group: "shapes",
  label: msg("drawing.freehand.label", "Brush"),
  icon: FREEHAND_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  staysArmed: true,
  create: (init) => new Freehand(init)
});
registerDrawingType({
  type: "highlighter",
  group: "shapes",
  label: msg("drawing.highlighter.label", "Highlighter"),
  icon: HIGHLIGHTER_ICON,
  // A marker: wide + translucent by default (the alpha in the color is the highlight's see-through).
  defaultStyle: { lineColor: `${palette.MARKER}59`, lineWidth: 14, lineStyle: "solid" },
  staysArmed: true,
  create: (init) => new Highlighter(init)
});
var CIRCLE_ICON = icons.svg24('<circle cx="12" cy="12" r="8"/>');
var ROTRECT_ICON = icons.svg24('<path d="M5 14 9.5 5 19 10 14.5 19 Z"/>');
var PATH_ICON = icons.svg24('<path d="M4 19 9 11 13 14 17 8 20 4"/><path d="M17.2 5.5 20 4 19.4 7.1"/>');
var ARC_ICON = icons.svg24('<path d="M4 17a8 8 0 0 1 16 0"/><path d="M4 17 20 17"/>');
var CURVE_ICON = icons.svg24('<path d="M4 18Q12 1 20 14"/>');
var ARROW_UP_ICON = icons.svg24('<path d="M12 5 12 19"/><path d="M6 11 12 5 18 11"/>');
var ARROW_DOWN_ICON = icons.svg24('<path d="M12 5 12 19"/><path d="M6 13 12 19 18 13"/>');
registerDrawingType({
  type: "circle",
  group: "shapes",
  label: msg("drawing.circle.label", "Circle"),
  icon: CIRCLE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid", fillColor: `${DEFAULT_DRAWING_COLOR}1a` },
  create: (init) => new Circle(init)
});
registerDrawingType({
  type: "rotatedrect",
  group: "shapes",
  label: msg("drawing.rotatedrect.label", "Rotated Rectangle"),
  icon: ROTRECT_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid", fillColor: `${DEFAULT_DRAWING_COLOR}26` },
  create: (init) => new RotatedRect(init)
});
registerDrawingType({
  type: "path",
  group: "shapes",
  label: msg("drawing.path.label", "Path"),
  icon: PATH_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new Path(init)
});
registerDrawingType({
  type: "arc",
  group: "shapes",
  label: msg("drawing.arc.label", "Arc"),
  icon: ARC_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid", fillColor: `${DEFAULT_DRAWING_COLOR}26` },
  create: (init) => new Arc(init)
});
registerDrawingType({
  type: "curve",
  group: "shapes",
  label: msg("drawing.curve.label", "Curve"),
  icon: CURVE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new Curve(init)
});
registerDrawingType({
  type: "arrowmarkup",
  group: "shapes",
  label: msg("drawing.arrowmarkup.label", "Arrow Mark Up"),
  icon: ARROW_UP_ICON,
  defaultStyle: { lineColor: palette.BULLISH, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new ArrowMarkUp(init)
});
registerDrawingType({
  type: "arrowmarkdown",
  group: "shapes",
  label: msg("drawing.arrowmarkdown.label", "Arrow Mark Down"),
  icon: ARROW_DOWN_ICON,
  defaultStyle: { lineColor: palette.BEARISH, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new ArrowMarkDown(init)
});
var FLAG_MARK_ICON = icons.svg24('<path d="M6 21V4"/><path d="M6 5h11l-2.5 3.5L17 12H6" fill="currentColor" stroke="none"/>');
var ICON_STAMP_ICON = icons.svg24('<path d="m12 3 2.6 5.8 6.4.6-4.8 4.2 1.4 6.2L12 16.9 6.4 19.8 7.8 13.6 3 9.4l6.4-.6Z"/>');
registerDrawingType({
  type: "flagmark",
  group: "stamps",
  label: msg("drawing.flagmark.label", "Flag"),
  icon: FLAG_MARK_ICON,
  defaultStyle: { lineColor: palette.ACCENT, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new FlagMark(init)
});
registerDrawingType({
  type: "iconstamp",
  group: "stamps",
  label: msg("drawing.iconstamp.label", "Icon"),
  icon: ICON_STAMP_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new IconStamp(init)
});
var FIB_RETRACE_ICON = icons.svg24('<line x1="3" y1="5" x2="21" y2="5"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="3" y1="14" x2="21" y2="14"/><line x1="3" y1="19" x2="21" y2="19"/>');
var FIB_EXTEND_ICON = icons.svg24('<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="11" x2="21" y2="11"/><line x1="3" y1="15" x2="14" y2="15"/><line x1="3" y1="20" x2="14" y2="20"/>');
registerDrawingType({
  type: "fibretracement",
  group: "fibonacci",
  label: msg("drawing.fibretracement.label", "Fib Retracement"),
  icon: FIB_RETRACE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new FibRetracement(init)
});
registerDrawingType({
  type: "fibextension",
  group: "fibonacci",
  label: msg("drawing.fibextension.label", "Fib Extension"),
  icon: FIB_EXTEND_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new FibExtension(init)
});
var FIB_TREND_ICON = icons.svg24('<path d="M3 20 10 9l4 5"/><path d="M14 14h7M14 9h7M14 4h7"/>');
registerDrawingType({
  type: "fibextensiontrend",
  group: "fibonacci",
  label: msg("drawing.fibextensiontrend.label", "Trend-Based Fib Extension"),
  icon: FIB_TREND_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new FibExtensionTrend(init)
});
var FIB_FAN_ICON = icons.svg24('<path d="M4 20 20 5M4 20 21 11M4 20 21 17M4 20 20 20"/>');
var FIB_TZ_ICON = icons.svg24('<path d="M3 5v14M6 5v14M11 5v14M19 5v14"/>');
registerDrawingType({
  type: "fibfan",
  group: "fibonacci",
  label: msg("drawing.fibfan.label", "Fib Fan"),
  icon: FIB_FAN_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new FibFan(init)
});
registerDrawingType({
  type: "fibtimezones",
  group: "fibonacci",
  label: msg("drawing.fibtimezones.label", "Fib Time Zones"),
  icon: FIB_TZ_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "dashed" },
  create: (init) => new FibTimeZones(init)
});
var FIB_CHANNEL_ICON = icons.svg24('<path d="M3 18 18 9M5 21 20 12M6 13 21 4"/>');
var FIB_SPEEDFAN_ICON = icons.svg24('<path d="M4 4 20 20M4 4 20 12M4 4 12 20M4 4 20 4M4 4 4 20"/>');
var FIB_TRENDTIME_ICON = icons.svg24('<path d="M3 19 9 8M9 8 12 5v14M14 5v14M18 5v14M21 5v14"/>');
registerDrawingType({
  type: "fibchannel",
  group: "fibonacci",
  label: msg("drawing.fibchannel.label", "Fib Channel"),
  icon: FIB_CHANNEL_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new FibChannel(init)
});
registerDrawingType({
  type: "fibspeedfan",
  group: "fibonacci",
  label: msg("drawing.fibspeedfan.label", "Fib Speed Resistance Fan"),
  icon: FIB_SPEEDFAN_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new FibSpeedFan(init)
});
registerDrawingType({
  type: "trendfibtime",
  group: "fibonacci",
  label: msg("drawing.trendfibtime.label", "Trend-Based Fib Time"),
  icon: FIB_TRENDTIME_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "dashed" },
  create: (init) => new TrendFibTime(init)
});
var FIB_CIRCLES_ICON = icons.svg24('<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="10"/>');
var FIB_ARCS_ICON = icons.svg24('<path d="M8 20a4 4 0 0 1 8 0"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/><circle cx="12" cy="20" r="1.4" fill="currentColor" stroke="none"/>');
var FIB_WEDGE_ICON = icons.svg24('<path d="M4 20 20 16M4 20 14 4"/><path d="M11.8 18.1A8 8 0 0 0 8.2 13.2"/><path d="M16.6 16.9A13 13 0 0 0 10.9 9"/>');
var FIB_SPIRAL_ICON = icons.svg24('<path d="M13 12a2 2 0 1 1-2-2 4 4 0 0 1 4 4 6 6 0 0 1-9 5.2 9 9 0 0 1 .5-15"/>');
registerDrawingType({
  type: "fibcircles",
  group: "fibonacci",
  label: msg("drawing.fibcircles.label", "Fib Circles"),
  icon: FIB_CIRCLES_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new FibCircles(init)
});
registerDrawingType({
  type: "fibarcs",
  group: "fibonacci",
  label: msg("drawing.fibarcs.label", "Fib Speed Resistance Arcs"),
  icon: FIB_ARCS_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new FibArcs(init)
});
registerDrawingType({
  type: "fibwedge",
  group: "fibonacci",
  label: msg("drawing.fibwedge.label", "Fib Wedge"),
  icon: FIB_WEDGE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new FibWedge(init)
});
registerDrawingType({
  type: "fibspiral",
  group: "fibonacci",
  label: msg("drawing.fibspiral.label", "Fib Spiral"),
  icon: FIB_SPIRAL_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new FibSpiral(init)
});
var GANN_FAN_ICON = icons.svg24('<path d="M4 20 20 20M4 20 20 13M4 20 20 6M4 20 15 4M4 20 9 4M4 20 4 4"/>');
var GANN_BOX_ICON = icons.svg24('<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 12h16M12 4v16M4 4 20 20" opacity="0.6"/>');
registerDrawingType({
  type: "gannfan",
  group: "fibonacci",
  label: msg("drawing.gannfan.label", "Gann Fan"),
  icon: GANN_FAN_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new GannFan(init)
});
registerDrawingType({
  type: "gannbox",
  group: "fibonacci",
  label: msg("drawing.gannbox.label", "Gann Box"),
  icon: GANN_BOX_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new GannBox(init)
});
var GANN_SQUARE_ICON = icons.svg24('<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 20 20 4M4 20 20 12M4 20 12 4" opacity="0.7"/><path d="M4 20a16 16 0 0 1 16-16" opacity="0.5"/>');
registerDrawingType({
  type: "gannsquare",
  group: "fibonacci",
  label: msg("drawing.gannsquare.label", "Gann Square"),
  icon: GANN_SQUARE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new GannSquare(init)
});
var DEDEKIND_ICON = icons.svg24(
  '<path d="M2 20h20"/><path d="M4 20a8 8 0 0 1 16 0" opacity="0.9"/><path d="M6 20a4 4 0 0 1 8 0" opacity="0.75"/><path d="M10 20a2 2 0 0 1 4 0" opacity="0.6"/><path d="M8 20v-6M12 20v-9M16 20v-6" opacity="0.45"/>'
);
registerDrawingType({
  type: "dedekind",
  group: "geometry",
  label: msg("drawing.dedekind.label", "Dedekind Tessellation"),
  icon: DEDEKIND_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new DedekindTessellation(init)
});
var SONIC_ICON = icons.svg24(
  '<circle cx="16" cy="12" r="5" opacity="0.55"/><circle cx="13" cy="12" r="3.5" opacity="0.75"/><circle cx="10.5" cy="12" r="2"/><path d="M8 4v16"/>'
);
var SUPERSONIC_ICON = icons.svg24(
  '<circle cx="17" cy="12" r="4.5" opacity="0.45"/><circle cx="13" cy="12" r="3" opacity="0.7"/><circle cx="10" cy="12" r="1.6"/><path d="M6 12 16 5M6 12 16 19"/>'
);
registerDrawingType({
  type: "sonic",
  group: "geometry",
  label: msg("drawing.sonic.label", "Sonic"),
  icon: SONIC_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new Sonic(init)
});
registerDrawingType({
  type: "supersonic",
  group: "geometry",
  label: msg("drawing.supersonic.label", "Supersonic"),
  icon: SUPERSONIC_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new Supersonic(init)
});
var GOLDEN_SONIC_ICON = icons.svg24(
  '<circle cx="16" cy="12" r="5" opacity="0.4"/><circle cx="13" cy="12" r="3.2" opacity="0.65"/><circle cx="10.8" cy="12" r="1.8"/><path d="M8 4v16"/><path d="M15 8.5h2M12.5 10h2" opacity="0.5"/>'
);
var GOLDEN_SUPERSONIC_ICON = icons.svg24(
  '<circle cx="17" cy="12" r="4.5" opacity="0.4"/><circle cx="12.5" cy="12" r="2.8" opacity="0.65"/><circle cx="9.8" cy="12" r="1.4"/><path d="M6 12 16 5M6 12 16 19"/>'
);
registerDrawingType({
  type: "goldensonic",
  group: "geometry",
  label: msg("drawing.goldensonic.label", "Golden Sonic"),
  icon: GOLDEN_SONIC_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new GoldenSonic(init)
});
registerDrawingType({
  type: "goldensupersonic",
  group: "geometry",
  label: msg("drawing.goldensupersonic.label", "Golden Supersonic"),
  icon: GOLDEN_SUPERSONIC_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new GoldenSupersonic(init)
});
var XABCD_ICON = icons.svg24('<path d="M3 18 7 8 11 14 15 6 20 16"/>');
var ABCD_ICON = icons.svg24('<path d="M4 17 9 7 14 15 20 5"/>');
var ELLIOTT_IMPULSE_ICON = icons.svg24('<path d="M3 19 8 9 12 13 17 5 21 9"/>');
var ELLIOTT_CORRECTION_ICON = icons.svg24('<path d="M4 7 11 16 20 9"/>');
var HEAD_SHOULDERS_ICON = icons.svg24('<path d="M3 18 6 12 9 16 12 5 15 16 18 12 21 18"/>');
registerDrawingType({
  type: "xabcd",
  group: "patterns",
  label: msg("drawing.xabcd.label", "XABCD Pattern"),
  icon: XABCD_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new XABCD(init)
});
registerDrawingType({
  type: "abcd",
  group: "patterns",
  label: msg("drawing.abcd.label", "ABCD Pattern"),
  icon: ABCD_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new ABCDPattern(init)
});
registerDrawingType({
  type: "elliottimpulse",
  group: "patterns",
  label: msg("drawing.elliottimpulse.label", "Elliott Impulse Wave (1-5)"),
  icon: ELLIOTT_IMPULSE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new ElliottImpulse(init)
});
registerDrawingType({
  type: "elliottcorrection",
  group: "patterns",
  label: msg("drawing.elliottcorrection.label", "Elliott Correction Wave (ABC)"),
  icon: ELLIOTT_CORRECTION_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new ElliottCorrection(init)
});
registerDrawingType({
  type: "headshoulders",
  group: "patterns",
  label: msg("drawing.headshoulders.label", "Head & Shoulders"),
  icon: HEAD_SHOULDERS_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new HeadShoulders(init)
});
var HARMONIC_ICON = icons.svg24('<path d="M3 17 7 6 12 14 17 5 21 16"/><path d="M3 17 21 16" opacity="0.45"/>');
var harmonic = { group: "patterns", icon: HARMONIC_ICON, defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" } };
registerDrawingType({ type: "gartley", label: msg("drawing.gartley.label", "Gartley"), ...harmonic, create: (init) => new Gartley(init) });
registerDrawingType({ type: "bat", label: msg("drawing.bat.label", "Bat"), ...harmonic, create: (init) => new Bat(init) });
registerDrawingType({ type: "butterfly", label: msg("drawing.butterfly.label", "Butterfly"), ...harmonic, create: (init) => new Butterfly(init) });
registerDrawingType({ type: "crab", label: msg("drawing.crab.label", "Crab"), ...harmonic, create: (init) => new Crab(init) });
registerDrawingType({ type: "shark", label: msg("drawing.shark.label", "Shark"), ...harmonic, create: (init) => new Shark(init) });
registerDrawingType({ type: "cypher", label: msg("drawing.cypher.label", "Cypher"), ...harmonic, create: (init) => new Cypher(init) });
var MEASURE_ICON = icons.svg24('<rect x="4" y="6" width="16" height="12" rx="1"/><path d="M4 18 20 6" opacity="0.5"/>');
registerDrawingType({
  type: "datepricerange",
  group: "measure",
  label: msg("drawing.datepricerange.label", "Date & Price Range"),
  icon: MEASURE_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new DatePriceRange(init)
});
var POSITION_ICON = icons.svg24(
  '<rect x="4.5" y="4.5" width="15" height="7.5" rx="1" fill="currentColor" fill-opacity="0.25"/><rect x="4.5" y="12" width="15" height="7.5" rx="1"/>'
);
registerDrawingType({
  type: "position",
  group: "measure",
  label: msg("drawing.position.label", "Long/Short Position"),
  icon: POSITION_ICON,
  defaultStyle: { lineColor: DEFAULT_DRAWING_COLOR, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new PositionTool(init)
});
var MAGNIFIER_ICON = icons.svg24(
  '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.3 15.3 5.2 5.2"/><path d="M8 12.5v-3M10.5 13.5v-5.5M13 12v-2"/>'
);
registerDrawingType({
  type: "magnifier",
  group: "measure",
  label: msg("drawing.magnifier.label", "Magnifier"),
  icon: MAGNIFIER_ICON,
  // An empty border color means the THEME's contrast ink (white on dark, black on
  // light), resolved at paint time so it follows theme switches; a user pick wins.
  defaultStyle: { lineColor: "", lineWidth: 1, lineStyle: "solid" },
  coversSeries: true,
  // the inset's backdrop must sit over the base candles it replaces
  placementHint: msg("drawing.magnifier.placementHint", "Drag an area on the chart to view it at a lower timeframe"),
  create: (init) => new Magnifier(init)
});
var VWAP_ICON = icons.svg24('<line x1="5" y1="3" x2="5" y2="21"/><path d="M5 16c4 0 5-9 8-9s3 5 8 3"/>');
registerDrawingType({
  type: "anchoredvwap",
  group: "measure",
  label: msg("drawing.anchoredvwap.label", "Anchored VWAP"),
  icon: VWAP_ICON,
  defaultStyle: { lineColor: palette.INFO, lineWidth: 2, lineStyle: "solid" },
  create: (init) => new AnchoredVwap(init)
});
var FRVP_ICON = icons.svg24('<path d="M4 4v16"/><path d="M4 8h10"/><path d="M4 12h14"/><path d="M4 16h8"/><path d="M4 20h12"/>');
registerDrawingType({
  type: "fixedrangevp",
  group: "measure",
  label: msg("drawing.fixedrangevp.label", "Fixed Range Volume Profile"),
  icon: FRVP_ICON,
  defaultStyle: { lineColor: palette.BULLISH, lineWidth: 1, lineStyle: "solid" },
  create: (init) => new FixedRangeVolumeProfile(init)
});
var FVG_ICON = icons.svg24('<path d="M6 15v6M12 3v18M18 2v6"/><rect x="3.5" y="9.5" width="17" height="5" rx="1" fill="currentColor" fill-opacity="0.28" stroke-width="1.4"/>');
var ORDER_BLOCK_ICON = icons.svg24('<rect x="4" y="7.5" width="5" height="8" rx="1"/><path d="M6.5 4v3.5M6.5 15.5V19"/><rect x="9" y="7.5" width="11.5" height="8" rx="1" fill="currentColor" fill-opacity="0.22" stroke-width="1.4"/>');
var LIQUIDITY_ICON = icons.svg24('<path d="M3 8h12" stroke-dasharray="2.5 2.5"/><path d="m16.5 4.5 4 4m0-4-4 4"/><path d="M3.5 20 8 13.5l4 3.5 5-8"/>');
registerDrawingType({
  type: "fairvaluegap",
  group: "priceaction",
  label: msg("drawing.fairvaluegap.label", "Fair Value Gap"),
  icon: FVG_ICON,
  defaultStyle: { lineColor: palette.BULLISH, lineWidth: 1, lineStyle: "solid" },
  placementHint: msg("drawing.fairvaluegap.placementHint", "Click the middle candle of a gap"),
  create: (init) => new FairValueGap(init)
});
registerDrawingType({
  type: "orderblock",
  group: "priceaction",
  label: msg("drawing.orderblock.label", "Order Block"),
  icon: ORDER_BLOCK_ICON,
  defaultStyle: { lineColor: palette.BULLISH, lineWidth: 1, lineStyle: "solid" },
  placementHint: msg("drawing.orderblock.placementHint", "Click the candle that forms the block"),
  create: (init) => new OrderBlock(init)
});
registerDrawingType({
  type: "liquidity",
  group: "priceaction",
  label: msg("drawing.liquidity.label", "Liquidity"),
  icon: LIQUIDITY_ICON,
  defaultStyle: { lineColor: palette.WARNING, lineWidth: 1, lineStyle: "solid" },
  placementHint: msg("drawing.liquidity.placementHint", "Click near a candle's high or low"),
  create: (init) => new Liquidity(init)
});
for (const type of REGISTRY2.keys()) BUILTIN.add(type);

// src/core/drawings/document.ts
function clonePlain(value) {
  const sc = globalThis.structuredClone;
  return sc ? sc(value) : JSON.parse(JSON.stringify(value));
}

// src/core/drawings/types/ShapeDrawing.ts
var embedDepth = 0;
function barsChange(prev2, next) {
  if (prev2 === next) return "none";
  if (prev2 === void 0 || next === void 0) return "reset";
  const [pc, pf, pl, ps] = prev2.split("|");
  const [nc, nf, nl, ns] = next.split("|");
  if (pf !== nf || ps !== ns) return "reset";
  if (pc === nc && pl === nl) return "tick";
  return Number(nc) > Number(pc) ? "append" : "reset";
}
var ShapeDrawing = class _ShapeDrawing extends Drawing {
  constructor(init) {
    super(init);
    this.cache = null;
    this.host = null;
    /** The last projector a paint or a hit-test went through: a data read made outside a
     *  frame (a value for an alert) reaches the chart's bars through it. */
    this.lastProj = null;
    if (!this.props) this.props = this.defaultProps();
  }
  /** The props a fresh drawing starts with. */
  defaultProps() {
    return {};
  }
  /** Extra handles, beyond one per anchor. */
  handles(_data) {
    return [];
  }
  mount(host) {
    this.host = host;
    if (host.prev instanceof _ShapeDrawing && host.prev.constructor === this.constructor) {
      this.cache = host.prev.cache;
      this.lastProj = host.prev.lastProj;
    }
  }
  /** The drawing's data as its hooks read it. `proj` is the frame's projector when there is
   *  one; without it the last result of `compute` is handed back as it stands. */
  shapeData(proj) {
    if (proj) this.lastProj = proj;
    const source = proj ?? this.lastProj;
    const bars = (from, to) => source?.barsInRange?.(from, to) ?? [];
    if (proj && this.compute) this.runCompute(proj, bars);
    return {
      id: this.id,
      type: this.type,
      paneId: this.paneId,
      anchors: this.anchors,
      props: this.props,
      style: this.style,
      text: this.text,
      state: this.cache?.state,
      pending: this.cache?.pending ?? false,
      bars
    };
  }
  runCompute(proj, bars) {
    const anchorsKey = JSON.stringify(this.anchors);
    const propsKey = JSON.stringify(this.props);
    const timeZone = proj.timeZone ?? "UTC";
    const key = `${anchorsKey}
${propsKey}
${timeZone}`;
    const prev2 = this.cache;
    if (prev2 && prev2.key === key && prev2.barsKey === proj.barsKey) return;
    const from = prev2?.stateKey;
    const [fromAnchors, fromProps, fromZone] = from !== void 0 ? from.split("\n") : [];
    const change = {
      anchors: fromAnchors !== anchorsKey,
      props: fromProps !== propsKey,
      bars: from !== void 0 && fromZone === timeZone ? barsChange(prev2?.stateBarsKey, proj.barsKey) : "reset"
    };
    const cache2 = { key, barsKey: proj.barsKey, state: prev2?.state, stateKey: from, stateBarsKey: prev2?.stateBarsKey, pending: false };
    this.cache = cache2;
    const settle = (state) => {
      cache2.state = state;
      cache2.stateKey = key;
      cache2.stateBarsKey = proj.barsKey;
    };
    let out;
    try {
      out = this.compute({ anchors: this.anchors, props: this.props, bars, timeZone, change }, prev2?.state);
    } catch (err) {
      reportDrawingError(this.type, "compute", err);
      return;
    }
    if (out && typeof out.then === "function") {
      cache2.pending = true;
      out.then(
        (state) => {
          cache2.pending = false;
          settle(state);
          this.host?.invalidate();
        },
        (err) => {
          cache2.pending = false;
          reportDrawingError(this.type, "compute", err);
          this.host?.invalidate();
        }
      );
    } else settle(out);
  }
  /** The shapes for a hit-test or the bounds (no frame state). A tool whose `shapes()`
   *  throws has no shapes: the pointer path must not fail on every move. */
  resolve(proj) {
    try {
      return usableShapes(this.type, this.shapes(shapeContext(this.shapeData(proj), proj)));
    } catch (err) {
      reportDrawingError(this.type, "shapes", err);
      return [];
    }
  }
  hitShape(px, py, proj, tol) {
    return hitShapes(this.resolve(proj), px, py, tol, {
      width: proj.width,
      height: proj.height,
      lineWidth: this.style.lineWidth,
      embedded: (s) => {
        if (embedDepth >= MAX_EMBED_DEPTH) return false;
        const child = createDrawing(s.type, { paneId: this.paneId, anchors: [...s.anchors], style: s.style, text: s.text, props: s.props });
        if (!child) return false;
        embedDepth += 1;
        try {
          return child.hitTest(px, py, proj, tol);
        } finally {
          embedDepth -= 1;
        }
      }
    });
  }
  hitTest(px, py, proj, tol) {
    return this.hitShape(px, py, proj, tol) != null;
  }
  hitInfo(px, py, proj, tol) {
    const s = this.hitShape(px, py, proj, tol);
    if (!s || s.kind === "tag") return null;
    return { part: s.part ?? null, cursor: s.cursor, tip: s.tip };
  }
  handlePoints(proj) {
    const out = [];
    const add = (p) => {
      const y = proj.yOf(p.price, this.paneId);
      if (y == null) return false;
      out.push([proj.xOf(p.time), y]);
      return true;
    };
    for (const a of this.anchors) if (!add(a)) return [];
    for (const h of this.handles(this.shapeData(proj))) add(h.at);
    return out;
  }
  hitHandle(px, py, proj, tol) {
    return handleAt(px, py, this.handlePoints(proj), tol + 3);
  }
  dragHandle(index, pt) {
    if (index < this.anchors.length) {
      super.dragHandle(index, pt);
      return;
    }
    const patch = this.handles(this.shapeData())[index - this.anchors.length]?.drag(pt);
    if (patch) this.props = { ...this.props, ...patch };
  }
  bounds(proj) {
    return shapesBounds(this.resolve(proj), this.handlePoints(proj));
  }
  priceRange() {
    if (this.anchors.length === 0) return null;
    let min = Infinity;
    let max = -Infinity;
    for (const a of this.anchors) {
      if (a.price < min) min = a.price;
      if (a.price > max) max = a.price;
    }
    return { min, max };
  }
  schema() {
    return { fields: [...LINE_FIELDS, ...this.style.fillColor !== void 0 ? FILL_FIELDS : []] };
  }
  /** The readout as a record, so a read-only settings row can name one value by path
   *  (`results.<key>`). */
  get results() {
    const out = {};
    this.readout().forEach((row, i) => out[row.key ?? String(i)] = row.value);
    return out;
  }
  /** The level editor reads and writes `levels` on the drawing itself. */
  get levels() {
    return this.props.levels;
  }
  writeProps() {
    return clonePlain(this.props);
  }
  readProps(props) {
    this.props = { ...this.defaultProps(), ...clonePlain(props) };
  }
  /** An edit names the props it changes: the others keep their values (a restored
   *  record went through `readProps`, where the defaults fill what it lacks). */
  applyProps(props) {
    this.props = { ...this.props, ...clonePlain(props) };
  }
};
var DEFAULT_ICON = icons.svg24('<path d="M4 18c3-9 6-9 8-4s5 3 8-6"/><circle cx="4" cy="18" r="1.6"/><circle cx="20" cy="8" r="1.6"/>');
function slotsOf(spec) {
  if (spec === void 0 || typeof spec === "number") {
    const n = spec ?? 2;
    return { min: n, max: n, slots: Array.from({ length: n }, (_, i) => ({ role: `p${i + 1}`, free: "both" })), hints: [] };
  }
  if (Array.isArray(spec)) {
    const list = spec;
    return {
      min: list.length,
      max: list.length,
      slots: list.map((a, i) => ({ role: a.role ?? `p${i + 1}`, free: a.free ?? "both" })),
      hints: list.map((a) => a.hint)
    };
  }
  const range = spec;
  return { min: range.min, max: range.max, slots: [], hints: [] };
}
function defineDrawing(def) {
  const schema = slotsOf(def.anchors);
  const style = { ...defaultStyle(), ...def.style };
  const hook = (name, call) => {
    try {
      return call();
    } catch (err) {
      reportDrawingError(def.type, name, err);
      return void 0;
    }
  };
  const isPoint = (p) => p != null && typeof p.time === "number" && typeof p.price === "number";
  class Defined extends ShapeDrawing {
    constructor(init) {
      super(init);
      this.type = def.type;
      this.finished = false;
      if (def.text && !this.text) this.text = { ...defaultText(), ...def.text };
    }
    defaultProps() {
      return clonePlain(def.props ?? {});
    }
    anchorSchema() {
      return { min: schema.min, max: schema.max, slots: schema.slots };
    }
    placementMode() {
      return def.placement ?? "click";
    }
    stepHint(index) {
      return schema.hints[index] ?? null;
    }
    angleSnaps() {
      return def.angleSnap === true;
    }
    placeAnchor(index, point, proj, preview) {
      const place = def.place;
      if (!place) return point;
      const out = hook(
        "place",
        () => place({
          index,
          point,
          anchors: this.anchors.slice(0, index),
          props: this.props,
          preview,
          bars: (from, to) => proj.barsInRange?.(from, to) ?? [],
          set: (patch) => {
            if (!preview) this.props = { ...this.props, ...patch };
          },
          finish: () => {
            if (!preview) this.finished = true;
          }
        })
      );
      return isPoint(out) ? out : point;
    }
    placementFinished() {
      return this.finished;
    }
    onPlaced(proj) {
      const placed = def.placed;
      const patch = placed && hook("placed", () => placed(this.shapeData(proj)));
      if (patch) this.props = { ...this.props, ...patch };
    }
    constrainHandleDrag(index) {
      const constrain = def.constrain;
      if (constrain) hook("constrain", () => constrain(index, this.anchors, this.props));
    }
    translateBody(dt, dp, orig) {
      const translate = def.translate;
      const moved = translate && hook("translate", () => translate(dt, dp, orig));
      return Array.isArray(moved) && moved.length === orig.length && moved.every(isPoint) ? moved : super.translateBody(dt, dp, orig);
    }
    timeExtent() {
      const extent = def.timeExtent;
      if (extent === "all") return null;
      const own = extent && hook("timeExtent", () => extent(this.shapeData()));
      return own === void 0 ? super.timeExtent() : own;
    }
    priceRange() {
      const range = def.priceRange;
      const own = range && hook("priceRange", () => range(this.shapeData()));
      return own === void 0 ? super.priceRange() : own;
    }
    autoscales() {
      return def.autoscale === true;
    }
    valueAt(time, proj) {
      const valueAt = def.valueAt;
      return (valueAt && hook("valueAt", () => valueAt(time, this.shapeData(proj), proj ?? null))) ?? null;
    }
    readout() {
      const readout = def.readout;
      const rows = readout && hook("readout", () => readout(this.shapeData()));
      return Array.isArray(rows) ? rows.filter((row) => row != null) : [];
    }
    snapTargets() {
      const snapTargets = def.snapTargets;
      const targets = snapTargets && hook("snapTargets", () => snapTargets(this.shapeData()));
      return Array.isArray(targets) ? targets.filter((target) => target != null) : [];
    }
    onClick(part) {
      const click = def.click;
      const patch = click && hook("click", () => click(part, this.shapeData()));
      if (!patch) return false;
      this.props = { ...this.props, ...patch };
      return true;
    }
    handles(data) {
      const handles = def.handles;
      const list = handles && hook("handles", () => handles(data));
      if (!Array.isArray(list)) return [];
      return list.filter((h) => h != null && isPoint(h.at)).map((h) => ({ at: h.at, drag: (point) => hook("handle drag", () => h.drag(point)) }));
    }
    schema() {
      return def.settings ? { fields: [...def.settings] } : super.schema();
    }
    editableLevels() {
      const levels = def.levels ? this.levels : null;
      return Array.isArray(levels) ? levels : null;
    }
    shapes(ctx) {
      return def.shapes(ctx);
    }
  }
  if (def.compute) Defined.prototype.compute = (ctx, prev2) => def.compute(ctx, prev2);
  const meta = {
    type: def.type,
    group: def.group ?? "custom",
    label: def.label,
    icon: def.icon ?? DEFAULT_ICON,
    defaultStyle: style,
    coversSeries: def.coversSeries,
    placementHint: def.placementHint,
    staysArmed: def.placement === "freehand",
    toolbar: def.toolbar,
    create: (init) => new Defined(init)
  };
  registerDrawingType(meta);
  return () => {
    if (drawingTypeEntry(def.type) === meta) unregisterDrawingType(def.type);
  };
}

// src/data/series-adapters.ts
var adapters = /* @__PURE__ */ new Map();
function registerSeriesAdapter(adapter) {
  adapters.set(adapter.id, adapter);
  return () => {
    if (adapters.get(adapter.id) === adapter) adapters.delete(adapter.id);
  };
}
function unregisterSeriesAdapter(id) {
  adapters.delete(id);
}
function seriesAdapters() {
  return [...adapters.values()];
}

// src/data/timeframe.ts
var NAMED_TF_MS = { D: 864e5, W: 6048e5, M: 2592e6 };
var UNIT_MS = { s: 1e3, m: 6e4, h: 36e5, d: 864e5, w: 6048e5, M: 2592e6 };
function parseTickTimeframe(timeframe) {
  const tf = timeframe.trim();
  const m = /^(\d*)\s*[tT]$/.exec(tf);
  if (!m) return null;
  const count = m[1] === "" ? 1 : parseInt(m[1], 10);
  return Number.isFinite(count) && count >= 1 ? count : null;
}
function isTickTimeframe(timeframe) {
  return parseTickTimeframe(timeframe) !== null;
}
function isVariableDurationTimeframe(timeframe) {
  return isTickTimeframe(timeframe);
}
function timeframeToMs(timeframe) {
  const tf = timeframe.trim();
  if (NAMED_TF_MS[tf]) return NAMED_TF_MS[tf];
  const m = /^(\d+)\s*([a-zA-Z])?$/.exec(tf);
  if (m) {
    const letter = m[2] ?? "m";
    const mult = UNIT_MS[letter === "M" ? "M" : letter.toLowerCase()];
    if (mult !== void 0) return parseInt(m[1], 10) * mult;
  }
  return 36e5;
}

// src/core/util/wall-clock.ts
var BOUNDARY_SLACK_MS = 5;
var MAX_CORRECTION_MS = 2 * 6e4;
var MAX_LEARNING_INTERVAL_MS = 60 * 6e4;
var CLOCK_STEP_MS = 1e3;
var MAX_ROUND_TRIP_MS = 5e3;
var PRECISE_ROUND_TRIP_MS = 100;
var ANSWERS_PER_ASK = 3;
var RESYNC_MS = 30 * 6e4;
var FIRST_RETRY_MS = 5e3;
var MAX_RETRY_MS = 6e4;
var MAX_SERVER_OFFSET_MS = 30 * 24 * 60 * 6e4;
var monotonicNow = () => typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();
var ClockCorrection = class {
  constructor(deviceNow = () => Date.now(), monotonic = monotonicNow) {
    this.deviceNow = deviceNow;
    this.monotonic = monotonic;
    /** How far behind candles prove the clock runs, past the server's answer, in ms (0: nothing proves it slow). */
    this.behindMs = 0;
    /** Device clock minus monotonic clock at the last read: a jump in it is a clock step. */
    this.skew = null;
    this.source = null;
    /** The server's time minus the device's, from the answer in use (null: none). */
    this.serverOffset = null;
    /** How far off the answer in use can be: half its round trip. */
    this.serverError = Infinity;
    /** Monotonic time the next ask is due: {@link RESYNC_MS} after an answer, sooner after a failed ask. */
    this.nextAskAt = -Infinity;
    /** The wait after the next failed ask. */
    this.retryMs = FIRST_RETRY_MS;
    /** The ask in flight, and the monotonic time its latest request left. */
    this.asking = null;
    this.sentAt = 0;
    /** Bumped to drop the answers of requests already out: the source changed, the device
     *  clock stepped, or a request went unanswered too long. */
    this.epoch = 0;
  }
  /** A candle opening at `openMs`, on an `intervalMs` cadence, has just arrived. */
  observeCandle(openMs, intervalMs) {
    if (!Number.isFinite(openMs) || !(intervalMs > 0) || intervalMs > MAX_LEARNING_INTERVAL_MS) return;
    const device = this.readDevice();
    let ahead = openMs - device - (this.serverOffset ?? 0);
    const formingOnDevice = openMs - device <= MAX_CORRECTION_MS && device - openMs <= intervalMs + MAX_CORRECTION_MS;
    if (this.serverOffset !== null && ahead > MAX_CORRECTION_MS && formingOnDevice) {
      console.warn("[vela] clockCorrection: a live candle opens more than 2 minutes after the time the server time source gave, so that answer is dropped. Is the answer cached?");
      this.serverOffset = null;
      this.serverError = Infinity;
      this.behindMs = 0;
      ahead = openMs - device;
    }
    if (ahead > this.behindMs && ahead <= MAX_CORRECTION_MS) this.behindMs = ahead;
  }
  /**
   * Read the time from the host's server instead of trusting this device's clock: the
   * library's answer to a device clock that runs fast, which candles can't prove. The
   * source is asked right away and again as described on the class. `null` goes back to
   * the device clock.
   *
   * The returned promise settles when the source has answered that first ask, usably or
   * not. Don't make a page wait on it: it stays pending for as long as the source's own
   * promise does.
   */
  setServerTimeSource(source) {
    this.source = source;
    this.forgetServer();
    this.behindMs = 0;
    return source ? this.ask() : Promise.resolve();
  }
  /**
   * One answer from the server, for a host that already receives the server's time (a
   * socket's greeting, say): `serverMs` is the server's time (epoch ms) and `roundTripMs`
   * how long the exchange took. Call it the moment the answer arrives.
   *
   * Returns whether the answer can be trusted: one slower than {@link MAX_ROUND_TRIP_MS}
   * or one that isn't a time in milliseconds is ignored. An answer less precise than the
   * one in use, and in agreement with it, leaves that one in use.
   */
  observeServerTime(serverMs, roundTripMs) {
    if (!Number.isFinite(serverMs) || !Number.isFinite(roundTripMs) || roundTripMs < 0 || roundTripMs > MAX_ROUND_TRIP_MS) return false;
    const offset = serverMs + roundTripMs / 2 - this.readDevice();
    if (Math.abs(offset) > MAX_SERVER_OFFSET_MS) return false;
    const error = roundTripMs / 2;
    const inUse = this.serverOffset;
    if (inUse === null || error <= this.serverError || Math.abs(offset - inUse) > error + this.serverError) {
      if (this.behindMs > 0) this.behindMs = Math.max(0, (inUse ?? 0) + this.behindMs - offset);
      this.serverOffset = offset;
      this.serverError = error;
    }
    this.nextAskAt = this.monotonic() + RESYNC_MS;
    this.retryMs = FIRST_RETRY_MS;
    return true;
  }
  /** How far the corrected clock is from the device clock, in ms: positive when the device runs slow, negative when it runs fast. */
  get offsetMs() {
    this.readDevice();
    return (this.serverOffset ?? 0) + this.behindMs;
  }
  /** The corrected time (epoch ms): the server's time when it has answered, plus any lag candles prove. */
  now() {
    const device = this.readDevice();
    this.askIfDue();
    return device + (this.serverOffset ?? 0) + this.behindMs;
  }
  /** Forget what was learned (the next read asks the server again, when there is one). */
  reset() {
    this.behindMs = 0;
    this.skew = null;
    this.forgetServer();
  }
  forgetServer() {
    this.epoch++;
    this.asking = null;
    this.serverOffset = null;
    this.serverError = Infinity;
    this.nextAskAt = -Infinity;
    this.retryMs = FIRST_RETRY_MS;
  }
  askIfDue() {
    if (!this.source) return;
    const mono = this.monotonic();
    if (this.asking) {
      if (mono - this.sentAt <= MAX_ROUND_TRIP_MS) return;
      this.epoch++;
      this.asking = null;
    }
    if (mono >= this.nextAskAt) void this.ask();
  }
  /** Ask the source for up to {@link ANSWERS_PER_ASK} answers, stopping at a precise one or at one that can't be used. */
  ask() {
    const source = this.source;
    if (!source) return Promise.resolve();
    this.readDevice();
    const epoch = this.epoch;
    this.nextAskAt = this.monotonic() + this.retryMs;
    this.retryMs = Math.min(this.retryMs * 2, MAX_RETRY_MS);
    const run = async () => {
      for (let i = 0; i < ANSWERS_PER_ASK; i++) {
        const sentAt = this.monotonic();
        this.sentAt = sentAt;
        let serverMs;
        try {
          serverMs = await source();
        } catch {
          return;
        }
        this.readDevice();
        if (epoch !== this.epoch) return;
        const roundTrip = this.monotonic() - sentAt;
        if (!this.observeServerTime(serverMs, roundTrip) || roundTrip <= PRECISE_ROUND_TRIP_MS) return;
      }
    };
    const asking = run().finally(() => {
      if (this.asking === asking) this.asking = null;
    });
    this.asking = asking;
    return asking;
  }
  /** Read the device clock, dropping everything learned when the clock was set or the machine slept. */
  readDevice() {
    const device = this.deviceNow();
    const skew = device - this.monotonic();
    if (this.skew !== null && Math.abs(skew - this.skew) > CLOCK_STEP_MS) {
      this.behindMs = 0;
      this.forgetServer();
    }
    this.skew = skew;
    return device;
  }
};
var clockCorrection = new ClockCorrection();
var SecondClock = class _SecondClock {
  constructor(now = () => clockCorrection.now()) {
    this.now = now;
    this.subs = /* @__PURE__ */ new Set();
    this.timer = null;
  }
  onTick(cb) {
    this.subs.add(cb);
    if (this.timer == null) this.arm();
    return () => {
      this.subs.delete(cb);
      if (this.subs.size === 0 && this.timer != null) {
        clearTimeout(this.timer);
        this.timer = null;
      }
    };
  }
  /** Milliseconds from `now` to just past the next second boundary. */
  static delayToNextSecond(now) {
    const intoSecond = (now % 1e3 + 1e3) % 1e3;
    return 1e3 - intoSecond + BOUNDARY_SLACK_MS;
  }
  arm() {
    this.timer = setTimeout(() => {
      this.timer = null;
      const now = this.now();
      for (const cb of this.subs) cb(now);
      if (this.subs.size > 0) this.arm();
    }, _SecondClock.delayToNextSecond(this.now()));
  }
};

// src/core/model/ohlcv.ts
function isSameBar(a, b) {
  if (a.time !== b.time) return false;
  if (a.seq !== void 0 && b.seq !== void 0) return a.seq === b.seq;
  return true;
}
function isNewerBar(bar, last) {
  if (bar.time > last.time) return true;
  if (bar.time === last.time && bar.seq !== void 0 && last.seq !== void 0) return bar.seq > last.seq;
  return false;
}

// src/core/data-unavailable.ts
var NAME = "DataUnavailableError";
var DataUnavailableError = class extends Error {
  constructor(details, message) {
    super(message ?? dataUnavailableMessage(details));
    this.name = NAME;
    this.reason = details.reason;
    if (details.symbol !== void 0) this.symbol = details.symbol;
    if (details.timeframe !== void 0) this.timeframe = details.timeframe;
    if (details.finest !== void 0) this.finest = details.finest;
    if (details.default !== void 0) this.default = details.default;
  }
};
function dataUnavailableMessage(d) {
  const what = d.symbol ?? "The series";
  if (d.reason === "timeframe") {
    const hints = [];
    if (d.finest !== void 0) hints.push(`its finest timeframe is ${d.finest}`);
    if (d.default !== void 0 && d.default !== d.finest) hints.push(`its default timeframe is ${d.default}`);
    return `${what} is not served at ${d.timeframe ?? "this timeframe"}${hints.length > 0 ? `; ${hints.join(", ")}` : ""}`;
  }
  return `${what}${d.timeframe !== void 0 ? ` at ${d.timeframe}` : ""} is not available (${d.reason})`;
}
var optionalString = (v) => v === void 0 || typeof v === "string";
function isDataUnavailableError(e) {
  if (typeof e !== "object" || e === null) return false;
  const o = e;
  return o.name === NAME && typeof o.reason === "string" && typeof o.message === "string" && optionalString(o.symbol) && optionalString(o.timeframe) && optionalString(o.finest) && optionalString(o.default);
}

// src/core/model/inputs.ts
function inputVisible(when, values) {
  if (!when) return true;
  const conds = Array.isArray(when) ? when : [when];
  return conds.every((c) => c.anyOf ? c.anyOf.some((x) => x === values[c.key]) : values[c.key] === c.equals);
}
function inputDeltas(schema, values) {
  const out = {};
  for (const s of schema) {
    const v = values[s.key];
    if (v !== void 0 && JSON.stringify(v) !== JSON.stringify(s.defval)) out[s.key] = v;
  }
  return Object.keys(out).length > 0 ? out : void 0;
}

// src/core/model/series.ts
function seriesShownOn(spec, surface) {
  if (spec.display) return spec.display[surface] !== false;
  return spec.visible !== false;
}
function seriesInScale(spec) {
  return seriesShownOn(spec, "pane") || seriesShownOn(spec, "priceScale");
}

// src/core/model/identity.ts
function stableSeriesId(parts) {
  const normTitle = parts.title.trim().toLowerCase().replace(/\s+/g, "-");
  return `${parts.instanceId}:${parts.kind}:${normTitle}#${parts.ordinal}`;
}

Object.defineProperty(exports, "ACCENT", {
  enumerable: true,
  get: function () { return palette.ACCENT; }
});
Object.defineProperty(exports, "ACCENT_BRIGHT", {
  enumerable: true,
  get: function () { return palette.ACCENT_BRIGHT; }
});
Object.defineProperty(exports, "BEARISH", {
  enumerable: true,
  get: function () { return palette.BEARISH; }
});
Object.defineProperty(exports, "BULLISH", {
  enumerable: true,
  get: function () { return palette.BULLISH; }
});
Object.defineProperty(exports, "CATEGORICAL", {
  enumerable: true,
  get: function () { return palette.CATEGORICAL; }
});
Object.defineProperty(exports, "CHIP_PLATE", {
  enumerable: true,
  get: function () { return palette.CHIP_PLATE; }
});
Object.defineProperty(exports, "CROSSHAIR", {
  enumerable: true,
  get: function () { return palette.CROSSHAIR; }
});
Object.defineProperty(exports, "HIGHLIGHT", {
  enumerable: true,
  get: function () { return palette.HIGHLIGHT; }
});
Object.defineProperty(exports, "INFO", {
  enumerable: true,
  get: function () { return palette.INFO; }
});
Object.defineProperty(exports, "INVALID", {
  enumerable: true,
  get: function () { return palette.INVALID; }
});
Object.defineProperty(exports, "MARKER", {
  enumerable: true,
  get: function () { return palette.MARKER; }
});
Object.defineProperty(exports, "NEUTRAL", {
  enumerable: true,
  get: function () { return palette.NEUTRAL; }
});
Object.defineProperty(exports, "SERIES_LINE", {
  enumerable: true,
  get: function () { return palette.SERIES_LINE; }
});
Object.defineProperty(exports, "SESSION_OFF", {
  enumerable: true,
  get: function () { return palette.SESSION_OFF; }
});
Object.defineProperty(exports, "SESSION_OVERNIGHT", {
  enumerable: true,
  get: function () { return palette.SESSION_OVERNIGHT; }
});
Object.defineProperty(exports, "SESSION_POST", {
  enumerable: true,
  get: function () { return palette.SESSION_POST; }
});
Object.defineProperty(exports, "SESSION_PRE", {
  enumerable: true,
  get: function () { return palette.SESSION_PRE; }
});
Object.defineProperty(exports, "SLATE", {
  enumerable: true,
  get: function () { return palette.SLATE; }
});
Object.defineProperty(exports, "SLATE_DEEP", {
  enumerable: true,
  get: function () { return palette.SLATE_DEEP; }
});
Object.defineProperty(exports, "TRADE_EXIT", {
  enumerable: true,
  get: function () { return palette.TRADE_EXIT; }
});
Object.defineProperty(exports, "TRADE_LONG", {
  enumerable: true,
  get: function () { return palette.TRADE_LONG; }
});
Object.defineProperty(exports, "TRADE_SHORT", {
  enumerable: true,
  get: function () { return palette.TRADE_SHORT; }
});
Object.defineProperty(exports, "VALID", {
  enumerable: true,
  get: function () { return palette.VALID; }
});
Object.defineProperty(exports, "WARNING", {
  enumerable: true,
  get: function () { return palette.WARNING; }
});
Object.defineProperty(exports, "categoricalColor", {
  enumerable: true,
  get: function () { return palette.categoricalColor; }
});
Object.defineProperty(exports, "iconMarkup", {
  enumerable: true,
  get: function () { return icons.iconMarkup; }
});
Object.defineProperty(exports, "registerIcon", {
  enumerable: true,
  get: function () { return icons.registerIcon; }
});
exports.BORDER_FIELDS = BORDER_FIELDS;
exports.CONTEXT_MENU_BUILTIN_ORDER = CONTEXT_MENU_BUILTIN_ORDER;
exports.CalloutBase = CalloutBase;
exports.ClockCorrection = ClockCorrection;
exports.DEFAULT_PANEL_MAX_WIDTH = DEFAULT_PANEL_MAX_WIDTH;
exports.DEFAULT_PANEL_MIN_WIDTH = DEFAULT_PANEL_MIN_WIDTH;
exports.DEFAULT_PANEL_WIDTH = DEFAULT_PANEL_WIDTH;
exports.DataUnavailableError = DataUnavailableError;
exports.Drawing = Drawing;
exports.FILL_FIELDS = FILL_FIELDS;
exports.FibLevels = FibLevels;
exports.FibRatios = FibRatios;
exports.GlyphStamp = GlyphStamp;
exports.HEATMAP_PALETTES = HEATMAP_PALETTES;
exports.HarmonicPattern = HarmonicPattern;
exports.HeatmapGrid = HeatmapGrid;
exports.LINE_FIELDS = LINE_FIELDS;
exports.OVERRIDABLE_TOPBAR_IDS = OVERRIDABLE_TOPBAR_IDS;
exports.PatternDrawing = PatternDrawing;
exports.PinnedLabel = PinnedLabel;
exports.RadialFib = RadialFib;
exports.SIDEBAR_DEFAULT_BOTTOM = SIDEBAR_DEFAULT_BOTTOM;
exports.SIDEBAR_DEFAULT_TOP = SIDEBAR_DEFAULT_TOP;
exports.SecondClock = SecondClock;
exports.SegmentDrawing = SegmentDrawing;
exports.ShapeDrawing = ShapeDrawing;
exports.TEXT_FIELDS = TEXT_FIELDS;
exports.TwoPointLine = TwoPointLine;
exports.UnknownDrawing = UnknownDrawing;
exports.chartType = chartType;
exports.chartTypes = chartTypes;
exports.clampPanelWidth = clampPanelWidth;
exports.clockCorrection = clockCorrection;
exports.composeSidebar = composeSidebar;
exports.createDrawing = createDrawing;
exports.createTranslator = createTranslator;
exports.defineDrawing = defineDrawing;
exports.defineHeatmap = defineHeatmap;
exports.distToPolyline = distToPolyline;
exports.distToSegment = distToSegment;
exports.drawingActions = drawingActions;
exports.drawingTypes = drawingTypes;
exports.extendRay = extendRay;
exports.getDrawingType = getDrawingType;
exports.getNativeIndicator = getNativeIndicator;
exports.handleAt = handleAt;
exports.heatmapLut = buildLut;
exports.heatmapPaletteStops = paletteStops;
exports.hitShapes = hitShapes;
exports.indicatorSettings = indicatorSettings;
exports.inputDeltas = inputDeltas;
exports.inputVisible = inputVisible;
exports.isBuiltinDrawingType = isBuiltinDrawingType;
exports.isDataUnavailableError = isDataUnavailableError;
exports.isNewerBar = isNewerBar;
exports.isSameBar = isSameBar;
exports.isTickTimeframe = isTickTimeframe;
exports.isVariableDurationTimeframe = isVariableDurationTimeframe;
exports.legendActions = legendActions;
exports.legendCallouts = legendCallouts;
exports.lineValueAt = lineValueAt;
exports.msg = msg;
exports.nativeIndicatorTypes = nativeIndicatorTypes;
exports.normalizeSettingsRow = normalizeSettingsRow;
exports.onDrawingTypesChange = onDrawingTypesChange;
exports.parseTickTimeframe = parseTickTimeframe;
exports.pointInBox = pointInBox;
exports.pointInCircle = pointInCircle;
exports.pointInPolygon = pointInPolygon;
exports.priceStyleApplies = priceStyleApplies;
exports.registerChartType = registerChartType;
exports.registerDefaultEngine = registerDefaultEngine;
exports.registerDrawingAction = registerDrawingAction;
exports.registerDrawingGroup = registerDrawingGroup;
exports.registerDrawingType = registerDrawingType;
exports.registerIndicatorSettings = registerIndicatorSettings;
exports.registerLegendAction = registerLegendAction;
exports.registerLegendCallout = registerLegendCallout;
exports.registerLocale = registerLocale;
exports.registerNativeIndicator = registerNativeIndicator;
exports.registerRendererDefaults = registerRendererDefaults;
exports.registerRendererLayer = registerRendererLayer;
exports.registerSeriesAdapter = registerSeriesAdapter;
exports.registerShellDefaults = registerShellDefaults;
exports.registerSidePanel = registerSidePanel;
exports.registerStatePersistence = registerStatePersistence;
exports.registerSymbolRanking = registerSymbolRanking;
exports.registerWidgetAction = registerWidgetAction;
exports.registerWidgetAttachment = registerWidgetAttachment;
exports.registeredLocales = registeredLocales;
exports.rendererDefaults = rendererDefaults;
exports.rendererLayers = rendererLayers;
exports.resolveEngines = resolveEngines;
exports.reviveDrawing = reviveDrawing;
exports.seriesAdapters = seriesAdapters;
exports.seriesInScale = seriesInScale;
exports.seriesShownOn = seriesShownOn;
exports.settingsRowValueKeys = settingsRowValueKeys;
exports.shapeContext = shapeContext;
exports.shapesBounds = shapesBounds;
exports.shellDefaults = shellDefaults;
exports.shownPriceStyle = shownPriceStyle;
exports.sidePanels = sidePanels;
exports.stableSeriesId = stableSeriesId;
exports.statePersistenceHandlers = statePersistenceHandlers;
exports.symbolRanking = symbolRanking;
exports.tickerModifierIds = tickerModifierIds;
exports.timeframeToMs = timeframeToMs;
exports.topbarActionOverride = topbarActionOverride;
exports.unregisterChartType = unregisterChartType;
exports.unregisterDefaultEngine = unregisterDefaultEngine;
exports.unregisterDrawingAction = unregisterDrawingAction;
exports.unregisterDrawingGroup = unregisterDrawingGroup;
exports.unregisterDrawingType = unregisterDrawingType;
exports.unregisterIndicatorSettings = unregisterIndicatorSettings;
exports.unregisterLegendAction = unregisterLegendAction;
exports.unregisterLegendCallout = unregisterLegendCallout;
exports.unregisterNativeIndicator = unregisterNativeIndicator;
exports.unregisterRendererDefaults = unregisterRendererDefaults;
exports.unregisterRendererLayer = unregisterRendererLayer;
exports.unregisterSeriesAdapter = unregisterSeriesAdapter;
exports.unregisterShellDefaults = unregisterShellDefaults;
exports.unregisterSidePanel = unregisterSidePanel;
exports.unregisterStatePersistence = unregisterStatePersistence;
exports.unregisterWidgetAction = unregisterWidgetAction;
exports.unregisterWidgetAttachment = unregisterWidgetAttachment;
exports.usableShapes = usableShapes;
exports.widgetActions = widgetActions;
exports.widgetAttachments = widgetAttachments;
exports.withValues = withValues;
