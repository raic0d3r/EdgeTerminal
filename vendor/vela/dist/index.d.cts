import { t as DrawingGroup, v as DrawingsDocument, w as Resolved, x as ReplayTick, D as DataControl, y as ReplayTickSource } from './contributions-DWbD4lwt.cjs';
export { B as BarsChangeReason, C as CellStateContext, z as CodeUpdateResult, A as ContextMenuPointer, F as ContextSelect, G as DataUnavailableDetails, H as DataUnavailableError, J as DataUnavailableReason, K as DockStripOptions, L as DockedPanelInfo, M as DockedStrip, O as DrawingActionDescriptor, P as DrawingActionSurface, Q as DrawingsControl, U as EngineAlert, X as EngineCapabilities, Y as EngineContextSnapshot, Z as EngineFactory, _ as EngineWarning, $ as ExecutionHandlers, a0 as ExecutionMarket, a1 as ExecutionRequest, a2 as ExecutionSession, E as ExternalIndicatorEntry, a3 as FetchSeries, a4 as FullscreenControl, a5 as IndicatorEventMap, I as IndicatorHandle, a6 as IndicatorSettingsDescriptor, a7 as IndicatorSummary, a8 as LegendActionDescriptor, a9 as LegendCalloutContent, aa as LegendCalloutDescriptor, ab as LegendCalloutItem, ac as LegendCalloutSpec, ad as LegendIndicatorInfo, ae as MarksControl, N as NativeIndicator, e as NativeIndicatorContext, f as NativeIndicatorDescriptor, g as NativeIndicatorInfo, h as NativeIndicatorOutput, af as OVERRIDABLE_TOPBAR_IDS, ag as PanelDockView, ah as ParsedSymbol, ai as PreparedScript, aj as RendererControl, b as ReplayBounds, ak as ReplayControl, al as ReplayEndReason, am as ReplayStartOptions, R as ReplayState, an as RunIndicatorResult, ao as SIDEBAR_DEFAULT_BOTTOM, ap as SIDEBAR_DEFAULT_TOP, aq as SceneInspection, d as ScriptRun, ar as ScriptRunCause, as as ScriptRunResult, S as ScriptingEngine, at as SidePanelButton, i as SidePanelDescriptor, j as SidePanelHandle, k as SidePanelHeader, a as SidebarComposition, au as SidebarControl, av as StatePersistenceHandler, aw as StrategyFill, ax as StrategyState, ay as StrategyTrade, az as SymbolRankingHook, aA as TopbarItemId, aB as TopbarItems, aC as TypedEventBus, V as Vela, aD as VelaDeps, c as VelaEventMap, aE as VisibleBarRange, aF as WidgetActionDescriptor, aG as WidgetActionTarget, aH as WidgetAttachment, W as WidgetContext, aI as composeSidebar, aJ as drawingActions, l as getNativeIndicator, aK as indicatorSettings, aL as isDataUnavailableError, aM as legendActions, aN as legendCallouts, n as nativeIndicatorDescriptors, m as nativeIndicatorTypes, aO as registerDefaultEngine, aP as registerDrawingAction, aQ as registerIndicatorSettings, aR as registerLegendAction, aS as registerLegendCallout, r as registerNativeIndicator, o as registerSidePanel, aT as registerStatePersistence, aU as registerSymbolRanking, p as registerWidgetAction, aV as registerWidgetAttachment, aW as resolveEngines, aX as sidePanels, aY as statePersistenceHandlers, aZ as symbolRanking, a_ as topbarActionOverride, a$ as unregisterDefaultEngine, b0 as unregisterDrawingAction, b1 as unregisterIndicatorSettings, b2 as unregisterLegendAction, b3 as unregisterLegendCallout, u as unregisterNativeIndicator, q as unregisterSidePanel, b4 as unregisterStatePersistence, s as unregisterWidgetAction, b5 as unregisterWidgetAttachment, b6 as widgetActions, b7 as widgetAttachments } from './contributions-DWbD4lwt.cjs';
import { j as Drawing, k as SerializedDrawing, U as Unsubscribe, L as LineStyle, l as PriceStyle, m as IChartRenderer, R as RendererCapabilities, n as RendererDisplayOptions, o as IndicatorRenderHandle, p as IndicatorStatus, b as SymbolFacts, V as VelaTheme, q as RendererRootAttributes, W as WallClock, O as OHLCV, r as Pane, s as PaneAction, t as MoveTarget, u as IndicatorModel, v as ScenePatch, I as InputValue, g as SymbolPickerFn, w as LegendActionView, x as DrawingActionView, y as LegendCalloutView, z as InputChangeEvent, T as ThemeId, C as CrosshairEvent, A as ClickEvent, E as AxisLongPressEvent, F as TimelineMark, G as MarkGroup, H as MarkClickEvent, d as VisibleRange, J as VisibleRangeOptions, K as DataWindowReadout, Q as IDrawingsRendererPort, X as Millis, Y as SnapMode, Z as DrawingTypeKey, _ as ToolbarDefinition, f as MarketDataFeed, D as DataProvider, P as ProviderInfo, a as SymbolDescriptor, S as SymbolInfo, $ as ProviderCapabilities, a0 as MarketConfig, B as BarRange, a1 as MarketSnapshot } from './DataProvider-DlSlYsP9.cjs';
export { a2 as AddIndicatorOptions, a3 as AnchorSlot, a4 as AnimationConfig, a5 as BORDER_FIELDS, a6 as Background, a7 as BandShape, a8 as BoxFontFamily, a9 as BoxHAlign, aa as BoxTextSize, ab as BoxVAlign, ac as BuiltinDrawingType, ad as CandleBarColor, ae as CandleSeries, af as CandleStyle, ag as ClockCorrection, ah as CurveShape, ai as DataWindowGroup, aj as DataWindowOHLC, ak as DataWindowRow, al as DirtyRange, am as DrawingBox, an as DrawingData, ao as DrawingExtend, ap as DrawingHit, aq as DrawingHost, ar as DrawingIntent, as as DrawingLabel, at as DrawingLine, au as DrawingLinefill, av as DrawingMode, aw as DrawingPoint, ax as DrawingPolyline, ay as DrawingReadoutRow, az as DrawingSeriesBar, aA as DrawingSeriesGateway, aB as DrawingSeriesState, aC as DrawingShape, aD as DrawingSnapSource, aE as DrawingStyle, aF as DrawingTable, aG as DrawingText, aH as DrawingXLoc, aI as DrawingsOption, aJ as EllipseShape, aK as EmbeddedShape, aL as FILL_FIELDS, aM as FieldKind, aN as Fill, aO as FillGradientStop, aP as FreeAxis, aQ as FreePanEvent, aR as FreePanTrigger, aS as ImageShape, aT as IndicatorMeta, aU as InputCondition, aV as InputDisplay, aW as InputGroupHelp, aX as InputMultiple, h as InputSchema, i as InputType, aY as InputWhen, aZ as IntroAnimation, a_ as IntroConfig, a$ as IntroStyle, b0 as LINE_FIELDS, b1 as LabelStyle, b2 as LabelYLoc, b3 as LineLikeKind, b4 as LineLikeSeries, b5 as LineLikeStyle, b6 as LineShape, b7 as MarkContent, b8 as MarkContentSource, b9 as MarkGlyph, ba as MarkPanelItem, bb as MarkShape, bc as MarkerGlyph, bd as MarkerPoint, be as MarkerSeries, bf as MarkerShape, bg as MarketSwitch, bh as PaneAxis, bi as PaneAxisBand, bj as PaneHint, bk as PaneKind, bl as PathCommand, bm as PathShape, bn as PolylinePoint, bo as PriceAxisOptions, bp as PriceAxisTick, bq as PriceAxisTickContext, br as PriceAxisTicksFn, bs as PriceLine, bt as PriceSteps, bu as Projector, bv as ProviderName, bw as RectShape, bx as RendererConstructor, by as RowsShape, bz as Scene, bA as SchemaPatch, bB as SecondClock, bC as SegmentGeometry, bD as SeriesDisplay, bE as SeriesKind, bF as SeriesPoint, bG as SeriesSpec, bH as SeriesSurface, bI as SeriesValueDelta, bJ as ServerTimeSource, bK as SettingsField, bL as SettingsSchema, bM as SettingsVisibilityPolicy, bN as ShapeBar, bO as ShapeColor, bP as ShapeCommon, bQ as ShapeContext, bR as ShapeDash, bS as ShapeFill, bT as ShapeGradient, bU as ShapeHatch, bV as ShapePoint, bW as ShapeStroke, bX as ShapeTheme, bY as ShapeView, bZ as SnapTarget, b_ as TEXT_FIELDS, b$ as TableCell, c0 as TableMerge, c1 as TablePosition, c2 as TagShape, c3 as TextShape, c4 as ThemeName, c5 as ToolbarGroupConfig, c6 as TradeExecution, c7 as ValuePatch, e as VelaOptions, c as VisibleRangePreset, c8 as buildToolbar, c9 as clockCorrection, ca as defaultToolbar, cb as hitShapes, cc as inputDeltas, cd as inputVisible, ce as isNewerBar, cf as isSameBar, cg as lineValueAt, ch as seriesInScale, ci as seriesShownOn, cj as shapeContext, ck as shapesBounds, cl as usableShapes } from './DataProvider-DlSlYsP9.cjs';
import { M as MessageLike, T as Translator } from './types-BHpzcb34.cjs';
export { C as ClockFormatContext, d as ClockFormatOptions, e as CompactFormatContext, f as CompactFormatOptions, D as DurationFormatContext, g as DurationFormatOptions, F as FormatContext, h as FormatSurface, c as LocaleChangedEvent, L as LocalePack, b as LocalizationOptions, a as MessageArgs, i as MessageDescriptor, P as PercentFormatContext, j as PercentFormatOptions, k as PriceFormatContext, l as PriceFormatOptions, R as ResolvedFormatters, m as TextDirection, n as TimeStampFormatContext, o as TimeStampFormatOptions, p as TimeTickFormatContext, q as TimeTickFormatOptions, r as TimeTickUnit, V as VelaFormatters, s as VelaMessageCatalog, t as VelaMessageId } from './types-BHpzcb34.cjs';
import { j as SettingsSelectOption } from './layers-VOMBKUsM.cjs';
export { k as BarTransform, B as BasePaintingModulation, C as ChartTypeDefinition, l as ChartTypeSettingsInstance, a as ChartTypeSettingsSection, m as ChartTypeSettingsSubsection, N as NormalizedSettingsRow, R as RendererLayerArgs, b as RendererLayerDefinition, c as RendererLayerInstance, S as SeriesDataEngine, d as SeriesDataEngineHost, n as SettingsInlineControl, o as SettingsRowCondition, p as SettingsRowDescriptor, q as SettingsRowInlineNumber, s as SettingsRowSwatch, t as SettingsRowValueKey, v as SettingsRowWhen, w as SettingsRowWidth, x as SettingsValueRow, e as chartType, f as chartTypes, y as normalizeSettingsRow, r as registerChartType, g as registerRendererLayer, h as rendererLayers, z as settingsRowValueKeys, A as tickerModifierIds, u as unregisterChartType, i as unregisterRendererLayer } from './layers-VOMBKUsM.cjs';
export { A as AnchorSpec, B as BarsChange, C as CalloutBase, a as ComputeContext, D as DrawingDefinition, b as DrawingGroupMeta, c as DrawingTypeMeta, F as FibEntryLine, d as FibLevel, e as FibLevels, f as FibRatios, G as GlyphStamp, H as HEATMAP_PALETTES, g as HarmonicPattern, h as HarmonicRanges, i as HeatmapAggregate, j as HeatmapBucket, k as HeatmapCell, l as HeatmapChange, m as HeatmapColorStop, n as HeatmapColumn, o as HeatmapColumnData, p as HeatmapContours, q as HeatmapCorner, r as HeatmapDefinition, s as HeatmapGrid, t as HeatmapGridOptions, u as HeatmapHistogram, v as HeatmapMark, w as HeatmapPalette, x as HeatmapPaletteName, y as HeatmapRows, z as HeatmapScale, E as HeatmapSource, I as HeatmapSourceContext, J as HeatmapTransform, K as HeatmapView, L as IdentifiableKind, M as MessageValues, P as PatternDrawing, N as PinnedLabel, O as PlacementStep, R as RadialFib, Q as RatioBand, S as SegmentDrawing, T as SeriesAdapter, U as SeriesAdapterContext, V as ShapeDrawing, W as ShapeHandle, X as ShellDefaults, Y as TwoPointLine, Z as UnknownDrawing, _ as createDrawing, $ as createTranslator, a0 as defineDrawing, a1 as defineHeatmap, a2 as deserializeDrawing, a3 as distToPolyline, a4 as distToSegment, a5 as drawingTypes, a6 as extendRay, a7 as getDrawingType, a8 as handleAt, a9 as heatmapLut, aa as heatmapPaletteStops, ab as isBuiltinDrawingType, ac as isTickTimeframe, ad as isVariableDurationTimeframe, ae as msg, af as onDrawingTypesChange, ag as parseTickTimeframe, ah as pointInBox, ai as pointInCircle, aj as pointInPolygon, ak as priceStyleApplies, al as registerDrawingGroup, am as registerDrawingType, an as registerLocale, ao as registerRendererDefaults, ap as registerSeriesAdapter, aq as registerShellDefaults, ar as registeredLocales, as as rendererDefaults, at as reviveDrawing, au as seriesAdapters, av as shellDefaults, aw as shownPriceStyle, ax as stableSeriesId, ay as timeframeToMs, az as unregisterDrawingGroup, aA as unregisterDrawingType, aB as unregisterRendererDefaults, aC as unregisterSeriesAdapter, aD as unregisterShellDefaults, aE as withValues } from './plugin-C8mBlUge.cjs';
import { UiTheme } from '@luxalgo/vela-ui/theme';
export { ComponentSettings, CreateThemeOptions, ThemeInput, ThemeSettings, TokenName, UiTheme, checkTheme, createTheme } from '@luxalgo/vela-ui/theme';
export { C as CONTEXT_MENU_BUILTIN_ORDER, D as DEFAULT_PANEL_MAX_WIDTH, a as DEFAULT_PANEL_MIN_WIDTH, b as DEFAULT_PANEL_WIDTH, S as SidePanelOptions, c as clampPanelWidth } from './side-panel-CvI6t6lS.cjs';
export { iconMarkup, registerIcon } from '@luxalgo/vela-ui/icons';
export { K as KeyBindingDescriptor, R as ResolvedBinding } from './keymap-DjYKFzmV.cjs';
export { ACCENT, ACCENT_BRIGHT, BEARISH, BULLISH, CATEGORICAL, CHIP_PLATE, CROSSHAIR, HIGHLIGHT, INFO, INVALID, MARKER, NEUTRAL, SERIES_LINE, SESSION_OFF, SESSION_OVERNIGHT, SESSION_POST, SESSION_PRE, SLATE, SLATE_DEEP, TRADE_EXIT, TRADE_LONG, TRADE_SHORT, VALID, WARNING, categoricalColor } from '@luxalgo/vela-ui/palette';

