export { HEATMAP_PALETTES, HeatmapGrid, defineHeatmap, buildLut as heatmapLut, paletteStops as heatmapPaletteStops, iconMarkup, registerIcon } from './chunk-YSAOTTGY.js';
import './chunk-CHYGZ6Z7.js';
import { effectiveSession } from './chunk-AOOH4S6Z.js';
export { BarStore, CachingDataFeed, DARK_THEME, DataControl, DrawingToolbar, DrawingsControl, LIGHT_THEME, MarksControl, MultiProviderFeed, NativeRenderer, RendererControl, ReplayControl, TypedEventBus, Vela, registerTheme, registeredThemes, resolveTheme, sharedBarStore } from './chunk-AOOH4S6Z.js';
export { ACCENT, ACCENT_BRIGHT, BEARISH, BORDER_FIELDS, BULLISH, CATEGORICAL, CHIP_PLATE, CONTEXT_MENU_BUILTIN_ORDER, CROSSHAIR, CalloutBase, ClockCorrection, DEFAULT_PANEL_MAX_WIDTH, DEFAULT_PANEL_MIN_WIDTH, DEFAULT_PANEL_WIDTH, DataUnavailableError, Drawing, DrawingStore, FILL_FIELDS, FibLevels, FibRatios, GlyphStamp, HIGHLIGHT, HarmonicPattern, INFO, INVALID, LINE_FIELDS, MARKER, NEUTRAL, OVERRIDABLE_TOPBAR_IDS, PatternDrawing, PinnedLabel, RadialFib, SERIES_LINE, SESSION_OFF, SESSION_OVERNIGHT, SESSION_POST, SESSION_PRE, SIDEBAR_DEFAULT_BOTTOM, SIDEBAR_DEFAULT_TOP, SLATE, SLATE_DEEP, SecondClock, SegmentDrawing, ShapeDrawing, TEXT_FIELDS, TRADE_EXIT, TRADE_LONG, TRADE_SHORT, TwoPointLine, UnknownDrawing, VALID, WARNING, buildToolbar, categoricalColor, chartType, chartTypes, clampPanelWidth, clockCorrection, composeSidebar, createDrawing, defaultToolbar, defineDrawing, deserializeDrawing, distToPolyline, distToSegment, drawingActions, drawingTypes, extendRay, getDrawingType, getNativeIndicator, handleAt, hitShapes, indicatorSettings, inputDeltas, inputVisible, isBuiltinDrawingType, isDataUnavailableError, isNewerBar, isSameBar, isTickTimeframe, isVariableDurationTimeframe, legendActions, legendCallouts, lineValueAt, nativeIndicatorDescriptors, nativeIndicatorTypes, normalizeSettingsRow, onDrawingTypesChange, parseTickTimeframe, pointInBox, pointInCircle, pointInPolygon, priceStyleApplies, registerChartType, registerDefaultEngine, registerDrawingAction, registerDrawingGroup, registerDrawingType, registerIndicatorSettings, registerLegendAction, registerLegendCallout, registerNativeIndicator, registerRendererDefaults, registerRendererLayer, registerSeriesAdapter, registerShellDefaults, registerSidePanel, registerStatePersistence, registerSymbolRanking, registerWidgetAction, registerWidgetAttachment, rendererDefaults, rendererLayers, resolveEngines, reviveDrawing, seriesAdapters, seriesInScale, seriesShownOn, settingsRowValueKeys, shapeContext, shapesBounds, shellDefaults, shownPriceStyle, sidePanels, stableSeriesId, statePersistenceHandlers, symbolRanking, tickerModifierIds, timeframeToMs, topbarActionOverride, unregisterChartType, unregisterDefaultEngine, unregisterDrawingAction, unregisterDrawingGroup, unregisterDrawingType, unregisterIndicatorSettings, unregisterLegendAction, unregisterLegendCallout, unregisterNativeIndicator, unregisterRendererDefaults, unregisterRendererLayer, unregisterSeriesAdapter, unregisterShellDefaults, unregisterSidePanel, unregisterStatePersistence, unregisterWidgetAction, unregisterWidgetAttachment, usableShapes, widgetActions, widgetAttachments } from './chunk-RD3I22C7.js';
export { createTranslator, msg, registerLocale, registeredLocales, withValues } from './chunk-QFAGOXE7.js';
export { checkTheme, createTheme } from '@luxalgo/vela-ui/theme';

// src/core/replayTicks.ts
function lowerTimeframeTicks(chart, timeframe) {
  return async (bar, { end, signal }) => {
    const { symbol, session: shown } = chart.market;
    const resolved = symbol ? chart.data.resolve(symbol) : null;
    const provider = resolved ? chart.data.providerInstance(resolved.provider) : void 0;
    if (!resolved || !provider) return [];
    let session = shown;
    if (shown === "all" && symbol) {
      session = effectiveSession(shown, await chart.data.symbolInfo(symbol).catch(() => void 0));
      if (signal.aborted) return [];
    }
    const bars = await provider.getBars(resolved.ticker, timeframe, { from: bar.time, to: end - 1, ...session ? { session } : {} });
    if (signal.aborted) return [];
    return barsToTicks(bars.filter((b) => b.time >= bar.time && b.time < end));
  };
}
function barsToTicks(bars) {
  return bars.map((b) => ({
    price: b.close,
    open: b.open,
    high: b.high,
    low: b.low,
    ...b.volume === void 0 ? {} : { volume: b.volume }
  }));
}

export { barsToTicks, lowerTimeframeTicks };
