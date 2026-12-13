import { showTip } from './chunk-A2FJ7Y7D.js';
import { kitTranslator } from './chunk-FVH6L7FM.js';
import { msg, textOf } from './chunk-FN2BUFNM.js';
import { h } from './chunk-Q6WTDVH6.js';
import { t } from './chunk-6QCILIT2.js';
import { defineComponent } from './chunk-VMCR3S2A.js';
import { defineStyles, css } from './chunk-XBEL4K33.js';
import './chunk-2GQIZM5Z.js';
import './chunk-BXMWQIBO.js';
import './chunk-X66RJAIS.js';

// src/components/treemap.ts
var treemapDef = defineComponent({
  name: "treemap",
  parts: ["root", "crumbs", "crumb", "map", "group", "group-name", "group-value", "tile", "tile-label", "tile-value", "legend", "legend-bar", "tip"],
  settings: {
    radius: t.radius.sm,
    up: t.up,
    down: t.down,
    "tile-bg": `color-mix(in srgb, ${t.fg.bright} 2.5%, ${t.surface})`,
    "tint-min": "3%",
    "tint-max": "25%",
    "hover-z": "1",
    "tip-radius": t.radius.md,
    "tip-bg": t.surface.elev,
    "tip-shadow": t.shadow,
    "tip-z": "2"
  }
});
function squarify(items, bounds) {
  const total = items.reduce((s, item) => s + Math.max(0, item.weight), 0);
  if (!total || bounds.w <= 0 || bounds.h <= 0) return [];
  const scale = bounds.w * bounds.h / total;
  let queue = items.filter((item) => item.weight > 0).map((item) => ({ item, area: item.weight * scale })).sort((a, b) => b.area - a.area);
  let { x, y, w, h: h2 } = bounds;
  const out = [];
  const worst = (row, side) => {
    const sum = row.reduce((s, r) => s + r.area, 0);
    const max = Math.max(...row.map((r) => r.area));
    const min = Math.min(...row.map((r) => r.area));
    return Math.max(side * side * max / (sum * sum), sum * sum / (side * side * min));
  };
  while (queue.length) {
    const side = Math.min(w, h2);
    const row = [queue[0]];
    let i = 1;
    while (i < queue.length && worst([...row, queue[i]], side) <= worst(row, side)) row.push(queue[i++]);
    queue = queue.slice(i);
    const sum = row.reduce((s, r) => s + r.area, 0);
    if (w >= h2) {
      const cw = sum / h2;
      let cy = y;
      for (const r of row) {
        const ch = r.area / cw;
        out.push({ ...r.item, x, y: cy, w: cw, h: ch });
        cy += ch;
      }
      x += cw;
      w -= cw;
    } else {
      const rh = sum / w;
      let cx = x;
      for (const r of row) {
        const rw = r.area / rh;
        out.push({ ...r.item, x: cx, y, w: rw, h: rh });
        cx += rw;
      }
      y += rh;
      h2 -= rh;
    }
  }
  return out;
}
var TEXT = {
  all: msg("ui.treemap.all", "All"),
  zoomIn: msg("ui.treemap.zoomIn", "Zoom in")
};
var HEADER = 16;
var HEADED = { w: 80, h: 64 };
var injectStyles = defineStyles(
  "vela-ui-treemap",
  css`@layer vela.ui{[data-slot=treemap]{width:100%;height:100%;min-height:0;color:${t.fg};font-size:${t.fontSize.sm};position:relative}[data-slot=treemap]:where(:not([hidden])){flex-direction:column;gap:8px;display:flex}[data-slot=treemap-crumbs]{min-height:22px;color:${t.fg.muted};flex-wrap:wrap;align-items:center;gap:2px;font-size:12px;display:flex}[data-slot=treemap-crumb]{all:unset;border-radius:${treemapDef.vars.radius};cursor:pointer;padding:2px 6px}[data-slot=treemap-crumb]:hover{background:${t.hover};color:${t.fg.bright}}[data-slot=treemap-crumb]:focus-visible{outline:2px solid ${t.focus}}[data-slot=treemap-crumb][aria-current]{cursor:default;color:${t.fg.bright};background:0 0;font-weight:600}[data-slot=treemap-crumb]:not(:first-child):before{content:"›";color:${t.fg.faint};margin-inline-end:8px}[data-slot=treemap-map]{isolation:isolate;flex:auto;min-height:0;position:relative}[data-slot=treemap-group]{all:unset;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;height:16px;color:${t.fg.muted};transition:left ${t.dur.med} ${t.ease}, top ${t.dur.med} ${t.ease}, width ${t.dur.med} ${t.ease};align-items:center;gap:6px;padding-inline:2px;font-size:9px;font-weight:500;display:flex;position:absolute;overflow:hidden}[data-slot=treemap-group][data-drill]{border-radius:${treemapDef.vars.radius};cursor:zoom-in}[data-slot=treemap-group][data-drill]:hover{color:${t.fg.bright};background:${t.hover}}[data-slot=treemap-group]:focus-visible{outline:2px solid ${t.focus}}[data-slot=treemap-group-name]{text-overflow:ellipsis;overflow:hidden}[data-slot=treemap-group-value]{font-variant-numeric:tabular-nums;margin-inline-start:auto}[data-slot=treemap-group-value][data-tone=up]{color:${treemapDef.vars.up}}[data-slot=treemap-group-value][data-tone=down]{color:${treemapDef.vars.down}}[data-slot=treemap-tile]{all:unset;--_tone:${t.fg.muted};--_tint:calc(${treemapDef.vars["tint-min"]} + (${treemapDef.vars["tint-max"]} - ${treemapDef.vars["tint-min"]}) * var(--_level,0));border:1px solid color-mix(in srgb, var(--_tone) calc(var(--_tint) * .8), ${t.border});border-radius:${treemapDef.vars.radius};background:color-mix(in srgb, var(--_tone) var(--_tint), ${treemapDef.vars["tile-bg"]});text-align:center;cursor:pointer;transition:left ${t.dur.med} ${t.ease}, top ${t.dur.med} ${t.ease}, width ${t.dur.med} ${t.ease}, height ${t.dur.med} ${t.ease}, background-color ${t.dur.med} linear, scale ${t.dur.fast} ${t.ease};flex-direction:column;justify-content:center;align-items:center;gap:1px;display:flex;position:absolute;overflow:hidden}[data-slot=treemap-tile][data-tone=up]{--_tone:${treemapDef.vars.up}}[data-slot=treemap-tile][data-tone=down]{--_tone:${treemapDef.vars.down}}[data-slot=treemap-tile][data-tone=custom]{--_tone:var(--_color)}[data-slot=treemap-tile][data-tone=none]{--_tint:0%}[data-slot=treemap-tile]:hover{z-index:${treemapDef.vars["hover-z"]};border-color:${t.fg.bright};scale:1.04}[data-slot=treemap-tile]:focus-visible{z-index:${treemapDef.vars["hover-z"]};outline:2px solid ${t.focus}}[data-slot=treemap-tile][data-selected]{border-color:${t.fg.bright};outline:1px solid ${t.fg.bright}}[data-slot=treemap-tile-label]{text-overflow:ellipsis;white-space:nowrap;max-width:100%;color:${t.fg.bright};font-weight:600;line-height:1.1;overflow:hidden}[data-slot=treemap-tile-value]{white-space:nowrap;font-variant-numeric:tabular-nums;color:${t.fg.bright};opacity:.92}[data-slot=treemap-legend]{font-variant-numeric:tabular-nums;color:${t.fg.muted};grid-template-columns:auto 1fr auto;align-items:center;gap:8px;font-size:10px;display:grid}[data-slot=treemap-legend-bar]{border:1px solid ${t.border};background:linear-gradient(to right, color-mix(in srgb, ${treemapDef.vars.down} 70%, ${treemapDef.vars["tile-bg"]}), ${treemapDef.vars["tile-bg"]}, color-mix(in srgb, ${treemapDef.vars.up} 70%, ${treemapDef.vars["tile-bg"]}));border-radius:999px;height:6px}[data-slot=treemap-tip]{z-index:${treemapDef.vars["tip-z"]};pointer-events:none;border:1px solid ${t.border};border-radius:${treemapDef.vars["tip-radius"]};background:${treemapDef.vars["tip-bg"]};box-shadow:${treemapDef.vars["tip-shadow"]};color:${t.fg.bright};white-space:nowrap;font-variant-numeric:tabular-nums;transition:left ${t.dur.fast} ease-out, top ${t.dur.fast} ease-out;gap:2px;padding:8px;font-size:12px;line-height:1.35;position:absolute;top:0}[data-slot=treemap-tip]:where(:not([hidden])){display:grid}[data-slot=treemap-tip][data-instant]{transition:none}[data-slot=treemap-tip] [data-tone=up]{color:${treemapDef.vars.up}}[data-slot=treemap-tip] [data-tone=down]{color:${treemapDef.vars.down}}[data-slot=treemap-tip] small{color:${t.fg.muted}}}`
);
var weightOf = (item) => item.children ? item.children.reduce((s, c) => s + weightOf(c), 0) : Math.max(0, item.weight ?? 1);
function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = (sorted.length - 1) / 2;
  return (sorted[Math.floor(mid)] + sorted[Math.ceil(mid)]) / 2;
}
var toneOf = (value) => value === null ? "none" : value > 0 ? "up" : value < 0 ? "down" : "flat";
var defaultFormat = (value) => `${value > 0 ? "+" : ""}${value.toFixed(2)}`;
var TreemapImpl = class {
  constructor(props) {
    this.props = props;
    this.values = /* @__PURE__ */ new Map();
    this.tiles = /* @__PURE__ */ new Map();
    this.groups = /* @__PURE__ */ new Map();
    /** The zoomed groups' ids, outermost first. */
    this.zoom = [];
    /** The tile that takes the map's tab stop. */
    this.current = null;
    /** The tile the readout describes. */
    this.tipFor = null;
    this.box = { w: 0, h: 0 };
    injectStyles(document);
    this.i18n = props.i18n ?? kitTranslator();
    this.gap = Math.max(0, props.gap ?? 3);
    this.items = props.items ?? [];
    this.selected = props.selected ?? null;
    this.map = h("div", { slot: treemapDef.slot("map"), attrs: { role: "group", dir: "ltr", "aria-label": props.label ?? null } });
    this.tip = h("div", { slot: treemapDef.slot("tip"), attrs: { "aria-hidden": "true" } });
    this.tip.hidden = true;
    this.crumbs = props.drill ? h("nav", { slot: treemapDef.slot("crumbs") }) : null;
    let legendEl = null;
    if (props.legend) {
      const low = h("span");
      const high = h("span");
      legendEl = h("div", { slot: treemapDef.slot("legend"), attrs: { "aria-hidden": "true", dir: "ltr" } }, low, h("i", { slot: treemapDef.slot("legend-bar") }), high);
      this.legend = { low, high };
    } else this.legend = null;
    this.el = h("div", { className: props.className, slot: treemapDef.slot("root") }, this.crumbs, this.map, legendEl, this.tip);
    this.map.addEventListener("keydown", (e) => this.onKey(e));
    this.map.addEventListener("pointerleave", () => this.hideTip());
    this.el.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || this.zoom.length === 0) return;
      e.preventDefault();
      e.stopPropagation();
      this.setZoom(this.zoom.slice(0, -1), true);
    });
    this.ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.measure()) : null;
    this.ro?.observe(this.map);
    this.renderCrumbs();
    this.layout();
  }
  setData(items) {
    this.items = items;
    this.values.clear();
    const zoom = [];
    let level = items;
    for (const id of this.zoom) {
      const group = level.find((item) => item.id === id && item.children);
      if (!group) break;
      zoom.push(id);
      level = group.children;
    }
    const changed = zoom.length !== this.zoom.length;
    this.zoom = zoom;
    this.renderCrumbs();
    this.layout();
    if (changed) this.props.onDrill?.(this.zoomPath());
  }
  setValues(values) {
    const entries = values instanceof Map ? values.entries() : Object.entries(values);
    for (const [id, value] of entries) this.values.set(id, value);
    this.paint();
  }
  setSelected(id) {
    this.selected = id;
    for (const [key, tile] of this.tiles) tile.el.toggleAttribute("data-selected", key === id);
  }
  drillTo(id) {
    if (id === null) {
      this.setZoom([], true);
      return;
    }
    const path = this.pathTo(id, this.items, []);
    if (path) this.setZoom([...path.map((g) => g.id), id], true);
  }
  destroy() {
    this.ro?.disconnect();
    this.el.remove();
  }
  pathTo(id, level, above) {
    for (const item of level) {
      if (!item.children) continue;
      if (item.id === id) return above;
      const found = this.pathTo(id, item.children, [...above, item]);
      if (found) return found;
    }
    return null;
  }
  /** The zoomed groups, outermost first. */
  zoomPath() {
    const path = [];
    let level = this.items;
    for (const id of this.zoom) {
      const group = level.find((item) => item.id === id);
      if (!group?.children) break;
      path.push(group);
      level = group.children;
    }
    return path;
  }
  setZoom(zoom, announce) {
    if (zoom.join("\0") === this.zoom.join("\0")) return;
    this.zoom = zoom;
    this.current = null;
    this.hideTip();
    this.renderCrumbs();
    this.layout();
    if (announce) this.props.onDrill?.(this.zoomPath());
  }
  renderCrumbs() {
    if (!this.crumbs) return;
    const path = this.zoomPath();
    const entries = [{ label: this.props.rootLabel ?? textOf(this.i18n, TEXT.all), zoom: [] }];
    path.forEach((group, i) => entries.push({ label: group.label, zoom: this.zoom.slice(0, i + 1) }));
    this.crumbs.replaceChildren(
      ...entries.map((entry, i) => {
        const last = i === entries.length - 1;
        return h("button", {
          slot: treemapDef.slot("crumb"),
          text: entry.label,
          attrs: { type: "button", "aria-current": last ? "true" : null, tabindex: last ? "-1" : null },
          on: { click: () => !last && this.setZoom(entry.zoom, true) }
        });
      })
    );
  }
  measure() {
    const w = this.map.clientWidth;
    const hh = this.map.clientHeight;
    if (Math.abs(w - this.box.w) < 0.5 && Math.abs(hh - this.box.h) < 0.5) return;
    this.box = { w, h: hh };
    this.layout();
  }
  /** The items on the map: the zoomed group's, or the top level's. */
  level() {
    const path = this.zoomPath();
    return { items: path.length > 0 ? path[path.length - 1].children : this.items, path };
  }
  place(items, bounds, path, groups, tiles) {
    const half = this.gap / 2;
    for (const r of squarify(
      items.map((item) => ({ item, weight: weightOf(item) })),
      bounds
    )) {
      const box = { x: r.x + half, y: r.y + half, w: Math.max(0, r.w - this.gap), h: Math.max(0, r.h - this.gap) };
      if (r.item.children) {
        const headed = box.w >= HEADED.w && box.h >= HEADED.h;
        if (headed) groups.push({ item: r.item, path, ...box, h: HEADER });
        const top = headed ? HEADER : 0;
        this.place(r.item.children, { x: box.x, y: box.y + top, w: box.w, h: box.h - top }, [...path, r.item], groups, tiles);
      } else tiles.push({ item: r.item, path, ...box });
    }
  }
  layout() {
    const level = this.level();
    const groups = [];
    const tiles = [];
    this.place(level.items, { x: 0, y: 0, w: this.box.w, h: this.box.h }, level.path, groups, tiles);
    const nextGroups = /* @__PURE__ */ new Map();
    for (const placed of groups) {
      const view = this.groups.get(placed.item.id) ?? this.groupView(placed);
      view.placed = placed;
      view.el.firstElementChild.textContent = placed.item.label;
      position(view.el, placed);
      nextGroups.set(placed.item.id, view);
    }
    const nextTiles = /* @__PURE__ */ new Map();
    for (const placed of tiles) {
      const old = this.tiles.get(placed.item.id);
      const view = old ?? this.tileView(placed);
      view.placed = placed;
      this.fitTile(view);
      position(view.el, placed);
      nextTiles.set(placed.item.id, view);
    }
    for (const [id, view] of this.groups) if (!nextGroups.has(id)) view.el.remove();
    for (const [id, view] of this.tiles) if (!nextTiles.has(id)) view.el.remove();
    this.groups = nextGroups;
    this.tiles = nextTiles;
    const order = [];
    const headerOf = new Map(groups.map((g) => [g.item.id, nextGroups.get(g.item.id).el]));
    const written = /* @__PURE__ */ new Set();
    for (const placed of tiles) {
      for (const group of placed.path) {
        const header = headerOf.get(group.id);
        if (header && !written.has(group.id)) {
          written.add(group.id);
          order.push(header);
        }
      }
      order.push(nextTiles.get(placed.item.id).el);
    }
    const children = this.map.children;
    const same = children.length === order.length && order.every((node, i) => children[i] === node);
    if (!same) this.map.replaceChildren(...order);
    if (this.current === null || !this.tiles.has(this.current)) this.current = tiles[0]?.item.id ?? null;
    for (const [id, tile] of this.tiles) {
      tile.el.tabIndex = id === this.current ? 0 : -1;
      tile.el.toggleAttribute("data-selected", id === this.selected);
    }
    this.paint();
  }
  groupView(placed) {
    const name = h("span", { slot: treemapDef.slot("group-name") });
    const value = h("span", { slot: treemapDef.slot("group-value") });
    const drill = this.props.drill === true;
    const el = drill ? h(
      "button",
      {
        slot: treemapDef.slot("group"),
        data: { drill: true },
        attrs: { type: "button", title: textOf(this.i18n, TEXT.zoomIn) }
      },
      name,
      value
    ) : h("div", { slot: treemapDef.slot("group") }, name, value);
    const view = { el, value, placed };
    if (drill) el.addEventListener("click", () => this.drillTo(view.placed.item.id));
    return view;
  }
  tileView(placed) {
    const el = h("button", { slot: treemapDef.slot("tile"), attrs: { type: "button" } });
    const view = { el, label: null, value: null, placed };
    el.addEventListener("click", () => this.choose(view));
    el.addEventListener("focus", () => {
      this.current = view.placed.item.id;
      for (const tile of this.tiles.values()) tile.el.tabIndex = tile === view ? 0 : -1;
      this.showTipFor(view);
    });
    el.addEventListener("blur", () => this.hideTip());
    el.addEventListener("pointerenter", () => this.showTipFor(view));
    return view;
  }
  /** Text sized to the tile: the label from a small tile up, the value from a larger one. */
  fitTile(view) {
    const { w, h: ht } = view.placed;
    const font = Math.max(10, Math.min(18, Math.min(w, ht) / 4.2));
    const showLabel = w > 34 && ht > 20;
    const showValue = w > 48 && ht > 38;
    if (showLabel && !view.label) view.label = h("span", { slot: treemapDef.slot("tile-label") });
    if (!showLabel) view.label = null;
    if (showValue && !view.value) view.value = h("span", { slot: treemapDef.slot("tile-value") });
    if (!showValue) view.value = null;
    if (view.label) {
      view.label.textContent = view.placed.item.label;
      view.label.style.fontSize = `${font}px`;
    }
    if (view.value) view.value.style.fontSize = `${Math.max(9.5, font * 0.72)}px`;
    const parts = [view.label, view.value].filter((part) => part !== null);
    if (parts.length !== view.el.childElementCount || parts.some((part, i) => view.el.children[i] !== part)) view.el.replaceChildren(...parts);
  }
  valueOf(item) {
    const value = this.values.has(item.id) ? this.values.get(item.id) : item.value ?? null;
    return value === null || !Number.isFinite(value) ? null : value;
  }
  leafValues(item) {
    if (!item.children) {
      const value = this.valueOf(item);
      return value === null ? [] : [value];
    }
    return item.children.flatMap((child) => this.leafValues(child));
  }
  groupFigure(group) {
    const mode = this.props.groupValue ?? "median";
    if (mode === "none") return null;
    const values = this.leafValues(group);
    if (typeof mode === "function") return mode(values, group);
    if (values.length === 0) return null;
    if (mode === "sum") return values.reduce((s, v) => s + v, 0);
    if (mode === "mean") return values.reduce((s, v) => s + v, 0) / values.length;
    return median(values);
  }
  format(value) {
    return (this.props.format ?? defaultFormat)(value);
  }
  paint() {
    let largest = 0;
    for (const tile of this.tiles.values()) largest = Math.max(largest, Math.abs(this.valueOf(tile.placed.item) ?? 0));
    const domain = this.props.domain !== void 0 && this.props.domain > 0 ? this.props.domain : largest;
    for (const tile of this.tiles.values()) {
      const item = tile.placed.item;
      const value = this.valueOf(item);
      if (item.color !== void 0) {
        tile.el.dataset.tone = "custom";
        tile.el.style.setProperty("--_color", item.color);
      } else tile.el.dataset.tone = toneOf(value);
      tile.el.style.setProperty("--_level", value === null || domain === 0 ? "0" : String(Math.min(Math.abs(value) / domain, 1)));
      const text = value === null ? "" : this.format(value);
      if (tile.value) tile.value.textContent = text;
      tile.el.setAttribute("aria-label", text === "" ? item.label : `${item.label} ${text}`);
    }
    for (const group of this.groups.values()) {
      const figure = this.groupFigure(group.placed.item);
      group.value.textContent = figure === null ? "" : this.format(figure);
      group.value.dataset.tone = toneOf(figure);
      const name = group.placed.item.label;
      group.el.setAttribute("aria-label", figure === null ? name : `${name} ${this.format(figure)}`);
    }
    if (this.legend) {
      this.legend.low.textContent = domain > 0 ? this.format(-domain) : "";
      this.legend.high.textContent = domain > 0 ? this.format(domain) : "";
    }
    const shown = this.tipFor !== null ? this.tiles.get(this.tipFor) : void 0;
    if (shown) this.showTipFor(shown);
    else this.hideTip();
  }
  choose(view) {
    this.props.onSelect?.(view.placed.item, view.placed.path);
  }
  tipContent(view) {
    const { item, path } = view.placed;
    if (this.props.tip === false) return null;
    if (this.props.tip) return this.props.tip(item, path);
    const value = this.valueOf(item);
    return h(
      "div",
      {},
      h("div", {}, h("b", { text: item.label }), value === null ? null : h("span", { text: ` ${this.format(value)}`, data: { tone: toneOf(value) } })),
      path.length > 0 ? h("small", { text: path.map((g) => g.label).join(" \u203A ") }) : null
    );
  }
  showTipFor(view) {
    const content = this.tipContent(view);
    if (content === null) return;
    this.tipFor = view.placed.item.id;
    const { x, y, w, h: ht } = view.placed;
    showTip(this.tip, content, { w: this.el.clientWidth, h: this.el.clientHeight }, this.map.offsetLeft + x + w / 2, this.map.offsetTop + y + ht / 2);
  }
  hideTip() {
    this.tipFor = null;
    this.tip.hidden = true;
  }
  /** Arrows move to the nearest tile that way, Home and End to the first and the last. */
  onKey(e) {
    const from = this.current !== null ? this.tiles.get(this.current) : void 0;
    if (!from || !(e.target instanceof HTMLElement) || e.target.dataset.slot !== treemapDef.slot("tile")) return;
    const list = [...this.tiles.values()];
    let next;
    if (e.key === "Home") next = list[0];
    else if (e.key === "End") next = list[list.length - 1];
    else {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
      if (!dir) return;
      const cx = from.placed.x + from.placed.w / 2;
      const cy = from.placed.y + from.placed.h / 2;
      let best = Infinity;
      for (const tile of list) {
        if (tile === from) continue;
        const dx = tile.placed.x + tile.placed.w / 2 - cx;
        const dy = tile.placed.y + tile.placed.h / 2 - cy;
        const along = dx * dir[0] + dy * dir[1];
        if (along <= 0) continue;
        const across = Math.abs(dx * dir[1] - dy * dir[0]);
        const score = along + across * 2;
        if (score < best) {
          best = score;
          next = tile;
        }
      }
    }
    if (!next) return;
    e.preventDefault();
    next.el.focus();
  }
};
function position(el, box) {
  el.style.left = `${box.x}px`;
  el.style.top = `${box.y}px`;
  el.style.width = `${box.w}px`;
  el.style.height = `${box.h}px`;
}
function createTreemap(props = {}) {
  return new TreemapImpl(props);
}

export { createTreemap, squarify, treemapDef };