/**
 * The single source of truth for a chart's user drawings. Owns identity + paint
 * order (z), exposes CRUD + persistence, and fires `onChange` so the controller
 * re-syncs the renderer. Renderer-agnostic — holds {@link Drawing} instances, but
 * everything that leaves is plain {@link SerializedDrawing} data.
 */
declare class DrawingStore {
    private readonly byId;
    /** The drawings' groups, always over drawings the store holds (see {@link setGroups}). */
    private groupList;
    private seq;
    private zCounter;
    private readonly listeners;
    /** Allocate a unique, stable drawing id. */
    nextId(): string;
    /** Insert a drawing, assigning a mount-order z (later ⇒ painted in front) when it carries
     *  none. The counter only ever grows, so the fallback stays the front among drawings even
     *  after explicit keys landed below it. */
    add(d: Drawing): Drawing;
    remove(id: string): boolean;
    get(id: string): Drawing | undefined;
    has(id: string): boolean;
    /** Apply a (possibly partial) record onto an existing drawing in place. */
    update(id: string, patch: Partial<SerializedDrawing>): Drawing | null;
    /** Every drawing in paint order (ascending z). */
    all(): Drawing[];
    /** Drawings on one pane, in paint order. */
    byPane(paneId: string): Drawing[];
    /** Raise over every drawing — and over `floorZ`, the top of the pane's series stack when
     *  the renderer shares one z space with it, so "front" beats the candles too. */
    bringToFront(id: string, floorZ?: number): void;
    /** Drop under every drawing — and under `ceilZ`, the bottom of the pane's series stack,
     *  so "back" lands behind the candles and the indicators, not just other drawings. */
    sendToBack(id: string, ceilZ?: number): void;
    setLocked(id: string, v: boolean): void;
    setVisible(id: string, v: boolean): void;
    /** Remove every drawing and every group, the empty ones included. */
    clear(): void;
    /** The groups, as copies. */
    groups(): DrawingGroup[];
    /** Replace the groups. Members that are not drawings here are left out. Returns whether
     *  the groups changed. Groups only describe drawings, so no `onChange` fires. */
    setGroups(groups: unknown): boolean;
    serialize(): DrawingsDocument;
    /** Replace all drawings from a (validated) document. A drawing of a type that is not
     *  registered here is kept as a placeholder holding its record, never dropped: the
     *  document it came from still saves whole. */
    load(doc: unknown): void;
    /**
     * The type registry changed: rebuild the drawings whose record now gives another class,
     * so a placeholder becomes the real drawing once its type exists, a drawing whose type
     * left becomes a placeholder, and a redefined type takes effect on the drawings already
     * placed. A change that concerns none of the drawings rebuilds none. Returns whether any
     * drawing was rebuilt.
     */
    refreshTypes(): boolean;
    onChange(cb: () => void): Unsubscribe;
    /** Drop members that are gone, and the groups that held only them. */
    private pruneGroups;
    /** Keep `nextId()` from colliding with a loaded `dw-N` id. */
    private bumpSeqPast;
    private emit;
}

/** Price-axis display mode: absolute price, percent change vs a visible baseline, or
 *  values indexed to 100 at that same baseline (`index = price / baseline * 100`). */
type ScaleMode = 'price' | 'percent' | 'indexed';

interface GridLineStyle {
    visible: boolean;
    /** `null` ⇒ inherit `theme.gridColor`. */
    color: string | null;
}
interface CrosshairStyle {
    /** `null` ⇒ inherit `theme.textColor`. */
    color: string | null;
    width: number;
    style: LineStyle;
    /** Line opacity (0–1); reference charting crosshairs are translucent. */
    opacity: number;
    /** Axis-chip background; `null` ⇒ inherit `theme.textColor`. */
    labelBackground: string | null;
}
interface CandleStyle {
    /** Whether the filled candle body is drawn (off ⇒ wicks/borders only). */
    bodyVisible: boolean;
    borderVisible: boolean;
    /** `null` ⇒ inherit the body color. */
    borderUpColor: string | null;
    borderDownColor: string | null;
    wickVisible: boolean;
    wickUpColor: string | null;
    wickDownColor: string | null;
}
/**
 * Per-price-style cosmetics — each chart type carries its OWN colors and does NOT
 * inherit from another style. A `null` color is the style's "use the chart's
 * up/down default" sentinel (so an untouched style still matches the candle palette
 * and the prior rendering); set it and that style becomes independent. The candle
 * BODY colors stay the renderer's `upColor`/`downColor` (the `candles` block adds
 * border/wick on top); these four blocks cover the non-candle styles.
 */
interface BarsStyle {
    /** `null` ⇒ inherit the chart up color. */
    upColor: string | null;
    /** `null` ⇒ inherit the chart down color. */
    downColor: string | null;
}
/** The line style's color + width, shared by the line, line-with-markers and step-line
 *  styles (one line look, three ways of drawing it). */
interface LineSeriesStyle {
    /** `null` ⇒ inherit the chart up color. */
    color: string | null;
    width: number;
}
interface AreaSeriesStyle {
    /** `null` ⇒ inherit the chart up color. */
    lineColor: string | null;
    width: number;
    /** Gradient top (near the line); `null` ⇒ the resolved line color. */
    topColor: string | null;
    /** Gradient bottom (at the baseline); `null` ⇒ transparent. */
    bottomColor: string | null;
}
interface BaselineSeriesStyle {
    /** `null` ⇒ the baseline up default (`BASELINE_TOP_LINE`). */
    topLineColor: string | null;
    /** `null` ⇒ the baseline down default (`BASELINE_BOTTOM_LINE`). */
    bottomLineColor: string | null;
    /** Top area fill near the up line; `null` ⇒ a wash of the top line color at `BASELINE_FILL_ALPHA`. */
    topFillColor: string | null;
    /** Top area fill near the baseline (the lower end of the top area); `null` ⇒ a fainter
     *  wash of the top line color at `BASELINE_FILL_ALPHA_FAR`. */
    topFillColor2: string | null;
    /** Bottom area fill near the down line; `null` ⇒ a wash of the bottom line color at `BASELINE_FILL_ALPHA`. */
    bottomFillColor: string | null;
    /** Bottom area fill near the baseline (the upper end of the bottom area); `null` ⇒ a fainter
     *  wash of the bottom line color at `BASELINE_FILL_ALPHA_FAR`. */
    bottomFillColor2: string | null;
    width: number;
    /** Baseline position as a percent of the visible pane price range (0 = low, 100 = high). */
    baselineLevel: number;
}
/** Columns style: a column per bar wears the up color when its close is at or above the
 *  previous bar's close, else the down color. */
interface ColumnsSeriesStyle {
    /** `null` ⇒ the chart up color at {@link COLUMNS_FILL_ALPHA}. */
    upColor: string | null;
    /** `null` ⇒ the chart down color at {@link COLUMNS_FILL_ALPHA}. */
    downColor: string | null;
}
/** Session-zone shading (the `sessionZones` feature): the washes painted over
 *  pre-market and post-market time bands on day-split tapes, the single
 *  extended-hours band on overnight roll tapes, and the overnight band of an
 *  all-hours tape. Alpha belongs in the color itself. */
interface SessionShadeStyle {
    premarketColor: string;
    postmarketColor: string;
    extendedColor: string;
    overnightColor: string;
}
/**
 * Empty space kept around the data. `top` / `bottom` are the share of each pane's
 * PIXEL height the autoscaled window reserves above the highest / below the lowest
 * visible value (percent); `right` is the whitespace after the newest bar, in bars,
 * that fit, re-frame and scroll-to-latest land on.
 */
