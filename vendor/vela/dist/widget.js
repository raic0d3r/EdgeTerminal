import { VelaWorkspace } from './chunk-NHFUYALY.js';
export { Bottombar, ChartContextMenu, DataWindow, IndicatorPicker, ObjectTree, PanelDock, RANGE_PRESETS, ShortcutsHelp, Statusline, SymbolPicker, TimeframeQuick, Topbar, Watermark, chartTimeframeOf, dataWindowSections, decimalsFor, decodeState, encodeState, filterSymbols, fmtChange, fmtPrice, localStorageAdapter, parseTimeframe, priceStyleLabel, resolveIndicators, sanitizeState, timeframeLabel, timeframeMs } from './chunk-NHFUYALY.js';
import './chunk-AOOH4S6Z.js';
export { CONTEXT_MENU_BUILTIN_ORDER, DEFAULT_PANEL_MAX_WIDTH, DEFAULT_PANEL_MIN_WIDTH, DEFAULT_PANEL_ORDER, DEFAULT_PANEL_WIDTH, OVERRIDABLE_TOPBAR_IDS, SIDEBAR_ACTIONS_SLOT, SIDEBAR_DEFAULT_BOTTOM, SIDEBAR_DEFAULT_TOP, SIDEBAR_PANELS_SLOT, SIDEBAR_SEPARATOR, SidePanel, TIMEZONES, TOPBAR_BUILTIN_IDS, TOPBAR_DEFAULT_LEFT, TOPBAR_DEFAULT_RIGHT, clampPanelWidth, composeSidebar, normalizeTimezone, pinnedTopbarActionIds, registerSidePanel, registerStatePersistence, registerSymbolRanking, registerWidgetAction, registerWidgetAttachment, resolveTopbarComposition, sidePanels, statePersistenceHandlers, symbolRanking, topbarActionOverride, topbarHas, tzButtonLabel, tzMenuLabel, tzOffset, unregisterSidePanel, unregisterStatePersistence, unregisterWidgetAction, unregisterWidgetAttachment, widgetActions, widgetAttachments } from './chunk-RD3I22C7.js';
import './chunk-LSLQHLRG.js';
import './chunk-QFAGOXE7.js';
import './chunk-W4EJWLEO.js';

// src/widget/VelaWidget.ts
var deprecationWarned = false;
var VelaWidget = class {
  constructor(container, opts) {
    if (!deprecationWarned) {
      deprecationWarned = true;
      console.warn(
        "[vela] VelaWidget is deprecated and will be removed in a future release. Use `new VelaWorkspace(container, { ...options, layout: false })` — pass `persist: 'vela-widget'` to keep the same stored state. " + (opts.urlState ? "The `urlState` option is no longer supported and was ignored." : "")
      );
    }
    const { urlState: _urlState, height: _height, persist, ...rest } = opts;
    this.ws = new VelaWorkspace(container, {
      ...rest,
      layout: false,
      // The widget's historical storage key — existing persisted state restores.
      persist: persist === true ? "vela-widget" : persist
    });
  }
  /** The shell root element (the workspace root; carries `vela-widget` as an alias). */
  get root() {
    this.ws.root.classList.add("vela-widget");
    return this.ws.root;
  }
  get keymap() {
    return this.ws.keymap;
  }
  /** The chart's unified undo timeline — resolve it fresh, never cache it. */
  get history() {
    return this.ws.active.history;
  }
  /** The inner headless chart. */
  get chart() {
    return this.ws.chart;
  }
  /** A fresh contribution context (the workspace's is a superset of the widget's). */
  context() {
    return this.ws.context();
  }
  refreshActions() {
    this.ws.refreshActions();
  }
  setSymbol(symbol) {
    this.ws.active.setSymbol(symbol);
  }
  setTimeframe(timeframe) {
    this.ws.active.setTimeframe(timeframe);
  }
  setSession(session) {
    this.ws.active.setSession(session);
  }
  setPriceStyle(style) {
    this.ws.active.setPriceStyle(style);
  }
  setWatermarkVisible(visible) {
    this.ws.active.setWatermarkVisible(visible);
  }
  setIndicatorTitlesVisible(visible) {
    this.ws.active.setIndicatorTitlesVisible(visible);
  }
  setIndicatorValuesVisible(visible) {
    this.ws.active.setIndicatorValuesVisible(visible);
  }
  setTheme(theme) {
    this.ws.setTheme(theme);
  }
  setTimezone(zone) {
    this.ws.setTimezone(zone);
  }
  /** The widget's translator (see `VelaWorkspace.i18n`). */
  get i18n() {
    return this.ws.i18n;
  }
  /** Change the language, direction or formatting at runtime (see `VelaWorkspace.setLocale`). */
  setLocale(next) {
    this.ws.setLocale(next);
  }
  applyRange(preset) {
    this.ws.active.applyRange(preset);
  }
  /** The unified state document (`layout: '1'`, one cell). */
  getState() {
    return this.ws.getState();
  }
  /** Restore a state document IN PLACE — the chart instance survives. */
  applyState(state) {
    this.ws.applyState(state);
  }
  on(event, handler) {
    if (event === "state:changed") return this.ws.on("state:changed", handler);
    if (event === "locale:changed") return this.ws.on("locale:changed", handler);
    return () => void 0;
  }
  destroy() {
    this.ws.destroy();
  }
};

export { VelaWidget };
