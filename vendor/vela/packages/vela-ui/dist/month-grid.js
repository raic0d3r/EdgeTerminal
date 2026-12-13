import { calendarSettings, weekdayNames, longDate, plainInteger } from './chunk-GVRX3UAV.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/month-grid.ts
var monthGridDef = defineComponent({
  name: "month-grid",
  parts: ["root", "weekday", "day", "date", "value", "detail", "blank"],
  settings: { radius: "8px", "day-height": "56px", gap: "4px", "selected-ring": `inset 0 0 0 1px ${t.selected.bg}` }
});
var injectStyles = defineStyles(
  "vela-ui-month-grid",
  css`@layer vela.ui{[data-slot=month-grid]{min-width:0}[data-slot=month-grid]:where(:not([hidden])){gap:${monthGridDef.vars.gap};grid-template-columns:repeat(7,minmax(0,1fr));display:grid}[data-slot=month-grid-weekday]{color:${t.fg.muted};letter-spacing:.06em;text-align:center;text-transform:uppercase;padding:4px 0;font-size:10px;font-weight:500}[data-slot=month-grid-blank],[data-slot=month-grid-day]{min-width:0;min-height:${monthGridDef.vars["day-height"]};border-radius:${monthGridDef.vars.radius}}[data-slot=month-grid-day]{all:unset;box-sizing:border-box;min-width:0;min-height:${monthGridDef.vars["day-height"]};border:1px solid ${t.border.faint};border-radius:${monthGridDef.vars.radius};background:color-mix(in srgb, ${t.fg.bright} 2%, transparent);text-align:start;font-variant-numeric:tabular-nums;transition:border-color ${t.dur.fast} ease;padding:5px;overflow:hidden}[data-slot=month-grid-day]:where(:not([hidden])){flex-direction:column;gap:1px;display:flex}[data-slot=month-grid-day][data-tone=profit]{border-color:color-mix(in srgb, ${t.profit} 40%, transparent);background:color-mix(in srgb, ${t.profit} 10%, transparent)}[data-slot=month-grid-day][data-tone=loss]{border-color:color-mix(in srgb, ${t.loss} 40%, transparent);background:color-mix(in srgb, ${t.loss} 10%, transparent)}[data-slot=month-grid-day][data-tone=neutral]{border-color:${t.border};background:${t.hover}}[data-slot=month-grid-day][type=button]{cursor:pointer}[data-slot=month-grid-day][data-checked]{border-color:${t.selected.bg};box-shadow:${monthGridDef.vars["selected-ring"]}}[data-slot=month-grid-day]:focus-visible{outline:2px solid ${t.focus};outline-offset:1px}[data-slot=month-grid-day][type=button]:not([data-checked]):hover{border-color:${t.border.strong}}[data-slot=month-grid-date]{color:${t.fg.muted};font-size:10px;line-height:12px}[data-slot=month-grid-date]:is([data-today]>*){color:${t.fg.bright};font-weight:600}[data-slot=month-grid-value],[data-slot=month-grid-detail]{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}[data-slot=month-grid-value]{color:${t.fg.bright};margin-top:auto;font-size:11px;font-weight:500;line-height:14px}[data-slot=month-grid-value]:is([data-tone=profit]>*){color:${t.profit}}[data-slot=month-grid-value]:is([data-tone=loss]>*){color:${t.loss}}[data-slot=month-grid-detail]{color:${t.fg.muted};font-size:9px;line-height:12px}}`
);
var MONTH = /^(\d{4})-(\d{2})$/;
var pad = (n) => String(n).padStart(2, "0");
var MonthGridImpl = class {
  constructor(props) {
    this.props = props;
    /** The day that takes Tab into the grid, and keeps it while the arrow keys move. */
    this.focusDate = null;
    this.onClick = (e) => {
      const day = this.dayOf(e.target);
      if (day) this.choose(day);
    };
    this.onKey = (e) => {
      const day = this.dayOf(e.target);
      if (!day) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.choose(day);
        return;
      }
      const rtl = getComputedStyle(this.el).direction === "rtl";
      const n = Number(day.dataset.date.slice(8));
      const column = (Array.prototype.indexOf.call(this.el.children, day) - 7) % 7;
      const moves = {
        ArrowLeft: rtl ? 1 : -1,
        ArrowRight: rtl ? -1 : 1,
        ArrowUp: -7,
        ArrowDown: 7,
        Home: -column,
        End: 6 - column
      };
      const move = moves[e.key];
      if (move === void 0) return;
      e.preventDefault();
      const last = this.el.querySelectorAll("[data-date]").length;
      const next = e.key === "Home" || e.key === "End" ? Math.min(last, Math.max(1, n + move)) : n + move;
      const target = this.el.querySelector(`[data-date="${this.shown}-${pad(next)}"]`);
      if (!target) return;
      this.roveTo(target.dataset.date);
      target.focus();
    };
    injectStyles(document);
    const i18n = props.i18n ?? kitTranslator();
    this.settings = calendarSettings(i18n);
    this.weekStart = i18n?.weekStart ?? 0;
    this.shown = MONTH.test(props.month) ? props.month : props.month.slice(0, 7);
    this.days = props.days ?? {};
    this.selected = props.selected ?? null;
    this.today = props.today ?? null;
    this.el = h("div", { className: props.className, slot: monthGridDef.slot("root") });
    if (props.onSelect) {
      this.el.addEventListener("click", this.onClick);
      this.el.addEventListener("keydown", this.onKey);
    }
    this.render();
  }
  get month() {
    return this.shown;
  }
  setMonth(month) {
    this.shown = month;
    this.focusDate = null;
    this.render();
  }
  setDays(days) {
    this.days = days;
    this.render();
  }
  setSelected(date) {
    this.selected = date;
    this.render();
  }
  destroy() {
    this.el.removeEventListener("click", this.onClick);
    this.el.removeEventListener("keydown", this.onKey);
  }
  dayOf(target) {
    const day = target instanceof Element ? target.closest(`[data-slot="${monthGridDef.slot("day")}"]`) : null;
    return day && this.el.contains(day) ? day : null;
  }
  choose(day) {
    const date = day.dataset.date;
    this.roveTo(date);
    this.props.onSelect?.(date);
  }
  roveTo(date) {
    this.focusDate = date;
    for (const el of this.el.querySelectorAll("[data-date]")) el.tabIndex = el.dataset.date === date ? 0 : -1;
  }
  render() {
    const m = MONTH.exec(this.shown);
    if (!m) {
      this.el.replaceChildren();
      return;
    }
    const year = Number(m[1]);
    const month = Number(m[2]) - 1;
    const names = weekdayNames(this.settings);
    const startPad = (new Date(Date.UTC(year, month, 1)).getUTCDay() - this.weekStart + 7) % 7;
    const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const endPad = (7 - (startPad + count) % 7) % 7;
    const clickable = !!this.props.onSelect;
    const blank = () => h("div", { slot: monthGridDef.slot("blank"), attrs: { "aria-hidden": "true" } });
    const cells = [];
    for (let i = 0; i < 7; i++) cells.push(h("div", { slot: monthGridDef.slot("weekday"), attrs: { "aria-hidden": "true" }, text: names[(this.weekStart + i) % 7] }));
    for (let i = 0; i < startPad; i++) cells.push(blank());
    const inMonth = (date) => !!date && date.startsWith(`${this.shown}-`);
    const rover = [this.focusDate, this.selected, this.today].find(inMonth) ?? `${this.shown}-01`;
    for (let d = 1; d <= count; d++) {
      const date = `${this.shown}-${pad(d)}`;
      const day = this.days[date];
      const label = day?.label ?? [longDate(this.settings, year, month, d), day?.value, day?.detail].filter(Boolean).join(", ");
      const current = date === this.selected ? "true" : date === this.today ? "date" : null;
      cells.push(
        h(
          clickable ? "button" : "div",
          {
            slot: monthGridDef.slot("day"),
            data: { date, tone: day?.tone ?? null, today: date === this.today, checked: date === this.selected },
            attrs: clickable ? { type: "button", tabindex: date === rover ? "0" : "-1", "aria-label": label, "aria-current": current } : void 0
          },
          h("span", { slot: monthGridDef.slot("date"), text: plainInteger(this.settings, d) }),
          day?.value ? h("span", { slot: monthGridDef.slot("value"), text: day.value }) : null,
          day?.detail ? h("span", { slot: monthGridDef.slot("detail"), text: day.detail }) : null
        )
      );
    }
    for (let i = 0; i < endPad; i++) cells.push(blank());
    const hadFocus = this.el.contains(document.activeElement);
    this.el.replaceChildren(...cells);
    if (hadFocus) this.el.querySelector('[tabindex="0"]')?.focus();
  }
};
function createMonthGrid(props) {
  return new MonthGridImpl(props);
}

export { createMonthGrid, monthGridDef };