interface ChartMargins {
    top: number;
    bottom: number;
    right: number;
}
interface ChartStyle {
    /** Per-chart-type settings (plugin SDK sections), keyed by type id then row key. */
    chartTypes: Record<string, Record<string, unknown>>;
    /** Axis/label font size in CSS px (the family stays on the theme). */
    fontSize: number;
    margins: ChartMargins;
    gridVert: GridLineStyle;
    gridHorz: GridLineStyle;
    /** Axis frame lines (the right price-axis border); `null` ⇒ inherit `theme.borderColor`. */
    borderColor: string | null;
    /** The draggable line between stacked panes; `null` ⇒ inherit `theme.borderColor`. */
    separatorColor: string | null;
    crosshair: CrosshairStyle;
    candle: CandleStyle;
    bars: BarsStyle;
    line: LineSeriesStyle;
    area: AreaSeriesStyle;
    baseline: BaselineSeriesStyle;
    columns: ColumnsSeriesStyle;
    sessions: SessionShadeStyle;
}
interface ChartConfig {
    version: number;
    layout: {
        background: string;
        textColor: string;
        fontFamily: string;
        fontSize: number;
    };
    grid: {
        vertLines: {
            visible: boolean;
            color: string;
        };
        horzLines: {
            visible: boolean;
            color: string;
        };
    };
    crosshair: {
        color: string;
        width: number;
        style: LineStyle;
        opacity: number;
        labelBackground: string;
    };
    priceScale: {
        mode: ScaleMode;
        log: boolean;
        /** Inverted price axis (high at the bottom). */
        invert: boolean;
        /** Autoscale fits the price bars only; indicators no longer widen the window. */
        priceOnly: boolean;
        /** Dragging an auto-scaled pane unlocks manual scaling to pan time and price together. */
        freePan: boolean;
        borderColor: string;
        labelsVisible: boolean;
        currentPriceLine: boolean;
        priceLabel: boolean;
        countdown: boolean;
        /** Indicator plots' latest values as chips on their pane's price scale. */
        indicatorValueLabels: boolean;
        /** Indicator plot names beside their value chips. */
        indicatorNameLabels: boolean;
        /** Glide the forming bar (and the last-price line/label) toward each live tick
         *  instead of snapping. The duration comes from `animations.liveBar` / the
         *  `animLiveBar` feature; this is only the on/off switch the settings dialog shows. */
        animateLastPrice: boolean;
    };
    /** Motion on/off switches (the settings dialog's Animation group). On/off only — each
     *  motion's duration stays what the host configured (`animations` option / renderer
     *  features); switching one back on restores that duration. `pan` covers both the
     *  drag-release inertia and the programmatic scroll glide. The live-bar glide's switch
     *  is `priceScale.animateLastPrice` (it predates this block). */
    animations: {
        zoom: boolean;
        pan: boolean;
        autoscale: boolean;
        /** The first-paint candle reveal — takes effect on the next load. */
        intro: boolean;
    };
    /** Stacked-pane chrome — the draggable line between an indicator's pane and the one above it. */
    panes: {
        separatorColor: string;
    };
    /** Whitespace around the data (the Canvas tab's Margins group): top/bottom in percent
     *  of pane height, right in bars. See {@link ChartMargins}. */
    margins: ChartMargins;
    /** Strategy trade markers (the `tradeMarkers` feature): the order-fill units on the price pane. */
    trades: {
        visible: boolean;
        /** The order-id/comment text line. */
        labels: boolean;
        /** The signed-quantity text line. */
        qty: boolean;
        longColor: string;
        shortColor: string;
        exitColor: string;
    };
    timeScale: {
        timezone: string;
    };
    /** Timeline marks (the `marks` feature): the lane's master toggle + per-group visibility
     *  (the Events tab's checkboxes). `groups` merges additively, like `stacking.series`. */
    marks: {
        visible: boolean;
        groups: Record<string, boolean>;
    };
    /** Per-chart-type settings (plugin SDK sections), keyed by type id then row key. */
    chartTypes: Record<string, Record<string, unknown>>;
    candles: {
        upColor: string;
        downColor: string;
        bodyVisible: boolean;
        borderVisible: boolean;
        borderUpColor: string;
        borderDownColor: string;
        wickVisible: boolean;
        wickUpColor: string;
        wickDownColor: string;
    };
    /** OHLC-bars style — its own up/down (independent of the candle body colors). */
    bars: {
        upColor: string;
        downColor: string;
    };
    /** Line style — its own color + width (also drawn by the line-with-markers and step-line styles). */
    line: {
        color: string;
        width: number;
    };
    /** Area style — its own line + gradient-fill colors + width. */
    area: {
        lineColor: string;
        width: number;
        topColor: string;
        bottomColor: string;
    };
    /** Baseline style — its own above/below line + two-stop fill colors + width + level. */
    baseline: {
        topLineColor: string;
        bottomLineColor: string;
        topFillColor: string;
        topFillColor2: string;
        bottomFillColor: string;
        bottomFillColor2: string;
        width: number;
        baselineLevel: number;
    };
    /** Columns style — its own up/down colors. */
    columns: {
        upColor: string;
        downColor: string;
    };
    series: {
        style: PriceStyle;
        baseline: number | null;
        /** Spacing multiplier for non-connecting styles (candles/bars/columns/HA/plugin types): scales the
         *  center-to-center pitch (and the crosshair step) without changing body width. 1 = default. */
        spacing: number;
    };
    /** Session-zone shading — the washes painted over the session bands a host pushes
     *  through the `sessionZones` feature: pre/post-market on day-split tapes, the
     *  single extended-hours phase on overnight roll tapes, the overnight phase of an
     *  all-hours tape (no bands ⇒ the colors are dormant). */
    sessions: {
        premarketColor: string;
        postmarketColor: string;
        extendedColor: string;
        overnightColor: string;
    };
    /** Draw-order keys — what paints in front of what. The candles' own key plus one per
     *  indicator id; user drawings persist their keys in the drawings document, in the same
     *  space, so a saved chart keeps a drawing under the candles or between two indicators. */
    stacking: {
        candles: number;
        series: Record<string, number>;
    };
}

/**
 * The native renderer's chart-settings dialog (item 15): a DOM overlay, opened from
 * an in-chart gear, that edits a curated slice of the serializable `ChartConfig`
 * (background, candle/grid/crosshair colors, fonts, price scale, timezone, …). Each
 * control emits a minimal nested patch via `onChange`; the renderer merges it onto
 * the live config and repaints with NO indicator re-run. A footer exposes the whole
 * config as JSON for export/import — the templating surface.
 *
 * It is renderer chrome (a positioned overlay on the chart container), kept
 * dependency-free and themed to match the chart, mirroring `InputsUI`.
 */
/** A host-contributed settings row: callback-based (the host owns the state).
 *  `heading` opens a titled group inside the tab (an in-pane section title);
 *  `color` is a swatch opening the themed picker (any CSS color, alpha included).
 *  `id` is the row's stable visibility id (defaults to the label's slug) — hiding a
 *  heading's id hides its whole group (see `settings-visibility.ts`). */
type HostSettingsRow = {
    kind: 'heading';
    label: MessageLike;
    id?: string;
} | {
    kind: 'toggle';
    label: MessageLike;
    get: () => boolean;
    set: (v: boolean) => void;
    id?: string;
} | {
    kind: 'select';
    label: MessageLike;
    options: readonly SettingsSelectOption[];
    get: () => string;
    set: (v: string) => void;
    id?: string;
} | {
    kind: 'color';
    label: MessageLike;
    get: () => string;
    set: (v: string) => void;
    id?: string;
};
/** A host-contributed settings tab (see `RendererControl.setSettingsSections`). */
interface HostSettingsSection {
    title: MessageLike;
    rows: readonly HostSettingsRow[];
    /** Tab position: own tab after Symbol (default), end of the rail, or rows INSIDE
     *  the Symbol tab itself (`'symbol'` — e.g. the widget's watermark toggle). */
    placement?: 'after-symbol' | 'end' | 'symbol';
    /** Stable visibility id (defaults to the title's slug). Row ids scope under it. */
    id?: string;
}

