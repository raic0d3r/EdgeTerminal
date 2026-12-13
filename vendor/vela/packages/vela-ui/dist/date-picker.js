import { calendarSettings, monthNames, yearLabel, weekdayNames, yearBeforeMonth, plainInteger } from './chunk-GVRX3UAV.js';
import { iconEl } from './chunk-SVGQYBMP.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/date-picker.ts
var NAV = {
  prevMonth: msg("ui.datePicker.previousMonth", "Previous month"),
  nextMonth: msg("ui.datePicker.nextMonth", "Next month"),
  prevYear: msg("ui.datePicker.previousYear", "Previous year"),
  nextYear: msg("ui.datePicker.nextYear", "Next year"),
  prevDecade: msg("ui.datePicker.previousDecade", "Previous decade"),
  nextDecade: msg("ui.datePicker.nextDecade", "Next decade")
};
function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function normalizeDateInput(raw) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return isoDate(dt);
}
function parseIsoDate(raw) {
  const iso = raw ? normalizeDateInput(raw) : null;
  if (!iso) return null;
  const [y, mo, d] = iso.split("-").map(Number);
  return new Date(y, mo - 1, d);
}
function datePickerController(opts = {}) {
  const today = opts.today ?? /* @__PURE__ */ new Date();
  let selected = parseIsoDate(opts.value);
  let year = selected?.getFullYear() ?? today.getFullYear();
  let month = selected?.getMonth() ?? today.getMonth();
  let panel = "date";
  const i18n = opts.i18n ?? null;
  const settings = calendarSettings(i18n);
  const weekStart = opts.i18n?.weekStart ?? 0;
  const monthsLong = monthNames(settings, "long");
  const monthsShort = monthNames(settings, "short");
  const num = (n) => plainInteger(settings, n);
  const decade = () => Math.floor(year / 10) * 10;
  return {
    get panel() {
      return panel;
    },
    get year() {
      return year;
    },
    get month() {
      return month;
    },
    get value() {
      return selected ? isoDate(selected) : null;
    },
    yearFirst: yearBeforeMonth(settings),
    weekdays() {
      const names = weekdayNames(settings);
      return Array.from({ length: 7 }, (_, i) => names[(weekStart + i) % 7]);
    },
    header() {
      return {
        month: monthsLong[month] ?? "",
        monthVisible: panel === "date",
        year: panel === "year" ? `${num(decade())}-${num(decade() + 9)}` : yearLabel(settings, year),
        yearDisabled: panel === "year"
        // in the decade panel the year reads as its title
      };
    },
    navLabels() {
      if (panel === "date") return { prev: textOf(i18n, NAV.prevMonth), next: textOf(i18n, NAV.nextMonth) };
      if (panel === "month") return { prev: textOf(i18n, NAV.prevYear), next: textOf(i18n, NAV.nextYear) };
      return { prev: textOf(i18n, NAV.prevDecade), next: textOf(i18n, NAV.nextDecade) };
    },
    cells() {
      const out = [];
      if (panel === "date") {
        const startPad = (new Date(year, month, 1).getDay() - weekStart + 7) % 7;
        const days = new Date(year, month + 1, 0).getDate();
        const todayIso = isoDate(today);
        const selectedIso = selected ? isoDate(selected) : "";
        for (let i = 0; i < startPad; i++) out.push({ label: "", value: "", checked: false, today: false, blank: true });
        for (let day = 1; day <= days; day++) {
          const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          out.push({ label: num(day), value: iso, checked: iso === selectedIso, today: iso === todayIso });
        }
        return out;
      }
      if (panel === "month") {
        for (let m = 0; m < 12; m++) {
          out.push({
            label: monthsShort[m] ?? "",
            value: m,
            checked: selected?.getFullYear() === year && selected.getMonth() === m,
            today: today.getFullYear() === year && today.getMonth() === m
          });
        }
        return out;
      }
      const d = decade();
      for (let y = d - 1; y <= d + 10; y++) {
        out.push({ label: num(y), value: y, checked: selected?.getFullYear() === y, today: today.getFullYear() === y, outside: y < d || y > d + 9 });
      }
      return out;
    },
    step(dir) {
      if (panel === "date") {
        month += dir;
        if (month < 0) {
          month = 11;
          year -= 1;
        }
        if (month > 11) {
          month = 0;
          year += 1;
        }
      } else {
        year += panel === "month" ? dir : dir * 10;
      }
    },
    showMonths() {
      panel = "month";
    },
    showYears() {
      panel = "year";
    },
    choose(cell) {
      if (cell.blank) return null;
      if (panel === "date") {
        selected = parseIsoDate(String(cell.value));
        return selected ? isoDate(selected) : null;
      }
      if (panel === "month") {
        month = Number(cell.value);
        panel = "date";
        return null;
      }
      year = Number(cell.value);
      panel = "month";
      return null;
    },
    setValue(value) {
      selected = parseIsoDate(value);
      if (selected) {
        year = selected.getFullYear();
        month = selected.getMonth();
      }
      panel = "date";
    }
  };
}
var datePickerDef = defineComponent({
  name: "date-picker",
  parts: ["root", "head", "title", "switch", "nav", "week", "grid", "cells", "blank", "day", "cell"],
  settings: { radius: t.radius.sm, "today-ring": `inset 0 0 0 1px ${t.border.strong}` }
});
var CHOOSE_MONTH = msg("ui.datePicker.chooseMonth", "Choose month");
var CHOOSE_YEAR = msg("ui.datePicker.chooseYear", "Choose year");
var injectStyles = defineStyles(
  "vela-date-picker-styles",
  css`@layer vela.ui{[data-slot=date-picker]{color:${t.fg};font:14px ${t.font};-webkit-user-select:none;user-select:none}[data-slot=date-picker-head]{justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;display:flex}[data-slot=date-picker-title]{flex:1;justify-content:center;align-items:center;gap:2px;min-width:0;display:flex}[data-slot=date-picker-switch]{color:${t.fg.bright};font:inherit;border-radius:${datePickerDef.vars.radius};cursor:pointer;background:0 0;border:none;padding:2px 6px;font-size:14px;font-weight:600}[data-slot=date-picker-switch]:disabled{cursor:default}[data-slot=date-picker-switch]:not(:disabled):hover{background:${t.hover}}[data-slot=date-picker-nav]{width:24px;height:24px;color:${t.fg.muted};border-radius:${datePickerDef.vars.radius};cursor:pointer;background:0 0;border:none;justify-content:center;align-items:center;padding:0;font-size:14px;display:inline-flex}[data-slot=date-picker-nav]:hover{background:${t.hover};color:${t.fg.bright}}[data-slot=date-picker-week],[data-slot=date-picker-grid]{grid-template-columns:repeat(7,28px);gap:2px}[data-slot=date-picker-week]:where(:not([hidden])),[data-slot=date-picker-grid]{display:grid}[data-slot=date-picker-week]{color:${t.fg.muted};text-align:center;margin-bottom:4px;font-size:11px}[data-slot=date-picker-week]>span{line-height:20px}[data-slot=date-picker-blank]{width:28px;height:28px}[data-slot=date-picker-day]{width:28px;height:28px;color:inherit;border-radius:${datePickerDef.vars.radius};cursor:pointer;font:inherit;background:0 0;border:none;padding:0;font-size:14px}[data-slot=date-picker-day]:hover{background:${t.hover}}[data-slot=date-picker-day][data-checked]{background:${t.hover.strong};color:${t.fg.bright}}[data-slot=date-picker-day][data-today]:not([data-checked]){box-shadow:${datePickerDef.vars["today-ring"]}}[data-slot=date-picker-cells]{grid-template-columns:repeat(3,1fr);gap:4px;width:208px;display:grid}[data-slot=date-picker-cell]{height:36px;color:inherit;border-radius:${datePickerDef.vars.radius};cursor:pointer;font:inherit;background:0 0;border:none;padding:0 4px;font-size:14px}[data-slot=date-picker-cell]:hover{background:${t.hover}}[data-slot=date-picker-cell][data-checked]{background:${t.hover.strong};color:${t.fg.bright}}[data-slot=date-picker-cell][data-today]:not([data-checked]){box-shadow:${datePickerDef.vars["today-ring"]}}[data-slot=date-picker-cell][data-outside]{opacity:.45}}`
);
var DatePicker = class {
  constructor(opts = {}) {
    this.opts = opts;
    const doc = document;
    injectStyles(doc);
    this.ctrl = datePickerController(opts);
    const button = (className, part) => h("button", { className, slot: part, attrs: { type: "button" } });
    this.prev = button("vela-date-picker-nav", datePickerDef.slot("nav"));
    this.prev.append(iconEl("chevron-left", doc));
    this.next = button("vela-date-picker-nav", datePickerDef.slot("nav"));
    this.next.append(iconEl("chevron-right", doc));
    const i18n = opts.i18n ?? null;
    this.monthBtn = button("vela-date-picker-switch", datePickerDef.slot("switch"));
    this.monthBtn.setAttribute("aria-label", textOf(i18n, CHOOSE_MONTH));
    this.yearBtn = button("vela-date-picker-switch", datePickerDef.slot("switch"));
    this.yearBtn.setAttribute("aria-label", textOf(i18n, CHOOSE_YEAR));
    const title = h("div", { className: "vela-date-picker-title", slot: datePickerDef.slot("title") }, this.ctrl.yearFirst ? [this.yearBtn, this.monthBtn] : [this.monthBtn, this.yearBtn]);
    const head = h("div", { className: "vela-date-picker-head", slot: datePickerDef.slot("head") }, this.prev, title, this.next);
    this.week = h(
      "div",
      { className: "vela-date-picker-week", slot: datePickerDef.slot("week") },
      this.ctrl.weekdays().map((d) => h("span", { text: d }))
    );
    this.grid = h("div");
    const on = (el, run) => el.addEventListener("click", (e) => {
      e.stopPropagation();
      run();
      this.paint();
    });
    on(this.prev, () => this.ctrl.step(-1));
    on(this.next, () => this.ctrl.step(1));
    on(this.monthBtn, () => this.ctrl.showMonths());
    on(this.yearBtn, () => this.ctrl.showYears());
    this.el = h("div", { className: "vela-date-picker", slot: datePickerDef.slot("root") }, head, this.week, this.grid);
    this.paint();
  }
  get value() {
    return this.ctrl.value;
  }
  /** Rewrite the selection without emitting (the calendar opens on its month). */
  setValue(value) {
    this.ctrl.setValue(value);
    this.paint();
  }
  destroy() {
  }
  paint() {
    const doc = this.el.ownerDocument;
    const head = this.ctrl.header();
    this.monthBtn.hidden = !head.monthVisible;
    this.monthBtn.textContent = head.month;
    this.yearBtn.textContent = head.year;
    this.yearBtn.disabled = head.yearDisabled;
    const nav = this.ctrl.navLabels();
    this.prev.setAttribute("aria-label", nav.prev);
    this.next.setAttribute("aria-label", nav.next);
    const dates = this.ctrl.panel === "date";
    this.week.hidden = !dates;
    this.grid.className = dates ? "vela-date-picker-grid" : "vela-date-picker-cells";
    this.grid.setAttribute("data-slot", datePickerDef.slot(dates ? "grid" : "cells"));
    this.grid.replaceChildren(...this.ctrl.cells().map((cell) => this.cellEl(doc, cell, dates)));
  }
  cellEl(doc, cell, dates) {
    if (cell.blank) return h("span", { className: "vela-date-picker-blank", slot: datePickerDef.slot("blank") });
    const b = h("button", {
      className: dates ? "vela-date-picker-day" : "vela-date-picker-cell",
      slot: datePickerDef.slot(dates ? "day" : "cell"),
      attrs: { type: "button" },
      data: { checked: cell.checked ? "1" : null, today: cell.today ? "1" : null, outside: cell.outside ? "1" : null },
      text: cell.label
    });
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      const picked = this.ctrl.choose(cell);
      if (picked) this.opts.onPick?.(picked);
      else this.paint();
    });
    return b;
  }
};
function createDatePicker(props = {}) {
  return new DatePicker(props);
}

export { DatePicker, createDatePicker, datePickerController, datePickerDef, isoDate, normalizeDateInput };