declare class NativeRenderer implements IChartRenderer {
    readonly capabilities: RendererCapabilities;
    private theme;
    /** The app theme as given, before the config's candle colors: what the settings
     *  dialog's theme choice identifies. */
    private appTheme;
    private surfaceBackground;
    private surfaceTextColor;
    private wrapper;
    /** The chart's translator (null until the chart hands it over: English then). */
    private i18n;
    /** `lang`/`dir` the wrapper carries — null leaves the attribute to the host page. */
    private rootAttrs;
    private plot;
    private toolbarGutter;
    private mountContainer;
    private backdropCanvas;
    private dataCanvas;
    private volumeCanvas;
    private vpvrCanvas;
    private chromeCanvas;
    private drawingsCanvas;
    private cursorCanvas;
    private overlayRoot;
    /** The host-styleable twin of the `shadeRight` veil (`.vela-shade-right`), directly under
     *  the cursor canvas; hidden whenever the crosshair layer paints no veil. */
    private shadeRightEl;
    /** The veil geometry last written to {@link shadeRightEl} ('' = hidden) — the DOM is
     *  touched only when it changes, never on a plain pointer move. */
    private shadeRightSig;
    private userDrawings;
    /** One price-axis tick source for the gridlines (backdrop) and the labels (chrome). */
    private readonly priceAxisTicks;
    private readonly backdropRenderer;
    private readonly volumeRenderer;
    /** SDK renderer layers instantiated at mount ({@link registerRendererLayer}). */
    /**
     * The mounted SDK layers. One BASE entry per registered definition (channel = the layer
     * id, no owner of its own), plus one DEDICATED entry per mounted native indicator whose
     * model names its own channel (`native.channel` — an instance of a multi-instance type):
     * same definition, its own canvas, reading that instance's channel and following that
     * instance's pane and z key. `channel` is unique across the array.
     */
    private extLayers;
    /** Last applied layer-canvas order (ids below + above the data canvas) — re-slotted only on change. */
    private layerOrderSig;
    private attributionEl;
    private attributionEnabled;
    /** Host-supplied mark shown INSTEAD of the built-in one (`attribution: '<html>'`). */
    private attributionHtml;
    private readonly vpvrRenderer;
    private resizeObserver;
    private dprMedia;
    /** Plot size in INTEGER device px, as last reported by the resize observer's
     *  device-pixel-content-box — the browser's own statement of how many device pixels
     *  it paints the plot into. `null` until the first report or where the box type is
     *  unsupported (WebKit); syncSize then falls back to rounding the client rect. */
    private plotDeviceSize;
    private readonly coords;
    private readonly scene;
    private backend;
    private backendMode;
    private glowAmount;
    private readonly chrome;
    /** Prepaints each indicator's Pine drawings into interleave slices at the model's z. */
    private readonly indicatorSlices;
    /** Hover tooltips for Pine labels (canvas hit-rects collected by the chrome layer). */
    private labelTooltip;
    /** The timeline-mark popup (a kit Popover anchored on a lane glyph); null before mount. */
    private markPopover;
    /** How the fanned mark stack was opened: a hover folds when the pointer leaves, a tap only on a tap elsewhere. */
    private marksExpandedBy;
    /** The rAF loop keeping the chrome repainting while a lane glyph pulses (hover) or flashes (click); null when idle. */
    private markPulseRaf;
    private readonly markClickCbs;
    private readonly crosshairLayer;
    private scheduler;
    /** The second pulse the countdown-to-bar-close chip ticks on: the host's (`setWallClock`)
     *  when one is wired, else the renderer's own second-aligned clock. */
    private hostClock;
    private ownClock;
    /** Live subscription to the pulse while the countdown is on; null when off. */
    private countdownUnsub;
    private animator;
    private input;
    private inputsUI;
    private symbolPicker;
    /** Indicator titles (the legend rows) shown — held here so a remount re-applies it. */
    private indicatorTitlesOn;
    /** Plot values beside the legend titles shown — held here so a remount re-applies it. */
    private indicatorValuesOn;
    /** Host-contributed legend actions — held here so a rebuild of the legend re-wires them. */
    private legendActionsProvider;
    private drawingActionsProvider;
    /** Host-contributed legend callouts — held here so a rebuild of the legend re-wires them. */
    private legendCalloutsProvider;
    /** Host override of the legend's fold toggle — held here so a remount re-applies it. */
    private legendOverviewAction;
    /** Host opener of indicator settings — held here so a rebuild of the legend re-wires it. */
    private indicatorSettingsOpener;
    private keyboard;
    private keyboardEnabled;
    /** Drawings layer self-serves Ctrl+Z/Y (see the `historyChords` feature). */
    private historyChordsEnabled;
    private liveRegion;
    private readonly animZoom;
    private readonly animPan;
    private readonly animScroll;
    private readonly animAutoscale;
    private readonly animLiveBar;
    private candleUp;
    private candleDown;
    private intro;
    private introOnStyle;
    private introPlayed;
    private introRaf;
    /** The load affordance (three pulsing dots) — up while the host reports a bar load in
     *  flight with nothing painted (first load, market switch). Rebuilt per show, so it
     *  picks up the current theme without a setTheme hook. */
    private loadingEl;
    private modelAlpha;
    private targetBarSpacing;
    private zoomAnchorLogical;
    private zoomAnchorX;
    private zoomAnchorMode;
    private panVelocity;
    private bars;
    private didInitialFit;
    /** A data-tier paint has happened (scales + drawing resolvers are real) — gates the
     *  cheap chrome-only repaint so it never draws over placeholder state. */
    private paintedData;
    private skeletonClockMs;
    private candleBodyAlpha;
    private candleStructureAlpha;
    private lastPointer;
    private volumeActive;
    private volumeHidden;
    private vpvrActive;
    private vpvrHidden;
    private liveEaseTime;
    private liveEaseHigh;
    private liveEaseLow;
    private liveEaseClose;
    private axisDragEnabled;
    private freePanOn;
    private freePanTrigger;
    private scaleDragHolder;
    private scaleDragHeight;
    private scaleDragStart;
    private paneResizeEnabled;
    private resizeAbove;
    private resizeBelow;
    private resizeSplitStart;
    private resizeStartAboveWeight;
    /** The user drawings take part in pointer input (the runtime `drawingsInteractive` feature). */
    private drawingsInteractive;
    private hoverSeparatorY;
    private maximizedPaneId;
    private rightAxisW;
    private paneControls;
    private axisScaleButtons;
    private readonly paneActionCbs;
    private hoverLogical;
    private settingsDialog;
    /** The host's visibility policy (setting ids hidden from the dialog) — instance
     *  state, never part of the persisted config. */
    private hiddenSettings;
    /** Where modal dialogs mount — a HOST override (multi-chart shells pass their root
     *  so dialogs center globally instead of clipping inside one cell). Null = the plot. */
    private dialogHost;
    private settingsButton;
    private settingsEnabled;
    private scrollButton;
    private pointerNearScrollBtn;
    private scrollTargetRO;
    private scrollBtnBottomPx;
    private scrollBtnRightPx;
    private layoutMode;
    private readonly viewportCbs;
    private readonly crosshairCbs;
    private readonly chartTypeSettingsCbs;
    private readonly configChangedCbs;
    /** The settings dialog's Canvas → Theme row raises the pick here; the host applies it. */
    private readonly themeSelectCbs;
    /** First-run config snapshot — what "Reset defaults" restores. */
    private factoryConfig;
    /** The app theme {@link factoryConfig} was taken under: its candle colors are the snapshot's defaults. */
    private factoryTheme;
    private hostSettingsSections;
    private readonly clickCbs;
    private readonly axisLongPressCbs;
    private readonly inputChangeCbs;
    private readonly removeIndicatorCbs;
    private readonly toggleVisibleCbs;
    private readonly moveIndicatorCbs;
    private readonly priceStyleCbs;
    private readonly priceStyleWillChangeCbs;
    /** The CHOSEN price style — the `priceStyle` feature, the config's `series.style`, what a
     *  save keeps. `scene.priceStyle` is the one DRAWN: this, or its fallback while the
     *  symbol's facts rule it out (see {@link setSymbolFacts}). */
    private chosenStyle;
    /** The active symbol's style-deciding facts; null while unknown (every style applies). */
    private symbolFacts;
    constructor(opts?: RendererDisplayOptions);
    readonly name = "native";
    readonly features: readonly string[];
    /** Apply a render feature live — mutate the field + invalidate, no engine re-run. */
    applyFeature(key: string, value: unknown): void;
    readFeature(key: string): unknown;
    /**
     * Native-layer data push (see `setNativeData` on the port), keyed by native type. A chart-type
     * indicator pushes its per-bar order-flow (revealed under the candles on zoom); the volume + VPVR
     * indicators push their layer CONFIG only — both layers read the chart's bars each frame.
     */
    setNativeData(type: string, data: unknown): void;
    /** Reflect an indicator's live status (loading / live / idle) in its legend row. */
    setIndicatorStatus(handle: IndicatorRenderHandle, status: IndicatorStatus): void;
    /**
     * The host reports a bar load in flight with nothing painted (first load, market switch —
     * see the port): three small dots pulse at the center of the plot. Web-Animations-driven,
     * so no stylesheet crosses the renderer boundary; pointer-transparent, and removed (not
     * hidden) on clear so a re-show picks up the current theme.
     */
    setLoading(loading: boolean): void;
    /**
     * Set the active symbol's tick size so the price axis shows the instrument's true
     * precision (see the port). Undefined / non-positive ⇒ fall back to the zoom formula.
     */
    setPricePrecision(mintick: number | undefined): void;
    /** Port surface: the active symbol's style-deciding facts. A chosen style they rule out
     *  draws as its fallback, and an open settings dialog re-greys its style list. */
    setSymbolFacts(facts: SymbolFacts | null): void;
    /** Port surface: the active symbol's short display name (bare ticker) for axis badges. */
    setSymbolName(name: string | undefined): void;
    /** The registered style ids the active symbol's facts rule out (none while unknown). */
    private unavailablePriceStyles;
    /**
     * Snapshot the full chart cosmetics as one serializable, versioned document.
     * Every inherited value is resolved to a concrete one so an exported template
     * stands on its own. Stable shape — safe to persist (localStorage) or share.
     */
    getConfig(): ChartConfig;
    /**
     * Apply a (possibly partial) config document — the inverse of `getConfig()`.
     * Untrusted JSON is validated + merged onto the current config (`mergeConfig`),
     * so malformed fields are dropped and a partial patch only changes what it names.
     * Repaints with NO indicator re-run; safe to call live or before mount.
     */
    applyConfig(config: unknown): void;
    /**
     * Reorder one indicator's series layer. Accepts `{ id, to: 'front' | 'back' }`
     * (relative to every layer incl. the candles) or `{ id, z }` (an explicit key).
     */
    private applySeriesOrder;
    /** Toggle the in-chart settings gear + dialog (the `settings` feature). The gear
     *  sits above the time axis, clear of the right price-axis strip. */
    private setSettingsEnabled;
    private makeSettingsButton;
    /** Port surface: hosts (bottom-bar / chrome buttons) open the same dialog as the
     *  in-chart gear — created on demand, independent of the gear feature being enabled. */
    openSettingsDialog(section?: string): void;
    /** (Re)aim the dialog's Canvas → Theme row: the current selection reflects the STABLE
     *  app-theme surface (not the plot background, which the config recolors
     *  independently); a pick is raised to the host (`onThemeSelect`), which owns the
     *  canonical theme. */
    private syncThemeControl;
    private toggleSettingsDialog;
    /**
     * The document "Reset defaults" applies: every setting back to its first-run value,
     * with two things that are NOT settings held or resolved here — the price style
     * stays the one the user is looking at, and the timeline-mark groups (an additive
     * merge, like the type bags) are named back to their host-declared visibility.
     */
    private factoryResetDocument;
    /** Close the in-chart dialogs (indicator settings + chart-settings gear). No-op when none are open. */
    closeDialogs(): void;
    /** Jump-back-to-latest button — same size/border chrome as the drawing-toolbar collapse toggle. */
    private makeScrollToRealtimeButton;
    /** Double-chevron icon — the "jump back to the latest bar" affordance. */
    private scrollButtonIcon;
    /** The button's fill — the chart background at 50% so it blends with the plot beneath. */
    private scrollButtonSurface;
    /** Re-sync the scroll button's colors when `layout.background` changes — called from both
     *  `applyConfig` (playground path) and `setTheme` (app-theme swap). */
    private refreshScrollButtonTheme;
    /** Track cursor proximity to the scroll button on the plot (bubbles from the button too,
     *  so moving onto the button doesn't count as leaving). */
    private readonly onScrollProximityMove;
    private readonly onScrollProximityLeave;
    /** Show the button only when the latest bar is scrolled off the right edge. On desktop the
     *  cursor must also be nearby (hover reveal); on mobile — no hovering cursor — the button
     *  appears whenever the latest bars are off-screen and hides again once the view is back
     *  at the right edge. */
    private updateScrollToRealtimeButton;
    /** Glide the view back to the most recent bars, keeping the current zoom (barSpacing). */
    private scrollToRealtime;
    /** Ease rightOffset to `target` at constant zoom (see animTick's scroll glide);
     *  instant when the scroll glide is off. Shared by scroll-to-latest and panBy. */
    private glideRightOffset;
    /**
     * Export the current chart as a PNG data URL by compositing EVERY plot canvas onto
     * an offscreen canvas, in the same stacking order the DOM shows: plugin layers
     * below the data, geometry (L0), volume columns (L0.25), the visible-range volume
     * profile (L0.6), plugin layers above the data, chrome (L1), and user drawings
     * (L1.5). The background is filled first (the canvas2d data layer is transparent —
     * its bg lives on the wrapper), and a fresh synchronous paint runs first so the
     * WebGL2 backend's (non-preserved) drawing buffer is populated before it's read
     * back this tick — the same paint also repaints the drawings layers, so they're
     * current. DOM chrome joins as a best-effort text/chip raster (see
     * `rasterizeOverlay`): the per-pane indicator legends, plus any host overlay that
     * opts in with a `data-vela-screenshot` attribute on the mount container's
     * subtree (the widget marks its status line, and its symbol watermark with
     * `"under"` — drawn beneath the canvases, where it sits on screen). Only the
     * crosshair (L2) is intentionally excluded. {@link screenshot} is this canvas
     * as a PNG data URL.
     */
    screenshotCanvas(): HTMLCanvasElement | null;
    screenshot(): string | null;
    /**
     * The candles-first-appear reveal — animates the **candles themselves** (no extra
     * element). Each candle's OHLC is interpolated from a flat tick at its open up to
     * full size, eased, with a left→right stagger so the chart draws itself; `settle`
     * adds an ease-out-back overshoot. Autoscale stays on the real bars so the frame
     * never moves. Re-callable, so styles can be compared live from the console.
     * Style and sweep duration come from the resolved `intro` setting.
     */
    private playIntro;
    /** After the candle reveal, fade the indicator models (series/fills/…) from hidden to full. */
    private fadeInModels;
    /**
     * One candle of the reveal: interpolate its body + wick from a flat tick at the open
     * up to full size, staggered left→right. `settle` overshoots past full then eases back.
     */
    private revealCandle;
    /** A theme's up and down colors are the series' defaults: on a theme switch, every series
     *  color still on the previous theme's moves to the next theme's, and a color a host or
     *  user chose stays. Colors left to inherit (`null`) keep inheriting. */
    private followThemeCandles;
    /** Theme with the configured candle up/down colors applied (candles, wicks,
     *  plotcandle defaults, and the current-price line direction all follow them). */
    private deriveTheme;
    /** The theme the chrome (drawing toolbar / settings popups) paints with: the live theme
     *  but pinned to the stable surface background, text, and border, so custom plot cosmetics
     *  never recolor the toolbar, gutters, or drawing UI chrome. */
    private chromeTheme;
    /** The colors the axis-scale gutters (price + time) paint with: the LIVE chart background
     *  (`layout.background`) and its contrast-corrected text, so the scales read as part of the
     *  plot. Only the toolbar/dialog chrome stays on the stable app-theme surface. */
    private axisSurface;
    mount(container: HTMLElement, theme: VelaTheme): void;
    /**
     * Create + mount the L0 geometry backend and return its canvas. Picks WebGL2
     * when allowed + available (probed), else the canvas2d backend (the permanent
     * fallback). If a GL context can't be acquired the (tainted) canvas is discarded
     * and a fresh one is made for canvas2d.
     */
    private makeDataCanvas;
    private createGeometryBackend;
    /**
     * The WebGL2 context became permanently unusable (a restore couldn't rebuild
     * the program) → replace the L0 backend with the canvas2d fallback on a fresh
     * data canvas. The chrome/cursor layers + viewport state are untouched.
     */
    private swapToCanvas2dFallback;
    /**
     * Re-sync both canvases when devicePixelRatio changes WITHOUT a CSS resize —
     * e.g. dragging the window to a monitor with different scaling, or an OS/
     * browser zoom change (the ResizeObserver doesn't fire for those). A
     * `(resolution: Xdppx)` query only tracks one dpr boundary, so it's re-armed
     * for the new dpr each time it fires.
     */
    private watchDpr;
    private readonly onDprChange;
    setTheme(theme: VelaTheme): void;
    /** Adopt the chart's localization (see `IChartRenderer.setLocalization`): the formatters
     *  feed the axes, chips and readouts, the root carries `lang`/`dir`, and everything
     *  repaints. */
    setLocalization(i18n: Translator, root: RendererRootAttributes): void;
    /** Display text through the chart's translator (English until the chart hands one over). */
    private t;
    /** An indicator's full name as the chart shows it. */
    private modelTitle;
    /** The compact name the legend chip, the settings dialog and the object tree show. */
    private legendTitle;
    /** A series' name as the legend and the data window show it. */
    private seriesTitle;
    /** Re-read the chrome text the renderer owns in the current language. */
    private relabel;
    private applyRootAttributes;
    resize(): void;
    /** Drive the countdown chip from the host's second pulse (`null` → the renderer's own). */
    setWallClock(clock: WallClock | null): void;
    /** Subscribe to the second pulse while the countdown chip is on (so it ticks); unsubscribe
     *  otherwise. Chrome tier: only the chip's text moves — an idle chart must not recompute
     *  scales or repaint the geometry/volume/VPVR/SDK layers once a second (that cost
     *  multiplies by the cell count in a multi-chart workspace). */
    private syncCountdownTimer;
    destroy(): void;
    setBars(bars: OHLCV[], opts?: {
        preserveView?: boolean;
        variableDuration?: boolean;
    }): void;
    updateBar(bar: OHLCV): void;
    /** Set the reveal (style + duration). A non-off style is also remembered as what the
     *  config's on/off toggle (`animations.intro`) switches back on to. */
    private setIntro;
    /** Snap the eased forming-bar state to `bar` — no glide (a fresh bar or the first tick of one). */
    private syncLiveEase;
    /** Glide the forming bar's displayed high/low/close toward the actual latest. Returns true while easing. */
    private easeLiveBar;
    ensurePane(pane: Pane): void;
    removePane(id: string): void;
    /** Move/merge a mounted indicator to another pane (its scale column follows via `ownScale`). */
    setIndicatorPane(handle: IndicatorRenderHandle, paneId: string, opts?: {
        ownScale?: boolean;
    }): void;
    orderPanes(orderedIds: string[]): void;
    setPaneCollapsed(paneId: string, collapsed: boolean): void;
    setPaneMaximized(paneId: string | null): void;
    setPaneHeightWeight(paneId: string, weight: number): void;
    paneHeightWeight(paneId: string): number | null;
    onPaneAction(cb: (a: PaneAction) => void): Unsubscribe;
    private emitPaneAction;
    onMoveIndicator(cb: (id: string, target: MoveTarget) => void): Unsubscribe;
    /** The number of merged (own-scale) scale columns needed = max across panes. */
    private maxOwnScaleColumns;
    /** Recompute the right-gutter width (master column + one per merged scale). Re-sizes on change. */
    private refreshAxisWidth;
    /**
     * Re-derive one model's index offset: the chart bar index of its `anchorTime` (see
     * `IndicatorModel.anchorTime`). Absent anchor, or an anchor matching the first bar,
     * means whole-chart alignment — offset 0, today's norm. An anchor that doesn't land
     * exactly on a chart bar renders unanchored (defensive; engines stamp a real bar time).
     */
    private refreshAnchorOffset;
    mountIndicator(model: IndicatorModel): IndicatorRenderHandle;
    updateIndicator(handle: IndicatorRenderHandle, patch: ScenePatch): void;
    removeIndicator(handle: IndicatorRenderHandle): void;
    setIndicatorInputs(handle: IndicatorRenderHandle, values: Record<string, InputValue>, props?: Record<string, InputValue>): void;
    setSymbolPicker(picker: SymbolPickerFn | null): void;
    setLegendActions(provider: ((indicatorId: string) => LegendActionView[]) | null): void;
    setDrawingActions(provider: ((drawingId: string) => DrawingActionView[]) | null): void;
    setLegendCallouts(provider: ((indicatorId: string) => LegendCalloutView[]) | null): void;
    setLegendOverviewAction(action: (() => void) | null): void;
    openIndicatorSettings(indicatorId: string): void;
    setIndicatorSettingsOpener(opener: ((indicatorId: string) => boolean) | null): void;
    /**
     * Hide/show a mounted indicator. Hiding drops its model from the scene (so every paint path —
     * series, fills, drawings, tables, glow, data window — skips it) while keeping its z key and its
     * legend row (marked hidden). The core re-mounts it on show, so this only needs to drop the
     * visuals and flag the row.
     */
    setIndicatorVisible(handle: IndicatorRenderHandle, visible: boolean): void;
    onInputChange(cb: (e: InputChangeEvent) => void): Unsubscribe;
    onToggleIndicatorVisible(cb: (id: string, visible: boolean) => void): Unsubscribe;
    onPriceStyleChange(cb: (style: PriceStyle) => void): Unsubscribe;
    onPriceStyleWillChange(cb: (from: PriceStyle, to: PriceStyle) => void): Unsubscribe;
    /**
     * THE single write path for the base price style at runtime (feature set / settings dialog /
     * config template — the constructor seeds the field directly, pre-listeners). Announces the
     * switch while the scene still holds the old style (a listener may paint/capture that frame),
     * then updates the scene, eases any reveal layer toward the new style's target, and notifies
     * the core — which owns the DATA side of styles that need one (a chart type's SeriesDataEngine).
     */
    private setPriceStyle;
    /** Choose `chosen` and draw it, or its fallback while the symbol's facts rule it out —
     *  announced only when what is DRAWN changes, and while both reads still give the old
     *  style (a listener sees the chart as it was). */
    private showPriceStyle;
    onRemoveIndicator(cb: (id: string) => void): Unsubscribe;
    /** Port surface: the host shell's chrome size class. Mobile switches the renderer
     *  chrome to its touch-first presentation — fullscreen dialogs, no docked drawing
     *  toolbar (the shell provides its own picker), the scroll-to-latest button shown
     *  whenever the latest bars are off-screen (touch has no cursor proximity). */
    setLayoutMode(mode: 'mobile' | 'desktop'): void;
    setSettingsSections(sections: HostSettingsSection[]): void;
    setSettingsVisibility(policy: {
        hidden?: readonly string[];
    }): void;
    listSettingsIds(): string[];
    onChartTypeSettingsChange(cb: (typeId: string, values: Record<string, unknown>) => void): Unsubscribe;
    onConfigChanged(cb: () => void): Unsubscribe;
    onThemeSelect(cb: (theme: ThemeId) => void): Unsubscribe;
    onCrosshairMove(cb: (e: CrosshairEvent) => void): Unsubscribe;
    onClick(cb: (e: ClickEvent) => void): Unsubscribe;
    onAxisLongPress(cb: (e: AxisLongPressEvent) => void): Unsubscribe;
    setTimelineMarks(marks: readonly TimelineMark[], groups: readonly MarkGroup[]): void;
    onMarkClick(cb: (e: MarkClickEvent) => void): Unsubscribe;
    /** Every group the lane knows: the defined ones, then those marks name without a definition. */
    private markGroupsInUse;
    /**
     * The groups as the Events tab lists them: nested only under a DEFINED parent. The
     * painter's visibility chain resolves parents against the defined groups alone, so a
     * parent that marks merely name must not nest (and dim) a child the painter still shows.
     */
    private markGroupsForEventsTab;
    onViewportChange(cb: (range: VisibleRange) => void): Unsubscribe;
    getVisibleRange(): VisibleRange | null;
    setVisibleRange(range: VisibleRange, opts?: VisibleRangeOptions): void;
    /** Pan by a fraction of the visible width at constant zoom (positive ⇒ toward the
     *  latest bars). Mirrors a drag exactly: the target is clamped by the same viewport
     *  bounds (so panning forward stops at the newest candle plus the bounded right
     *  whitespace) and eases on the scroll-to-latest glide — repeated calls retarget the
     *  running glide, so a held key reads as one continuous scroll. */
    panBy(fraction: number): void;
    /** Instant viewport set (drag, freeze-on-touch, setVisibleRange) — stops any animation. */
    private applyViewport;
    /** Eased cursor-anchored zoom: glide barSpacing → target, pinning the anchor logical at its pixel. */
    private zoomTo;
    /** Inertial pan: continue with a rightOffset velocity (logical units / ms) that decays. */
    private fling;
    private anchoredRightOffset;
    /**
     * Bound the viewport so the user can't zoom/pan into a useless state:
     *  - zoom OUT no further than {@link MIN_BAR_SPACING}, whatever the series length: a
     *    short series shrinks to a narrow band with the empty past and future around it;
     *  - zoom IN no further than keeping ≥ {@link MIN_VISIBLE_BARS} candles on screen;
     *  - pan no further than a bounded right whitespace / the same minimum visible.
     * Applied at every viewport write (drag, wheel, fling, time-axis drag, keyboard).
     */
    private clampViewport;
    /** One animation frame: ease zoom + integrate inertia + glide autoscale, then paint. */
    private animTick;
    /** Ease each pane's rendered scale toward its autoscale target (snap within epsilon).
     *  Log panes ease in LOG space so the glide is uniform on screen (the pane renders
     *  through Math.log), not a non-linear jump. */
    private easeScales;
    private emitViewportChange;
    private handlePointerMove;
    private handleClick;
    /**
     * Fan out (or collapse, with null) a multi-group mark stack; repaints the chrome tier when
     * it changes. A stack whose glyph holds the open popup stays fanned — the pointer leaving
     * the plot for the popup must not bury the glyph under the deck (which would close it).
     */
    private setMarksExpanded;
    /**
     * A click on the mark lane: a collapsed deck fans out (the touch path — a mouse already
     * fanned it by hovering), a glyph reports its cluster (`onMarkClick`) and opens the popup
     * when any of its marks carries content. True when the click landed on the lane.
     */
    private handleMarkClick;
    /** After a chrome frame: keep the open mark popup on its glyph, or close it once the glyph is gone. */
    private trackMarkPopover;
    /** The lane glyph under the pointer — it swells once as the pointer lands (a rAF-driven chrome repaint for the pulse's duration). */
    private setMarkHover;
    /** Run a chrome-tier repaint loop while a glyph's hover pulse or click flash plays; it stops itself once both are over. */
    private syncMarkPulse;
    private paneAtY;
    /** The pane node whose vertical bounds contain `y` (linear scan; panes don't overlap). */
    private paneNodeAtY;
    /** The pane whose bounds sit closest to `y` — the forgiving fallback for points that
     *  fall BETWEEN bounds (separator gaps, the strip under the last pane). */
    private nearestPaneToY;
    /** The scale window a gesture targets: a pane's master scale, or a merged indicator's
     *  own scale column (resolved from the grabbed x). Both share the four scale fields. */
    private resolveScaleHolder;
    /** Grab the price axis: snapshot the grabbed scale's window and freeze it into manual mode. */
    private beginPriceScale;
    /** Rescale the grabbed scale around its center by the total drag (down ⇒ zoom out). */
    private priceScaleBy;
    private applyFreePan;
    /** Grab inside the data area: vertical price-pan is available only when the pane is
     *  already manual, or when `unlock` freezes its visible window into manual mode first. */
    private beginPricePan;
    /** Pan the grabbed pane's price window by the total drag (down ⇒ show lower prices). */
    private pricePanBy;
    /** Double-click the price axis → drop manual mode for that scale (autoscale resumes). */
    private resetPriceScale;
    /**
     * New double-click semantics inside the data area: the price pane toggles collapse of
     * every study pane (hide/show sub panes); a study pane toggles maximize. (Keyboard `0`
     * still fits the view.)
     */
    private dataDblClick;
    /** Re-fit the view and drop every manual scale (keyboard `0`). */
    private resetView;
    private setManualScale;
    /** Relayout + repaint + refresh the hover buttons after a collapse/maximize/order change. */
    private afterPaneLayoutChange;
    /** Thin projection of the panes for the hover-control cluster (top-to-bottom order). */
    private paneControlViews;
    /** Reorder a study pane one slot up/down (renderer-applied, mirrored to core via onPaneAction). */
    private movePaneLocal;
    /** True when `y` is within the hit zone of a draggable sub-pane separator. */
    private paneSeparatorAt;
    /** Pixel y of the draggable separator under the cursor (for the hover highlight), or null. */
    private separatorHoverY;
    /** Index (in `orderedPanes`) of the LOWER pane whose top separator is within the hit
     *  zone of `y`, or null. Separators sit between every adjacent pair, so the first
     *  candidate is index 1 (the top of the second pane). */
    private separatorPaneIndexAt;
    /** Grab the separator at `y`: snapshot the adjacent panes + their shared pixel span. */
    private beginPaneResize;
    /** Resize the grabbed panes by the total drag (down ⇒ grow the upper pane), keeping the
     *  combined weight fixed so every other pane keeps its height. */
    private paneResizeBy;
    /** Release the separator: report the resize once, at the end of the drag, if it changed anything. */
    private endPaneResize;
    /** Double-click a separator → split the two adjacent panes evenly (each gets half of
     *  their combined weight). A simple, predictable reset that leaves siblings untouched. */
    private resetPaneSize;
    /** Enable/disable keyboard control: focusability + ARIA + key listeners + live region. */
    private setKeyboardEnabled;
    /** Pan the view by a whole number of bars (keyboard): +bars ⇒ toward the latest. */
    private panByBars;
    /** Zoom one keyboard notch, right-edge anchored (+1 in, -1 out). */
    private zoomByStep;
    /** Move the focused bar by `delta` from the current crosshair bar (or the last bar). */
    private stepCrosshair;
    /** Center-ish the given bar in view (scrolling minimally), draw the crosshair on it,
     *  and announce its OHLC + indicator values to the ARIA live region. */
    private focusBar;
    /** Update the ARIA live region with a spoken summary of bar `idx` (date + OHLC + values). */
    private announceBar;
    /** The data-window readout (port seam) — the hovered bar's date/time and OHLCV plus every
     *  indicator's value there, or the latest bar when the cursor is off the plot. Values are
     *  pre-formatted on the scale of the pane they belong to, so a host panel renders them as-is. */
    getDataWindowReadout(): DataWindowReadout;
    private dataWindowPricePane;
    private dataWindowFmt;
    /** A volume in the data window and the volume legend row (`1.20M`: two decimals kept). */
    private formatVolume;
    private dataWindowOHLC;
    /** One group per indicator (name = indicator title), each with a row per plot shown in the data window. */
    private dataWindowGroups;
    /** One indicator's readout at bar `idx` for one value surface (the legend or the data window):
     *  a row per plot shown on that surface, formatted on its pane's scale. A plot's `display`
     *  decides per surface — a data-window-only plot has a row here and none in the legend. */
    private readoutRowsFor;
    /** The volume indicator's readout: the bar's volume, tinted with the layer's own direction
     *  colors. Hiding volume keeps its model in the scene (only the layer is suppressed — see
     *  `setIndicatorVisible`), so the hidden flag is checked here rather than by model absence. */
    private volumeReadoutRows;
    /** Refresh the plot values beside every legend title — the same bar the data window reads
     *  (crosshair bar, else the latest bar), pushed per paint, filtered to the plots whose
     *  `display` includes the legend. A hidden indicator has no scene model, so its row is
     *  absent from the map and its readout clears. */
    private updateLegendValues;
    private renderFrame;
    /** Repaint the L2 crosshair canvas and keep the `.vela-shade-right` element on the veil it painted. */
    private renderCrosshairLayer;
    /** Position (or hide) the `.vela-shade-right` element over the veil of the last crosshair frame. */
    private syncShadeRight;
    /** Repaint the SDK layers that opted into cursor tracking (their own canvas only). */
    private repaintCursorLayers;
    /** Blank one SDK layer canvas (a collapsed host pane suppresses the layer's painting). */
    private clearLayerCanvas;
    /** One frame's args for an SDK renderer layer (shared by the data + cursor paint paths).
     *  Data + pending come from the entry's channel (per instance for a dedicated entry);
     *  the settings bag is the TYPE's — a chart type's dialog values, one bag per type. */
    private extLayerArgs;
    /** Paint the below-data (L-1) + geometry (L0) + chrome (L1) layers from the current scene/coords. */
    private paintData;
    /** Build the data→pixel projector user drawings resolve their anchors through. */
    private drawingProjector;
    /** How many times the whole series was set (`setBars`): another series on the same time
     *  grid (a symbol switch) is then told apart from a tick of the same one. */
    private barsGeneration;
    /**
     * A fingerprint of the bars drawings compute from: it changes when they do, and tells
     * a moved newest bar from added bars from another series (see `Projector.barsKey`).
     * It reads the bars as they are painted, so while the forming bar glides toward a tick
     * a drawing computes along with it and ends on the true values, like the candle does.
     */
    private barsKey;
    /** OHLC bars whose open-time falls within `[from, to]` (inclusive) — the data a regression
     *  (or other statistical) drawing fits against. `this.bars` is ascending, so a linear scan is fine. */
    private barsInTimeRange;
    /** The interactive user-drawings surface the core DrawingController drives. */
    get userDrawingsPort(): IDrawingsRendererPort | undefined;
    /** Focus the data canvas — the element chart/drawing keyboard shortcuts key off
     *  (tabIndex 0 while the `keyboard` feature is on). Host UIs call it after their
     *  own controls steal focus (e.g. a shared workspace toolbar click). */
    focus(): void;
    /** EXTERNAL (synced) crosshair — a ghost marker driven by another chart. Kept in
     *  DATA space (epoch-ms + optional price) so it stays glued through pan/zoom. */
    private externalCross;
    /** Show/clear the external ghost crosshair (port seam — see IChartRenderer). It only
     *  repaints the cursor overlay (Cursor tier) and NEVER re-emits onCrosshairMove. */
    setExternalCrosshair(time: Millis | null, price?: number | null): void;
    /** Resolve the ghost to pixels for THIS frame (null when off-window or dataless).
     *  Snaps by FLOOR to the bar CONTAINING the foreign time — never by rounding: a 1h
     *  pointer at 14:00 must light THIS day's daily candle, not tomorrow's (a time past
     *  a bar's midpoint still belongs to that bar). Before the first open or past the
     *  forming bar there is no containing bar — no ghost. */
    private externalCrossPx;
    /** Sticky magnet mode for user drawings (off/weak/strong); the drawings toolbar drives it. */
    private snapMode;
    /** Set the sticky magnet mode (called by the drawings toolbar's 3-state button). */
    setSnapMode(mode: SnapMode): void;
    /**
     * Snap a data point to the nearest candle for the drawing magnet: time → the nearest
     * bar, price → that bar's closest OHLC value. Off the price pane (sub-panes have no
     * OHLC) only the time snaps. `weak` only snaps when the candle point is within
     * {@link WEAK_SNAP_PX} of the cursor pixel; `strong` always snaps; `off` is a no-op.
     */
    private snapToCandle;
    /**
     * Per-pane autoscale — the single price-window pass both layers consume. Folds
     * the visible series (computePaneScale) with the visible Pine-drawing range
     * (own drawings per pane + force_overlay drawings on the price pane), so a box/
     * line/label outside the series range still expands the scale and never clips.
     * Runs only on Light/Full frames (the crosshair-only Cursor tier reuses the
     * retained pane.scale).
     */
    private computeScales;
    /** Union of the visible trade-marker autoscale hints across every mounted indicator
     *  (trade markers always target the price pane, whatever pane their model landed on). */
    private tradesScaleHints;
    private fitContent;
    /** Re-frame after a series replacement (a symbol/timeframe switch): keep the user's
     *  zoom (bar spacing), re-anchor the newest bars at the configured right margin.
     *  The spacing is kept as it is, never re-derived from the new series' bar count — a
     *  progressive head may still be backfilling toward the previous depth, and fitting
     *  its temporary bar count would lose the zoom this exists to keep. */
    private reframeKeepZoom;
    private paneBoundsFor;
    /** The display title of a study pane's master (pane-scale) indicator — merged own-scale
     *  indicators don't name the pane. Null when the pane holds no indicators. */
    private paneMasterTitle;
    /**
     * The price pane's layers back to front, as the legend restacks them: every indicator
     * with a legend row, in paint order, plus the candles. The same layers and order the
     * object tree lists (see `indicatorZOrder`).
     */
    private overlayStack;
    /** List the legend rows the way the indicators stack, front-most first (no-op when unchanged). */
    private syncLegendOrder;
    /** Apply a legend restacking step: shared keys are spread apart first (the order stays),
     *  so the step lands exactly one layer over. No-op when there is nothing to step over. */
    private restackOverlay;
    /** The pane a bespoke-layer native indicator (volume/vpvr) currently lives in (null = not mounted). */
    private nativeLayerPane;
    /**
     * Every canvas of the plot's pile comes from here: absolutely placed over the whole plot,
     * pointer-transparent unless it is the data canvas (which takes the gestures), and pinned
     * left to right whatever the page's direction (see `pinPlotCanvas`).
     */
    private createPlotCanvas;
    /**
     * Mount the DEDICATED layer of a native indicator that names its own channel (an
     * instance of a multi-instance type painting through a registered layer): a fresh
     * instance of the layer's definition on its own canvas, reading that channel. Idempotent
     * — a show after hide re-mounts the model, and the layer (kept across the hide, like the
     * z key) is simply reused. Skipped while the renderer itself is unmounted (`mount()`
     * catches up from the scene).
     */
    private ensureInstanceLayer;
    /** Tear down the dedicated layer of a removed indicator (a hide keeps it). */
    private dropInstanceLayer;
    /** The mounted native indicator that OWNS an SDK layer entry. A dedicated entry is
     *  owned by the instance it was mounted for; the base entry by the mounted indicator
     *  whose type equals the layer id and that has no channel of its own (the id doubles
     *  as the data channel, so the pairing is the SDK's own contract). Null for chart-type
     *  channels and while the owner is hidden (a hidden indicator leaves the scene; its
     *  cleared data channel paints nothing anyway). */
    private layerOwner;
    /** The pane an SDK layer paints on: its owner's pane, else the price pane. */
    private layerPane;
    /** The SDK layer canvases split around the data canvas, each side back-to-front:
     *  owned layers by their owner's z key against the candles' (an indicator restacked
     *  below the candles takes its layer canvas along), unowned by declared placement. */
    private orderedLayerCanvases;
    /** The full canvas pile in paint order (backdrop + layers + data/volume/vpvr) — what
     *  the DOM stacking and the screenshot compositor must both follow. */
    private canvasPile;
    /** Re-slot the SDK layer canvases in the plot when the computed order changed (a z
     *  write, a restored config, an indicator mount/remove/restack). Runs at the top of
     *  every data frame; a no-op when the signature is unchanged. Re-inserting an
     *  absolutely-positioned, pointer-transparent canvas repaints nothing by itself. */
    private syncLayerCanvasOrder;
    /** True when an active volume layer is this study pane's ONLY content — so its scale should
     *  come from volume, not the empty {0,1} placeholder. (In the price pane, or alongside a real
     *  series, volume stays a bottom overlay and the master scale wins.) */
    private volumeOwnsPane;
    /** True when this study pane's master content is only SDK-layer natives (series-less
     *  models whose type names a mounted layer) — its scale then follows the visible bars
     *  (see the call site). Any real master series takes over the scale as usual. */
    private layerNativesOwnPane;
    /**
     * True for the layer painting the ACTIVE chart type (the base entry whose id is the
     * current price style) while the price series is hidden. The chart type IS the price
     * series, so "hide chart" blanks its layer along with the bars; an indicator's layer
     * (an overlay layer native, on any pane) is independent content and keeps painting.
     */
    private layerHiddenWithCandles;
    /**
     * True when an overlay layer native (a series-less model whose type names a mounted
     * layer) sits on the price pane: it paints at BAR PRICES without contributing a series,
     * so hiding the candles must keep the bars in the price scale — with nothing else on the
     * pane the scale would fall to the {0,1} placeholder and the layer would paint off-screen
     * and vanish. The chart type's own layer does not count: it is blanked with the candles.
     */
    private priceLayersAnchoredToBars;
    /** True when the pane's master content contributes SOMETHING to its autoscale besides
     *  the candles: a series painted on the pane (force_overlay ones scale elsewhere), a
     *  price line, or a measured drawings range. Mirrors what `computePaneScale` considers. */
    private paneHasMeasurableContent;
    /** Per-pane scale state for a host UI (e.g. a price-axis context menu): the pane's pixel
     *  band (`top`/`height`, so a click y maps to a pane) plus its current axis `mode`/`log`.
     *  Top-to-bottom order. Every pane is independent — the price pane from the scene setting,
     *  study panes from their own. */
    private paneScaleInfos;
    /** Thin projection of the panes for the axis %/L/A hover buttons (top-to-bottom order). */
    private axisScaleViews;
    /** Toggle one pane's autoscale (the A axis button): off freezes the current window into
     *  manual mode, on drops it — the per-pane twin of the chart-level `autoScale` feature. */
    private togglePaneAuto;
    /** Set one pane's axis mode. The price pane routes to the scene-level setting (persisted +
     *  keyboard shortcuts); a study pane keeps its own, so panes never affect each other. */
    private setPaneScaleMode;
    /** Set one pane's logarithmic flag; the price pane routes to the scene-level flag.
     *  Log and auto are INDEPENDENT: a frozen (manual) window is kept — its price bounds
     *  stay put and only its `log` tag flips, so the same range re-renders in the new
     *  space instead of snapping back to autoscale. */
    private setPaneLog;
    /** Flip one pane's axis (high at the bottom). The price pane routes to the scene-level flag
     *  (persisted with the chart config); study panes keep their own so panes stay independent. */
    private setPaneInvert;
    /** Stamp each pane's current inversion onto the live scale objects that {@link CoordinateSystem}
     *  reads (the pane master scale, its target/manual windows, and any merged own-scale columns),
     *  so `priceToY`/`yToPrice` flip consistently across every layer — data, chrome, drawings,
     *  crosshair, hit-testing. Run once per paint (scales are rebuilt each frame by autoscale/ease),
     *  which also covers pointer-time reads between frames since the objects retain the last stamp. */
    private stampScaleInvert;
    /** The first visible value a study pane (or an `own`-baseline model) measures percent-change
     *  from: scans from `i0` forward up to `i1` so a secondary series whose history starts
     *  partway through the viewport still anchors at its first visible bar. 0 when none. */
    private firstVisibleValue;
    /** Largest volume across the visible bar-index window (0 when none) — the volume pane's scale top. */
    private maxVisibleVolume;
    private layoutPanes;
    /** Pin the scroll-to-realtime button above the bottom-most EXPANDED pane's data area:
     *  with all lower sub-panes collapsed it settles into the lowest open pane. */
    private repositionScrollButton;
    /** For each collapsed pane, the master (master-scale) indicator id whose legend row stays in the
     *  strip — merged own-scale indicators are hidden while collapsed. */
    private collapsedMasterMap;
    /** Reserve `px` of left gutter for the docked drawings toolbar (0 releases it) + re-lay-out the plot. */
    private setToolbarGutter;
    /** Publish the gutters on the mount container as `--vela-toolbar-gutter` (left,
     *  drawings toolbar) and `--vela-scale-gutter` (right, the full price-scale width
     *  incl. merged own-scale columns), so host overlays sharing that container (a
     *  status line, a watermark, a custom legend) can anchor to the plot's edges
     *  without reaching into the renderer's DOM. */
    private publishGutters;
    /** Publish the price pane's vertical insets as `--vela-price-pane-top` /
     *  `--vela-price-pane-bottom` on the mount container, so the symbol watermark
     *  (and any other host overlay) can clip to the price pane instead of spanning
     *  study panes and the time axis. A maximized study pane collapses the box to
     *  zero height — the mark does not appear on a study. */
    private publishPricePaneBounds;
    /** The built-in mark, or the host's own when one is set. */
    private buildAttributionEl;
    /** Swap the mark in place — the content kind changed (built-in ↔ host-supplied). */
    private rebuildAttribution;
    /** Bottom-left of the LOWEST visible, non-collapsed pane, above the time axis, clear of
     *  the drawings toolbar — the same anchor rule as the scroll-to-realtime button. With
     *  collapsed strips (or a maximize hiding the rest) at the bottom, the mark climbs into
     *  the lowest open pane instead of sitting on a strip's legend. */
    private positionAttribution;
    /** Re-tint the mark when the plot background flips light/dark. A host-supplied mark
     *  only gets the ink color — its own artwork keeps whatever colors it declares. */
    private refreshAttributionColor;
    private syncSize;
    private applyBackground;
}

/** Cosmetic/placement options — defaults reproduce the in-renderer docked bar exactly. */
interface DrawingToolbarOptions {
    /** Border/divider color. Default: the theme's border color (follows theme swaps). */
    borderColor?: string;
    /** Bar width in px. In docked (`'absolute'`) use it MUST match the host renderer's
     *  left-gutter reservation ({@link TOOLBAR_WIDTH}, 44). Default 44. */
    width?: number;
    /** `'absolute'` (default): pinned over the renderer's left gutter. `'static'`: a
     *  normal column child — a workspace docks ONE shared bar in its own layout. */
    dock?: 'absolute' | 'static';
    /** Collapse/expand notification — a docked host resizes its gutter reservation to
     *  {@link TOOLBAR_COLLAPSED_WIDTH} / the full width (a static bar reflows on its own). */
    onCollapse?: (collapsed: boolean) => void;
    /** When given, a drawings-sync toggle renders below the stay button: enabled, every
     *  NEWLY CREATED drawing is copied onto the other linked charts and the set stays
     *  linked — edits and removals follow (a multi-chart host's concern — a
     *  single-chart bar omits the callback and never shows it). */
    onDrawingsSync?: (on: boolean) => void;
    /** The chart's (or the workspace's) translator, read each time the bar renders text.
     *  Absent: English. */
    i18n?: () => Translator;
}
/**
 * The vertical drawing toolbar (renderer chrome), docked as a flush bar in the left gutter. Each
 * {@link ToolGroup} is a cell: clicking the icon arms the group's last-used tool; a chevron beside
 * it — its own hover target, revealed on cell hover — opens a flyout listing the group's tools. A
 * cursor button returns to select/idle; measure/eraser modes sit at the bottom, and the magnet is a
 * cell whose chevron opens an Off/Weak/Strong menu (its icon toggles the last-used strength on/off).
 * Below the magnet, a stay-in-drawing-mode toggle keeps tools armed after each placement.
 * Hover and active tints are CSS-driven (`:hover` + `[data-active]`) so they never lag. Every
 * icon carries a themed tooltip (the chrome default 700ms dwell); a group cell's tip names the
 * tool its icon arms (the last-used one). Pure vanilla DOM on the host (a `pointer-events:auto`
 * island).
 */
declare class DrawingToolbar {
    private readonly host;
    private theme;
    private readonly onArm;
    private readonly onMagnet;
    private readonly onMeasure;
    private readonly onEraser;
    private readonly onToggleFavorite;
    private readonly onStayMode;
    private readonly root;
    private def;
    private active;
    private readonly lastUsed;
    /** FAVORITE tool types (core-authoritative; pushed via setFavorites). */
    private favorites;
    /** Per-tool shortcut display strings (host-pushed via setShortcuts). */
    private shortcuts;
    /** Star elements of the currently open flyout, by tool type (live-updated, never stale). */
    private readonly starEls;
    private flyout;
    private flyoutOwnerId;
    private flyoutCell;
    /** Closed flyouts still playing their exit animation, by owner id — reopening the same
     *  owner takes its element back instead of stacking a second one on it. */
    private readonly exitingFlyouts;
    private readonly groupCells;
    private readonly groupIcons;
    private cursorBtn;
    private magnetCell;
    private magnetIcon;
    private magnetMode;
    private lastMagnetOn;
    private measureBtn;
    private measureActive;
    private eraserBtn;
    private eraserActive;
    private stayBtn;
    private stayActive;
    private syncBtn;
    private syncActive;
    private collapseBtn;
    private collapsed;
    private visible;
    private readonly tipText;
    /** Chrome-tooltip disposers — flushed whenever the cells are recreated (rebuild/destroy). */
    private tipDisposers;
    /** Explicit border override from options; `null` follows the live theme's border. */
    private readonly borderOverride;
    private readonly width;
    private readonly dock;
    private readonly onCollapse;
    private readonly onDrawingsSync;
    private readonly i18n;
    constructor(host: HTMLElement, theme: VelaTheme, onArm: (type: DrawingTypeKey | null) => void, onMagnet?: (mode: SnapMode) => void, onMeasure?: () => void, onEraser?: () => void, onToggleFavorite?: (type: DrawingTypeKey, on: boolean) => void, onStayMode?: (on: boolean) => void, options?: DrawingToolbarOptions);
    private t;
    /** Re-read every label in the current language (the chart's language changed). */
    relabel(): void;
    /** Live divider/border ink — the option override, else the current theme's border
     *  (so a theme swap re-inks the bar without a rebuild option). */
    private get borderColor();
    /** Flush vertical bar pinned to the left gutter (full height, right border, no card chrome).
     *  The shared tokens are written on the root so the scoped stylesheet drives every
     *  hover/active state without per-frame JS — and so a workspace can dock the bar outside a
     *  chart container and still resolve them. */
    private styleRoot;
    setDefinition(def: ToolbarDefinition): void;
    /** Reflect the core's favorite set. An OPEN flyout updates its stars IN PLACE — starring
     *  is a side action, so it must never close the menu the user is still browsing. */
    setFavorites(types: readonly DrawingTypeKey[]): void;
    /** Per-tool shortcut hints (pre-formatted display strings, e.g. `'Alt+T'`) shown at the
     *  right edge of the flyout rows, beside the favorite star. */
    setShortcuts(map: Readonly<Partial<Record<DrawingTypeKey, string>>>): void;
    /** Paint one star for the current favorite state (filled + gold, or outline). */
    private paintStar;
    setVisible(visible: boolean): void;
    setActiveTool(type: DrawingTypeKey | null): void;
    setTheme(theme: VelaTheme): void;
    destroy(): void;
    private rebuild;
    /** Collapse to a slim expand-strip / restore the full bar, and tell the host so a
     *  docked renderer can resize its gutter reservation. */
    private toggleCollapsed;
    private paintCollapse;
    /** A cell: a full-width icon button (arms/toggles the primary action) plus, when
     *  {@link opts.multi} is set, a chevron button absolutely pinned to the right. The icon spans the
     *  whole cell so its glyph stays centered in the bar (aligned with the single-icon buttons); the
     *  hover/active tint lives on a centered square (`.vela-dtb-hit`) that hugs the glyph, not the whole
     *  row. The chevron is its own hover target — revealed on cell hover, tinted only on its own hover. */
    private makeCell;
    private makeGroupCell;
    private makeMagnetCell;
    /** Cursor returns to select/idle: an active measure/eraser mode exits through its own
     *  toggle callback (disarming a tool via `onArm(null)` alone can't — the host treats a
     *  null arm as a no-op side effect of entering those modes), then the tool disarms. */
    private onCursorClick;
    /** Clicking the icon arms the group's last-used tool (it does NOT open the flyout). A
     *  group with no tool yet has only its menu to offer, so there the icon toggles it. */
    private onGroupIconClick;
    /** The tool the group's icon shows and arms: its last-used one while that tool is still
     *  listed, else its first. */
    private toolOf;
    /** Clicking the chevron toggles the group's flyout (same group → close; another → switch). */
    private onArrowClick;
    /** The magnet icon toggles the last-used strength on/off; the chevron opens the strength menu. */
    private toggleMagnet;
    private onMagnetArrowClick;
    /** Set the magnet mode, notify the renderer, and repaint (used by the menu + icon toggle). */
    private applyMagnet;
    /** Reflect the magnet mode externally (e.g. if set programmatically) without notifying back. */
    setMagnetMode(mode: SnapMode): void;
    /** Highlight the Measure ruler button while the transient ruler is armed. */
    setMeasureActive(active: boolean): void;
    private paintMeasure;
    /** Highlight the Eraser button while erase mode is active. */
    setEraserActive(active: boolean): void;
    private paintEraser;
    private paintMagnet;
    /** Toggle stay-in-drawing-mode on/off and notify the renderer. */
    private toggleStay;
    /** Reflect stay-in-drawing-mode externally without notifying back. */
    setStayMode(on: boolean): void;
    private paintStay;
    /** Toggle drawings sync on/off and notify the host. */
    private toggleDrawingsSync;
    /** Reflect drawings sync externally (e.g. set through the API) without notifying back. */
    setDrawingsSyncMode(on: boolean): void;
    private paintDrawingsSync;
    /** Create the positioned flyout panel anchored to a cell, register it as open, and start the
     *  outside-dismiss. Callers fill it with items. */
    private beginFlyout;
    private openGroupFlyout;
    private openMagnetFlyout;
    private flyoutHeader;
    private flyoutSeparator;
    /** A flyout row, left to right: optional leading icon badge, label, a check when it's the
     *  selected entry, an optional shortcut hint, and — at the far right — the favorite star (tool
     *  rows). Hover tint is CSS (`.vela-dtb-item:hover`), so navigating the menu stays smooth. */
    private makeFlyoutItem;
    private readonly onOutside;
    private closeFlyout;
    private paintGroupIcon;
    /** Reconcile active tints from state (armed group / open flyout / cursor / modes). Active is a
     *  `data-active` attribute the stylesheet paints — no inline background, so hover never sticks. */
    private highlight;
    private makeButton;
    private divider;
}

/**
 * In-memory cache of CLOSED bars, keyed by `(provider, symbol, timeframe)`. Each
 * series holds a single time-sorted, de-duplicated array. Scoped to the current
 * symbol — `retainSymbol` evicts other symbols' series (the agreed purge policy;
 * smarter eviction comes later) — except symbols protected via `retain`, the
 * multi-chart seam: a workspace declares every cell's symbol so one cell's load
 * never evicts the others' history.
 *
 * The default instance (`sharedBarStore`) is shared module-wide so it survives
 * chart re-creation — that's the whole point: a fresh run for the same symbol
 * reuses these bars instead of re-downloading them.
 */
declare class BarStore {
    private readonly series;
    /** Earliest bar-open time fetched for a series — what the cache actually covers. */
    private readonly coveredFrom;
    private currentSymbol?;
    /** Symbols protected from the current-symbol purge (multi-chart cells) — the UNION
     *  of every owner's declaration. Empty = legacy single-chart behavior. */
    private retained;
    /** Per-owner declarations behind {@link retained} — several shells on one page must
     *  not clobber (or, on destroy, evict) each other's protected symbols. */
    private readonly retainedByOwner;
    get(key: string): OHLCV[] | undefined;
    /**
     * Record that the series is covered back to `from`. Tracks the EARLIEST such
     * time — what's been fetched, not what bar boundary happens to align. The
     * coverage check uses this instead of the first cached bar's time (which is
     * always at/after the requested `from`, so it can never prove coverage).
     */
    markCovered(key: string, from: number): void;
    /** The earliest time the series is covered back to, or undefined if never fetched. */
    coveredFromOf(key: string): number | undefined;
    /** Merge `bars` into the series (dedup by time, incoming wins); keeps it sorted. Returns the merged set. */
    merge(key: string, bars: OHLCV[]): OHLCV[];
    /**
     * Scope the cache to the current chart symbol. Idempotent per symbol: only
     * purges other-symbol series when the symbol actually CHANGES — so secondary
     * series (request.security cross-symbol/HTF/LTF) fetched during a run survive
     * re-runs of the same chart, and are dropped only when the chart symbol flips.
     * Symbols declared via {@link retain} are never purged.
     */
    retainSymbol(symbol: string): void;
    /**
     * Declare the set of symbols a multi-chart workspace is displaying (CANONICAL
     * tickers, post-registry resolution — `chart.data.resolve(sym).ticker`). These
     * survive every {@link retainSymbol} purge, so cells loading different symbols
     * stop evicting each other's history. Replaces the previous set FOR THAT OWNER
     * (pass the shell instance as `owner`; several shells on one page keep separate
     * declarations, the effective set is their union) and purges anything now outside
     * the union ∪ {currentSymbol} immediately. An empty set releases the owner's
     * declaration — with no owners left, the legacy single-chart policy is back.
     * Note: SECONDARY symbols a script fetches (`request.security` cross-symbol) are
     * not in this set and still drop on cross-cell loads — correctness is unaffected
     * (they re-fetch on demand).
     */
    retain(symbols: ReadonlySet<string>, owner?: unknown): void;
    /** Drop every series whose symbol is neither `current` nor retained. */
    private purgeOutside;
    clear(): void;
}
/** Shared module-level store — survives chart re-creation so re-runs reuse bars. */
declare const sharedBarStore: BarStore;

/**
 * The default `MarketDataFeed`: a router over a registry of named `DataProvider`s.
 * It parses every symbol (`name:SYMBOL` / bare `SYMBOL`), resolves a provider,
 * rewrites the config to that provider's **canonical** identity, and delegates to
 * an internal {@link CachingDataFeed} — so `BTCUSDT` and `BINANCE:BTCUSDT` collapse
 * to one cache entry. Offline `data` bypasses the registry entirely.
 *
 * Providers are registered at runtime via `chart.data.registerProvider(...)`. Until
 * one that resolves the chart symbol is registered, `load` **parks** (its promise
 * stays pending) rather than fetching — so registration drives the first load.
 */
declare class MultiProviderFeed implements MarketDataFeed {
    private readonly registry;
    private readonly cache;
    /** The chart symbol's resolved provider — the default for bare secondary symbols. */
    private primaryProvider;
    /** Sync-accessible symbol metadata, warmed by load()/symbolInfoFor (the engine reads it synchronously). */
    private readonly symInfoCache;
    /** Requests in flight, keyed like the cache — every concurrent asker shares one round trip. */
    private readonly symInfoInflight;
    constructor(store?: BarStore);
    registerProvider(name: string, provider: DataProvider): Promise<void>;
    unregisterProvider(name: string): void;
    providers(): ProviderInfo[];
    resolveSymbol(raw: string): Resolved | null;
    /**
     * The DISPLAY prefix for `raw` — the descriptor's LISTING prefix when the data
     * declares one (`NASDAQ` for AAPL), else the resolved provider name. Null while
     * nothing resolves the symbol.
     */
    displayPrefix(raw: string): string | null;
    /** The canonical `PREFIX:TICKER` form of `raw`, or null while unresolvable. */
    canonicalSymbol(raw: string): string | null;
    /** The registered provider INSTANCE under `name` (undefined if unknown). */
    providerInstance(name: string): DataProvider | undefined;
    /** The icon URL for a DESCRIPTOR — its owning provider's `resolveSymbolIcon` (picker rows). */
    symbolIconOf(d: SymbolDescriptor): string | undefined;
    /** The icon URL for a raw SYMBOL string — resolve, then route (statusline, object tree). */
    symbolIcon(raw: string): string | undefined;
    symbols(name?: string): SymbolDescriptor[];
    /** Told when a symbol stays unservable by everything registered (the load is parked). */
    onUnresolved(cb: (info: {
        symbol: string;
        providers: string[];
    }) => void): Unsubscribe;
    /** Abandon parked waits — a destroyed chart must not keep listeners on the registry. */
    destroy(): void;
    /** Resolves when every registered provider's eager index has settled. */
    ready(): Promise<void>;
    /** Async per-symbol metadata (the facade's `chart.data.symbolInfo`); also warms the sync cache. */
    symbolInfoFor(raw: string): Promise<SymbolInfo | undefined>;
    /**
     * One round trip per symbol, shared. A market switch probes this metadata from five
     * places at once (the bar load's prefetch, the renderer's tick size, the market-status
     * badge, the session shading, the session toggle) — without the in-flight map each
     * would open its own request for the same answer, and the last one to land decided how
     * late the chrome settled.
     *
     * Cached for {@link SYMBOL_INFO_TTL_MS}: this metadata is stable within a session
     * (tick size, session vocabulary, listing prefix), but not immutable — a continuous
     * futures row rolls its current contract — so the entry expires rather than pinning the
     * session's first answer forever. A failed probe is NOT remembered: the next asker retries.
     */
    private fetchSymbolInfo;
    /**
     * Per-symbol capabilities, resolved through the owning provider's `capabilitiesFor`
     * refinement (an instrument may support more than its provider-wide baseline), falling back to the
     * provider-wide `info()` capabilities. Null when nothing resolves the symbol.
     */
    capabilitiesFor(raw: string): ProviderCapabilities | null;
    load(cfg: MarketConfig): Promise<OHLCV[]>;
    /** Progressive twin of {@link load} — same resolution, the cache streams the batches. */
    loadProgressive(cfg: MarketConfig, onBatch: (bars: OHLCV[]) => void, opts?: {
        signal?: AbortSignal;
    }): Promise<OHLCV[] | null>;
    /**
     * The config with the session its symbol actually serves (see `effectiveSession`): an
     * `all` request on a symbol that declares no `session_all` runs — and caches — as
     * `extended`. Only an `all` request waits on the symbol's metadata, and only when none
     * is known yet; unknown or failed metadata counts as undeclared.
     */
    private onServedSession;
    /**
     * Synchronous per-symbol metadata for engines (Pine `syminfo.*`), served from the cache
     * warmed by load(). Undefined until the prefetch lands (the engine then synthesizes a
     * fallback) and real thereafter — the MarketDataFeed port is synchronous by contract.
     */
    symbolInfo(cfg: MarketConfig): SymbolInfo | undefined;
    private prefetchSymbolInfo;
    loadRange(cfg: MarketConfig, range: BarRange): Promise<OHLCV[]>;
    /** Offline `data` has no source of ticks: the caller's bars are shown exactly as given,
     *  and live updates need a registered provider that implements `subscribe`. */
    subscribe(cfg: MarketConfig, onBar: (bar: OHLCV) => void): Unsubscribe;
}

/**
 * A `MarketDataFeed` decorator that caches CLOSED bars in a shared in-memory
 * `BarStore`. A new indicator run for the same `(provider, symbol, timeframe)`
 * serves the already-fetched bars and re-downloads only the uncached **tail**
 * (newly-closed bars + the forming candle). The forming bar is never cached — the
 * live poll re-fetches it.
 *
 * Savings on a re-run ≈ ⌈N/1000⌉ − 1 requests: dormant for ≤1000-bar charts (the
 * single tail request is the whole fetch either way), paying off with deep
 * history. Needs the inner feed's `loadRange`; without it — or for offline
 * `data` — it transparently falls back to a full `load`.
 */
declare class CachingDataFeed implements MarketDataFeed {
    private readonly inner;
    private readonly store;
    /** Loads in flight, keyed by series + depth: charts loading the same series at once (a
     *  workspace's first boot, symbol- or timeframe-synced cells) share one request. */
    private readonly loadInflight;
    /** Live upstreams by series key, with the listeners riding each (see {@link subscribe}). */
    private readonly live;
    constructor(inner: MarketDataFeed, store?: BarStore);
    load(cfg: MarketConfig): Promise<OHLCV[]>;
    private loadSeries;
    /**
     * Progressive twin of {@link load}: a COLD load streams through the inner feed's
     * progressive path — batches forwarded verbatim, the FINAL answer cached exactly as
     * `load` caches — while a cache-covered load answers once through `load` itself (a
     * warm chart has nothing to stream). Falls back to `load` wholesale when the inner
     * feed lacks the capability, so callers may prefer this method unconditionally.
     */
    loadProgressive(cfg: MarketConfig, onBatch: (bars: OHLCV[]) => void, opts?: {
        signal?: AbortSignal;
    }): Promise<OHLCV[] | null>;
    /**
     * Cache-backed ranged fetch — the gateway engines use for secondary series
     * (`request.security` HTF/LTF/cross-symbol) and the orchestrator's backward
     * history chunks. Caches per `(provider, symbol, timeframe)` in the shared
     * store. Three cache-friendly shapes:
     * - **historical** (`to` before the cached tip): served straight from cache
     *   when it provably holds the window, else fetched whole (and cached — no
     *   forming bar can exist there);
     * - **backward extension** (`from` older than coverage): fetch ONLY the
     *   missing head, never the already-covered remainder again;
     * - **tail** (everything else covered): refresh only from the last cached bar.
     * Falls back to a full `load` when the inner feed has no ranged support.
     */
    loadRange(cfg: MarketConfig, range: BarRange): Promise<OHLCV[]>;
    /**
     * THE provider round-trip chokepoint for ranged fetches. Two jobs:
     * - Every request goes out with an **explicit `limit`** — some sources clip a
     *   limit-less request to a small default window and tail-slice, silently
     *   truncating wide date-bounded fetches (the `request.security` bug).
     * - A request bigger than one page walks **backward in bounded pages**, so a
     *   multi-hundred-thousand-bar series arrives as digestible responses instead
     *   of one giant clip-prone payload.
     * Returns ascending merged bars plus the oldest time the walk PROVED
     * (`coveredDownTo`) — honest coverage marking: a count-satisfied early stop
     * must never claim the requested `from`.
     */
    private fetchRange;
    /**
     * Live updates, one upstream per series: charts showing the same series ride one provider
     * stream (or poll) and each gets every bar as its own copy. The upstream stops with its
     * last listener.
     */
    subscribe(cfg: MarketConfig, onBar: (bar: OHLCV) => void): Unsubscribe;
    symbolInfo(cfg: MarketConfig): SymbolInfo | undefined;
}

/**
 * Ticks from the chart's own data provider at a finer `timeframe` (`'1'`, `'5'`, …): for
 * each replayed bar, the lower-timeframe bars inside its span are fetched and each becomes
 * one update ({@link barsToTicks}) — a 15m bar replayed from 1m bars takes 15 intervals. The symbol and session are read when the bar is due, so the
 * source follows a market switch. Unresolvable symbol or nothing served ⇒ the bar plays whole.
 */
declare function lowerTimeframeTicks(chart: {
    readonly market: MarketSnapshot;
    readonly data: DataControl;
}, timeframe: string): ReplayTickSource;
/**
 * Turn bars into the ticks a replay plays: one update per bar — the candle closes at its
 * close and stretches to its high and low, with its volume; the first bar also sets the open.
 */
declare function barsToTicks(bars: readonly OHLCV[]): ReplayTick[];

declare const DARK_THEME: VelaTheme;
declare const LIGHT_THEME: VelaTheme;
/** A theme offered by id, next to Dark and Light, in the chart settings' theme choice. */
interface RegisteredTheme {
    id: string;
    label: string;
    theme: VelaTheme | UiTheme;
}
/** Offer a theme by id: `theme: '<id>'`, `setTheme('<id>')` and the chart settings' theme
 *  choice. Registering an id again replaces it. Returns the unregister function. */
declare function registerTheme(entry: RegisteredTheme): () => void;
/** The registered themes, in registration order. */
declare function registeredThemes(): readonly RegisteredTheme[];
/** The chart theme for a theme option. A `createTheme` result resolves to its chart colors
 *  with its settings (one object per theme, so re-resolving it is not a theme change); an
 *  unknown id resolves to the dark theme. */
declare function resolveTheme(theme?: ThemeId | VelaTheme | UiTheme): VelaTheme;

export { AxisLongPressEvent, BarRange, BarStore, CachingDataFeed, type ChartConfig, type ChartStyle, ClickEvent, CrosshairEvent, DARK_THEME, DataControl, DataProvider, DataWindowReadout, Drawing, DrawingActionView, DrawingGroup, DrawingStore, DrawingToolbar, type DrawingToolbarOptions, DrawingTypeKey, DrawingsDocument, IChartRenderer, IDrawingsRendererPort, IndicatorModel, IndicatorRenderHandle, InputChangeEvent, InputValue, LIGHT_THEME, LineStyle, MarkClickEvent, MarkGroup, MarketConfig, MarketDataFeed, MarketSnapshot, MessageLike, Millis, MultiProviderFeed, NativeRenderer, OHLCV, Pane, PriceStyle, ProviderCapabilities, ProviderInfo, type RegisteredTheme, RendererCapabilities, RendererDisplayOptions, ReplayTick, ReplayTickSource, Resolved, ScenePatch, SerializedDrawing, SettingsSelectOption, SnapMode, SymbolDescriptor, SymbolFacts, SymbolInfo, ThemeId, TimelineMark, ToolbarDefinition, Translator, VelaTheme, VisibleRange, VisibleRangeOptions, WallClock, barsToTicks, lowerTimeframeTicks, registerTheme, registeredThemes, resolveTheme, sharedBarStore };
