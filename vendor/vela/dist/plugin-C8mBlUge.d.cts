import { M as MessageLike, i as MessageDescriptor, a as MessageArgs, L as LocalePack, b as LocalizationOptions, T as Translator } from './types-BHpzcb34.cjs';
import './layers-VOMBKUsM.cjs';
import { aP as FreeAxis, aw as DrawingPoint, bN as ShapeBar, aE as DrawingStyle, aG as DrawingText, bK as SettingsField, bQ as ShapeContext, aC as DrawingShape, an as DrawingData, bu as Projector, ay as DrawingReadoutRow, bZ as SnapTarget, j as Drawing, k as SerializedDrawing, aq as DrawingHost, ap as DrawingHit, bL as SettingsSchema, Z as DrawingTypeKey, a3 as AnchorSlot, bC as SegmentGeometry, D as DataProvider, S as SymbolInfo, B as BarRange, O as OHLCV, U as Unsubscribe, bE as SeriesKind, b as SymbolFacts, h as InputSchema, I as InputValue, p as IndicatorStatus, d as VisibleRange } from './DataProvider-DlSlYsP9.cjs';
import { a as SidebarComposition, D as DataControl, h as NativeIndicatorOutput } from './contributions-DWbD4lwt.cjs';
import './side-panel-CvI6t6lS.cjs';
import '@luxalgo/vela-ui/icons';
import './keymap-DjYKFzmV.cjs';
import '@luxalgo/vela-ui/palette';

/** Values a message interpolates. */
type MessageValues = Readonly<Record<string, string | number>>;

/** How the chart's bars differ from the ones `compute` last ran on. */
type BarsChange = 'none' | 'tick' | 'append' | 'reset';
/** What `compute` receives: the drawing's data and what changed since its last result. */
interface ComputeContext<P = Record<string, unknown>> {
    readonly anchors: readonly DrawingPoint[];
    readonly props: P;
    /** The chart's bars in a time range. */
    bars(from: number, to: number): ReadonlyArray<ShapeBar>;
    /** The time zone the chart shows its times in, as an IANA name (`'UTC'` when the
     *  renderer does not say): what a session, a day or a week is measured in. */
    readonly timeZone: string;
    /**
     * Why this run happens. `bars` is `'tick'` when only the newest bar moved, `'append'`
     * when bars were added after it, `'reset'` when the series is another one (a symbol or
     * timeframe change, older history loaded) or the chart's time zone changed: the first
     * two let a result be extended from the previous one in place of a full pass.
     */
    readonly change: {
        anchors: boolean;
        props: boolean;
        bars: BarsChange;
    };
}
/** An extra handle: a grip at a data point that edits the drawing when dragged. */
interface ShapeHandle<P = Record<string, unknown>> {
    at: DrawingPoint;
    /** The handle was dragged to `point`: return the props to change (or move the anchors). */
    drag(point: DrawingPoint): Partial<P> | void;
}
/**
 * A drawing described by the shapes it paints. Implement `shapes()` (and `anchorSchema()`):
 * hit-testing, the hover parts, the handles, the selection bounds and the saved document all
 * follow from the shape list, the anchors and `props`. No renderer knows this class.
 */
declare abstract class ShapeDrawing<P extends object = Record<string, unknown>, S = unknown> extends Drawing {
    /** The drawing's own settings, saved with it. Declared, not initialized: `readProps`
     *  fills it while the base constructor runs. */
    props: P;
    private cache;
    private host;
    /** The last projector a paint or a hit-test went through: a data read made outside a
     *  frame (a value for an alert) reaches the chart's bars through it. */
    private lastProj;
    constructor(init: Partial<SerializedDrawing> & {
        paneId: string;
    });
    abstract shapes(ctx: ShapeContext<P, S>): DrawingShape[];
    /** The props a fresh drawing starts with. */
    protected defaultProps(): P;
    /**
     * Work that depends on the anchors, the props and the chart's bars, and not on the
     * viewport: it runs when one of them changes, never on a pan or a zoom, and `shapes()`
     * reads its result as `ctx.state`. Return a promise to do the work elsewhere (a worker):
     * the previous result stays painted until the new one lands.
     */
    compute?(ctx: ComputeContext<P>, prev: S | undefined): S | Promise<S>;
    /** Extra handles, beyond one per anchor. */
    protected handles(_data: DrawingData<P, S>): ShapeHandle<P>[];
    mount(host: DrawingHost): void;
    /** The drawing's data as its hooks read it. `proj` is the frame's projector when there is
     *  one; without it the last result of `compute` is handed back as it stands. */
    shapeData(proj?: Projector | null): DrawingData<P, S>;
    private runCompute;
    /** The shapes for a hit-test or the bounds (no frame state). A tool whose `shapes()`
     *  throws has no shapes: the pointer path must not fail on every move. */
    private resolve;
    private hitShape;
    hitTest(px: number, py: number, proj: Projector, tol: number): boolean;
    hitInfo(px: number, py: number, proj: Projector, tol: number): DrawingHit | null;
    handlePoints(proj: Projector): Array<[number, number]>;
    hitHandle(px: number, py: number, proj: Projector, tol: number): number;
    dragHandle(index: number, pt: DrawingPoint): void;
    bounds(proj: Projector): {
        x: number;
        y: number;
        w: number;
        h: number;
    } | null;
    priceRange(): {
        min: number;
        max: number;
    } | null;
    schema(): SettingsSchema;
    /** The readout as a record, so a read-only settings row can name one value by path
     *  (`results.<key>`). */
    get results(): Record<string, string>;
    /** The level editor reads and writes `levels` on the drawing itself. */
    get levels(): unknown;
    protected writeProps(): Record<string, unknown>;
    protected readProps(props: Record<string, unknown>): void;
    /** An edit names the props it changes: the others keep their values (a restored
     *  record went through `readProps`, where the defaults fill what it lacks). */
    applyProps(props: Record<string, unknown>): void;
}
/** One point of a tool's placement. */
interface AnchorSpec {
    role?: string;
    /** The axes the point's handle moves along once placed. */
    free?: FreeAxis;
    /** The prompt shown before this point is clicked. */
    hint?: MessageLike;
}
/** One placement step, as `place` sees it. */
interface PlacementStep<P = Record<string, unknown>> {
    /** Which point this is (0 for the first click). */
    readonly index: number;
    /** Where the pointer is, after the magnet. */
    readonly point: DrawingPoint;
    /** The points already placed. */
    readonly anchors: readonly DrawingPoint[];
    readonly props: P;
    /** The pointer is only passing over: nothing is committed yet. */
    readonly preview: boolean;
    bars(from: number, to: number): ReadonlyArray<ShapeBar>;
    /** Keep values read at this click in the drawing's props (ignored on a preview). */
    set(patch: Partial<P>): void;
    /** End the placement with this point, before the last declared one. */
    finish(): void;
}
/** A drawing tool as one object: what `defineDrawing` registers. */
interface DrawingDefinition<P extends object = Record<string, unknown>, S = unknown> {
    /** The type key. Namespace it: `'acme.spiral'`. */
    type: string;
    /** The tool's name (toolbar, settings, object tree). */
    label: MessageLike;
    /** Inline SVG markup for the toolbar. */
    icon?: string;
    /** The toolbar group: a built-in one (`'lines'`, `'shapes'`, `'fibonacci'`…) or your own
     *  (`registerDrawingGroup`). Default `'custom'`. */
    group?: string;
    /** `false` keeps the tool off the default toolbar: your own interface arms it
     *  (`chart.drawings.setTool`). */
    toolbar?: boolean;
    /** The prompt shown while the tool is armed. */
    placementHint?: MessageLike;
    /** How many points the tool takes: a count, a range (a variable tool finishes on Enter or
     *  a double-click), or one entry per point. Default 2. */
    anchors?: number | {
        min: number;
        max: number;
    } | readonly AnchorSpec[];
    placement?: 'click' | 'drag' | 'freehand';
    /** Shift locks a two-point tool to 45° steps. */
    angleSnap?: boolean;
    /** The look a new drawing starts with, over the neutral default. */
    style?: Partial<DrawingStyle>;
    /** The text block a new drawing starts with. */
    text?: Partial<DrawingText>;
    /** The drawing's own settings and their defaults: saved with it as `props`. */
    props?: P;
    /** The settings shown for the drawing. Paths read into it: `props.<key>`, `style.<key>`,
     *  `text.<key>`, `results.<key>`. Default: the line settings (and the fill, when `style`
     *  sets one). */
    settings?: readonly SettingsField[];
    /** `props.levels` is a list of `{ ratio, color, enabled }` the level editor edits. */
    levels?: boolean;
    /** The drawing's body replaces the series under it: a new one starts over them. */
    coversSeries?: boolean;
    /** The pane's price scale widens to keep the drawing in view. */
    autoscale?: boolean;
    /** The paint seam: the drawing as shapes, for this frame. */
    shapes(ctx: ShapeContext<P, S>): DrawingShape[];
    /** See {@link ShapeDrawing.compute}. */
    compute?(ctx: ComputeContext<P>, prev: S | undefined): S | Promise<S>;
    /** Extra handles, beyond one per point. */
    handles?(data: DrawingData<P, S>): ShapeHandle<P>[];
    /** Called for every placement step: return a point to constrain it, `set()` to keep what
     *  was read there, `finish()` to stop early. */
    place?(step: PlacementStep<P>): DrawingPoint | void;
    /** Placement ended: return props to keep (values captured from the chart). */
    placed?(data: DrawingData<P, S>): Partial<P> | void;
    /** A point's handle was dragged: re-impose what must hold between the points. */
    constrain?(index: number, anchors: DrawingPoint[], props: P): void;
    /** Move the body by (dt, dp): return the new points. Default moves every point. */
    translate?(dt: number, dp: number, orig: readonly DrawingPoint[]): DrawingPoint[];
    /** The time span the drawing covers, for culling: `'all'` never culls (a full-width tool). */
    timeExtent?: 'all' | ((data: DrawingData<P, S>) => {
        min: number;
        max: number;
    } | null);
    /** The price span the drawing covers. Default: its points'. */
    priceRange?(data: DrawingData<P, S>): {
        min: number;
        max: number;
    } | null;
    /** The drawing's price at a time: what an alert on it compares the price with. `proj` is
     *  the chart's projector when a renderer answers (pass it to `lineValueAt` to read a
     *  straight line as it is painted). */
    valueAt?(time: number, data: DrawingData<P, S>, proj: Projector | null): number | null;
    /** The values the drawing reports (data window, `chart.drawings.readout()`). */
    readout?(data: DrawingData<P, S>): DrawingReadoutRow[];
    /** Points and levels offered to the magnet while another drawing is placed or reshaped. */
    snapTargets?(data: DrawingData<P, S>): SnapTarget[];
    /** A click on the drawing: return props to change, and the click edits the drawing in
     *  place of opening its settings bar. */
    click?(part: string | null, data: DrawingData<P, S>): Partial<P> | void;
}
/**
 * Register a drawing tool from one definition. The tool joins the toolbar, places, edits,
 * saves and undoes like a built-in one; `shapes()` is all a renderer needs of it. Returns
 * the function that unregisters it. Defining a type again replaces it, and the drawings
 * already on a chart follow.
 */
declare function defineDrawing<P extends object = Record<string, unknown>, S = unknown>(def: DrawingDefinition<P, S>): () => void;

/**
 * A drawing whose type is not registered on this page (saved by an app, or a plugin, that
 * is not loaded here). It keeps the saved record whole, so the document round-trips and the
 * drawing comes back as itself once its type is registered; meanwhile it shows as a dashed
 * outline of its points, so it can be found, moved and deleted.
 */
declare class UnknownDrawing extends Drawing {
    readonly type: DrawingTypeKey;
    /** The saved per-type settings, untouched. Declared, not initialized: `readProps` fills
     *  it while the base constructor runs. */
    private saved;
    constructor(init: Partial<SerializedDrawing> & {
        paneId: string;
    });
    anchorSchema(): {
        min: number;
        max: number;
        slots: AnchorSlot[];
    };
    hitTest(px: number, py: number, proj: Projector, tol: number): boolean;
    hitHandle(px: number, py: number, proj: Projector, tol: number): number;
    handlePoints(proj: Projector): Array<[number, number]>;
    bounds(proj: Projector): {
        x: number;
        y: number;
        w: number;
        h: number;
    } | null;
    priceRange(): {
        min: number;
        max: number;
    } | null;
    schema(): SettingsSchema;
    shapes(ctx: ShapeContext): DrawingShape[];
    protected writeProps(): Record<string, unknown> | undefined;
    protected readProps(props: Record<string, unknown>): void;
}

/**
 * Shared base for two-anchor straight-line tools (extended line, info line, trend angle).
 * Both endpoints move freely on time + price; the body is a finite segment by default
 * (subclasses override `hitTest` when the line extends past its anchors). Painting is
 * dispatched by `type`, so this only owns the geometry.
 */
declare abstract class TwoPointLine extends Drawing {
    anchorSchema(): {
        min: number;
        max: number;
        slots: AnchorSlot[];
    };
    protected pixels(proj: Projector): [number, number, number, number] | null;
    hitTest(px: number, py: number, proj: Projector, tol: number): boolean;
    handlePoints(proj: Projector): Array<[number, number]>;
    hitHandle(px: number, py: number, proj: Projector, tol: number): number;
    bounds(proj: Projector): {
        x: number;
        y: number;
        w: number;
        h: number;
    } | null;
    priceRange(): {
        min: number;
        max: number;
    } | null;
    schema(): SettingsSchema;
}

/**
 * A one-anchor, price-pinned label — the shared base for plain Text, a Note plate, and a Price
 * Label tag. Subclasses supply `type`, `schema()`, an optional `defaultLabel()`/`labelText()`, and
 * (when they paint a body) a painter branch; the anchor geometry, hit-test, handle, bounds, and
 * price range are all common.
 */
declare abstract class PinnedLabel extends Drawing {
    /** The placeholder text when no text has been entered yet. */
    protected defaultLabel(): MessageLike;
    placeholderText(): MessageLike | null;
    /** The string used to size the approximate hit box (subclasses with computed text override it). */
    protected labelText(): string;
    anchorSchema(): {
        min: number;
        max: number;
        slots: AnchorSlot[];
    };
    /** Approximate pixel box of the label (the painter renders the precise glyphs). */
    protected box(proj: Projector): {
        x: number;
        y: number;
        w: number;
        h: number;
    } | null;
    hitTest(px: number, py: number, proj: Projector, _tol: number): boolean;
    handlePoints(proj: Projector): Array<[number, number]>;
    hitHandle(px: number, py: number, proj: Projector, tol: number): number;
    bounds(proj: Projector): {
        x: number;
        y: number;
        w: number;
        h: number;
    } | null;
    priceRange(): {
        min: number;
        max: number;
    } | null;
}

/**
 * Shared base for multi-line drawings (channels, pitchfork). The line math lives in
 * one place — the abstract {@link geometry} (pixel segments + optional fill) — and
 * hit-testing, handle positions, and bounds all derive from it + the anchors.
 * Subclasses supply `type`, `anchorSchema`, `geometry`, `priceRange`, and `schema`.
 */
declare abstract class SegmentDrawing extends Drawing {
    /** Pixel line segments + optional fill polygon (consumed by hit-test AND the painter). */
    abstract geometry(proj: Projector): SegmentGeometry | null;
    hitTest(px: number, py: number, proj: Projector, tol: number): boolean;
    handlePoints(proj: Projector): Array<[number, number]>;
    hitHandle(px: number, py: number, proj: Projector, tol: number): number;
    bounds(proj: Projector): {
        x: number;
        y: number;
        w: number;
        h: number;
    } | null;
}

/**
 * A single-anchor glyph/icon stamp: a fixed-pixel unicode symbol drawn at one point (centered on
 * the anchor), never scaling with zoom. The glyph + size are per-instance props chosen from {@link
 * GLYPH_OPTIONS} / {@link STAMP_SIZE_OPTIONS}; subclasses set `type` + the default glyph. Mirrors
 * the ArrowMark stamp rig.
 */
declare abstract class GlyphStamp extends Drawing {
    glyph: string;
    size: string;
    protected abstract defaultGlyph(): string;
    constructor(init: Partial<SerializedDrawing> & {
        paneId: string;
    });
    /** The on-screen glyph size in px for the current named size. */
    sizePx(): number;
    anchorSchema(): {
        min: number;
        max: number;
        slots: AnchorSlot[];
    };
    /** The anchor pixel (the glyph box is sizePx() square, centered here). */
    center(proj: Projector): [number, number] | null;
    hitTest(px: number, py: number, proj: Projector, tol: number): boolean;
    handlePoints(proj: Projector): Array<[number, number]>;
    hitHandle(px: number, py: number, proj: Projector, tol: number): number;
    bounds(proj: Projector): {
        x: number;
        y: number;
        w: number;
        h: number;
    } | null;
    priceRange(): {
        min: number;
        max: number;
    } | null;
    schema(): SettingsSchema;
    protected writeProps(): Record<string, unknown>;
    protected readProps(props: Record<string, unknown>): void;
}

/** One configurable Fibonacci entry — a ratio (or sequence index) with color / enabled / label. */
interface FibLevel {
    ratio: number;
    color: string;
    enabled: boolean;
    label?: string;
}
/** Font size for the entry numbers / labels (cycled by the bar buttons). */
type FibTextSize = 'small' | 'normal' | 'large' | 'huge';
/** A resolved entry's pixel line + auto-number + custom-label placement (the painter's input). */
interface FibEntryLine {
    color: string;
    label?: string;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    numberText: string;
    numberX: number;
    numberY: number;
    numberAlign: 'left' | 'center' | 'right';
    labelX: number;
    labelY: number;
}
/**
 * Shared base for every Fibonacci tool (retracement, extension, fan, time zones,
 * trend extension). Holds the editable per-entry config — `levels` (ratio / color /
 * enabled / label) plus number/label font sizes — which drives the settings gear
 * panel, persisted through `props`. Hit-test, handles, schema, and serialization all
 * derive from the abstract {@link entryLines}; subclasses only supply their default
 * ratio set, anchor count, geometry (`entryLines`), and price range.
 */
declare abstract class FibRatios extends Drawing {
    /** Editable per-entry config (seeded from {@link defaultLevels}, persisted via props). */
    levels: FibLevel[];
    /** Font size of the auto numbers (bar button cycles it). */
    numbersSize: FibTextSize;
    /** Font size of the custom labels (bar button cycles it). */
    labelsSize: FibTextSize;
    constructor(init: Partial<SerializedDrawing> & {
        paneId: string;
    });
    /** The tool's default entry set (ratios + colors), all enabled. */
    abstract defaultLevels(): readonly FibLevel[];
    /** ENABLED entries resolved to pixel lines + label placement — the painter's input. */
    abstract entryLines(proj: Projector): FibEntryLine[] | null;
    /** Optional fill bands between entries (retracement/extension override); default none. */
    fillBands(_proj: Projector): Array<{
        color: string;
        x: number;
        y: number;
        w: number;
        h: number;
    }>;
    editableLevels(): FibLevel[] | null;
    anchorSchema(): {
        min: number;
        max: number;
        slots: AnchorSlot[];
    };
    hitTest(px: number, py: number, proj: Projector, tol: number): boolean;
    handlePoints(proj: Projector): Array<[number, number]>;
    hitHandle(px: number, py: number, proj: Projector, tol: number): number;
    bounds(proj: Projector): {
        x: number;
        y: number;
        w: number;
        h: number;
    } | null;
    schema(): SettingsSchema;
    protected writeProps(): Record<string, unknown>;
    /**
     * Labels this tool used to seed on its default levels and no longer does. A saved level
     * that still carries one is read without it, so its number follows its ratio. Only these
     * exact labels are dropped: any other label, a number included, is the user's own.
     */
    protected retiredLevelLabels(): ReadonlySet<string> | null;
    protected readProps(props: Record<string, unknown>): void;
}

/** Which side of the levels their ratio and price text sits on. */
type FibLabelSide = 'left' | 'right';
/** A resolved (enabled) level in pixels: its price, color, label, and line to stroke. */
interface FibLevelLine {
    ratio: number;
    color: string;
    label?: string;
    price: number;
    x1: number;
    x2: number;
    y: number;
}
/**
 * Shared base for the horizontal Fibonacci level tools (retracement, extension): two
 * anchors define a price range; each level is a horizontal line at
 * `p1.price + ratio·(p2.price − p1.price)`, spanning the anchors' time range, with
 * fill bands between consecutive levels. Subclasses just declare the default ratio set.
 */
declare abstract class FibLevels extends FibRatios {
    /** Show each level's ratio beside it. */
    showRatios: boolean;
    /** Show each level's price beside it. */
    showPrices: boolean;
    /** Where the ratio / price text sits. */
    labelSide: FibLabelSide;
    /** Tint the bands between levels. */
    background: boolean;
    constructor(init: Partial<SerializedDrawing> & {
        paneId: string;
    });
    /** Price of a level for the two anchor prices; subclasses override to change which anchor ratio 0 sits on. */
    protected levelPrice(ratio: number, p1: number, p2: number): number;
    /** Per-level pixel line + price for the ENABLED levels, spanning the anchors' time range. */
    levelLines(proj: Projector): FibLevelLine[] | null;
    entryLines(proj: Projector): FibEntryLine[] | null;
    /** The text beside a level: its ratio, its price, both, or nothing. */
    private levelText;
    fillBands(proj: Projector): Array<{
        color: string;
        x: number;
        y: number;
        w: number;
        h: number;
    }>;
    priceRange(): {
        min: number;
        max: number;
    } | null;
    schema(): SettingsSchema;
    protected writeProps(): Record<string, unknown>;
    protected readProps(props: Record<string, unknown>): void;
}

/** Center + base pixel radius + the arc sweep [a0, a1] shared by every concentric-ring fib tool. */
interface RadialGeom {
    cx: number;
    cy: number;
    R0: number;
    a0: number;
    a1: number;
}
/**
 * Shared base for the concentric-ring Fibonacci tools (circles, arcs, wedge). Each is the
 * Circle-style hybrid: a data-anchored center with PIXEL-space radii (`R0 · ratio`). Subclasses
 * supply {@link radial} (center + base radius + angular sweep) and any {@link boundingLines};
 * the painter draws each enabled level as `ctx.arc(cx, cy, R0·ratio, a0, a1)`.
 */
declare abstract class RadialFib extends FibRatios {
    /** Center, base pixel radius, and the arc sweep — null until enough anchors are placed. */
    abstract radial(proj: Projector): RadialGeom | null;
    /** Straight lines drawn alongside the rings (baseline / wedge rays); previewed before `radial` resolves. */
    boundingLines(_proj: Projector): Array<[number, number, number, number]>;
    entryLines(_proj: Projector): FibEntryLine[] | null;
    hitTest(px: number, py: number, proj: Projector, tol: number): boolean;
    priceRange(): {
        min: number;
        max: number;
    } | null;
}

/**
 * Shared rig for the two-anchor pinned-box annotations — a text box (anchor[1]) tied to a target
 * point (anchor[0]): Callout (speech bubble), Comment (rounded balloon), Price Note (leader + box),
 * Signpost (pole + plate). The geometry, hit-test, the pin-the-target body drag, and the schema are
 * common; subclasses set `type`, an optional `defaultLabel()`, and differ only in the painter.
 */
declare abstract class CalloutBase extends Drawing {
    constructor(init: Partial<SerializedDrawing> & {
        paneId: string;
    });
    /** The placeholder text seeded for a fresh annotation. */
    protected defaultLabel(): MessageLike;
    placeholderText(): MessageLike | null;
    /** The string used to size the approximate hit box (auto-text subclasses override it). */
    protected labelText(): string;
    anchorSchema(): {
        min: number;
        max: number;
        slots: AnchorSlot[];
    };
    /** Approximate pixel box around the box anchor (the painter renders the precise glyphs). */
    box(proj: Projector): {
        x: number;
        y: number;
        w: number;
        h: number;
    } | null;
    /** The target tip + box-center pixels (drives the painter, hit-test, and the tip handle). */
    points(proj: Projector): [[number, number], [number, number]] | null;
    hitTest(px: number, py: number, proj: Projector, tol: number): boolean;
    /** Only the pointer tip is a draggable handle — the box is moved by dragging its body, so no
     *  handle dot sits over the text. */
    handlePoints(proj: Projector): Array<[number, number]>;
    hitHandle(px: number, py: number, proj: Projector, tol: number): number;
    /** A body drag moves only the box; the pointer tip stays pinned at its target. */
    translateBody(dt: number, dp: number, orig: DrawingPoint[]): DrawingPoint[];
    bounds(proj: Projector): {
        x: number;
        y: number;
        w: number;
        h: number;
    } | null;
    priceRange(): {
        min: number;
        max: number;
    } | null;
    schema(): SettingsSchema;
}

/**
 * Declare a translatable message: a stable, dotted id and its English text in ICU message
 * syntax (`'{count, plural, one {# bar} other {# bars}}'`). The descriptor is inert data;
 * a translator's `t()` resolves it. The build extracts every `msg()` call with literal
 * arguments into the English catalog, so keep both arguments string literals.
 */
declare function msg(id: string, defaultMessage: string): MessageDescriptor;
/**
 * A message with values bound to its arguments, for display text declared before its
 * values are known to the code that renders it (`withValues(BAND, { n: 2 })` reads
 * "Band #2"). A translator formats the bound values; values passed to `t()` win.
 */
declare function withValues(message: MessageDescriptor, values: MessageArgs): MessageDescriptor;

/**
 * Register a locale pack: a locale tag and its messages (id → ICU message). Several packs
 * may share a tag (the core's, a plugin's, the host's); for the same id the pack
 * registered last wins. Registration is a call, never an import side effect. Returns the
 * disposer that removes this pack again.
 */
declare function registerLocale(pack: LocalePack): () => void;
/** The tags of every registered pack, in registration order (duplicates collapsed). */
declare function registeredLocales(): string[];

/**
 * A standalone translator for UI built outside a chart (a kit component, a host panel).
 * Charts, workspaces and widgets carry their own as `i18n`.
 */
declare function createTranslator(options?: LocalizationOptions): Translator;

/**
 * Shared base for the pattern tools (harmonic XABCD / ABCD, Elliott waves, head &
 * shoulders): a fixed-vertex polyline whose anchors are labelled, optionally tinted,
 * and optionally annotated with consecutive-leg ratios. Each subclass only supplies its
 * vertex labels (which fix the anchor count) and toggles ratios / fill / neckline.
 */
declare abstract class PatternDrawing extends Drawing {
    /** The label drawn at each anchor (empty string ⇒ no label). Its length is the vertex count. */
    abstract vertexLabels(): readonly MessageLike[];
    /** Show consecutive-leg retracement ratios (harmonic patterns). */
    legRatios(): boolean;
    /** Vertex-index triples to tint (the harmonic body), or none. */
    fillTriangles(): ReadonlyArray<readonly [number, number, number]>;
    /** Two vertex indices whose line is drawn as an extended neckline (head & shoulders), or null. */
    necklineIndices(): readonly [number, number] | null;
    anchorSchema(): {
        min: number;
        max: number;
        slots: AnchorSlot[];
    };
    handlePoints(proj: Projector): Array<[number, number]>;
    hitTest(px: number, py: number, proj: Projector, tol: number): boolean;
    hitHandle(px: number, py: number, proj: Projector, tol: number): number;
    bounds(proj: Projector): {
        x: number;
        y: number;
        w: number;
        h: number;
    } | null;
    priceRange(): {
        min: number;
        max: number;
    } | null;
    /** The harmonic pattern's name (drawn as a badge), or null for a plain pattern. */
    patternName(): MessageLike | null;
    /** Whether the leg ratio shown at vertex `i` is within the pattern's ideal band (null = no rule). */
    ratioOk(_i: number): boolean | null;
    /** Whether ALL the pattern's defining ratios are satisfied (null = not enough points / not harmonic). */
    valid(): boolean | null;
    /** Consecutive-leg ratio at vertex `i` (≥2): |leg(i-1,i)| / |leg(i-2,i-1)| in price. */
    ratioAt(i: number): number | null;
    schema(): SettingsSchema;
}

/** A closed [min, max] Fibonacci-ratio band (tolerance is baked into the width). */
interface RatioBand {
    min: number;
    max: number;
}
/** Ideal ratio bands for the four harmonic legs (B/X retrace, C/B retrace, D/C extension, D/X completion). */
interface HarmonicRanges {
    ab: RatioBand;
    bc: RatioBand;
    cd: RatioBand;
    ad: RatioBand;
}
/**
 * Shared base for the named harmonic patterns (Gartley, Bat, Butterfly, Crab, Shark). A 5-point
 * XABCD whose legs are validated against per-pattern Fibonacci bands: the three consecutive
 * ratios (AB/XA, BC/AB, CD/BC) plus the non-adjacent completion AD/XA. {@link valid} is true when
 * all four lie in band; the painter colors each leg ratio + draws a name/✓✗ badge from these hooks.
 * (Cypher overrides the model — its C/D measure against XA/XC.)
 */
declare abstract class HarmonicPattern extends PatternDrawing {
    vertexLabels(): readonly string[];
    legRatios(): boolean;
    fillTriangles(): ReadonlyArray<readonly [number, number, number]>;
    abstract patternName(): MessageLike;
    /** The pattern's ideal ratio bands. */
    protected abstract ranges(): HarmonicRanges;
    /** A named leg ratio in price space (absolute), or null if a leg is degenerate. */
    protected legValue(name: 'ab' | 'bc' | 'cd' | 'ad'): number | null;
    protected inBand(v: number | null, b: RatioBand): boolean;
    ratioOk(i: number): boolean | null;
    valid(): boolean | null;
}

/** What a drawing type contributes to the toolbar + factory (renderer-neutral). */
interface DrawingTypeMeta {
    type: DrawingTypeKey;
    /** Toolbar group id (e.g. `'lines'`, `'shapes'`, `'annotations'`). */
    group: string;
    /** The tool's name (toolbar, settings, object tree); a message reads in the chart's language. */
    label: MessageLike;
    /** Inline SVG markup for the toolbar button — no DOM, renderer paints it. */
    icon: string;
    defaultStyle: DrawingStyle;
    /** The tool's body REPLACES the series pixels inside its area (an opaque inset): a fresh
     *  instance then starts ABOVE the pane's series stack instead of just under the candles —
     *  under them its content would be buried. The user can still reorder it afterwards. */
    coversSeries?: boolean;
    /** One short sentence prompting the placement gesture, shown by the renderer at the
     *  bottom of the chart while the tool is armed and no placement has started yet. */
    placementHint?: MessageLike;
    /** The tool stays armed after each placement, whatever stay-in-drawing-mode says (a
     *  brush: one stroke is rarely the whole drawing). */
    staysArmed?: boolean;
    /** `false` keeps the type off the default toolbar: the host arms it from its own
     *  interface. A toolbar configured with explicit `tools` or `groups` still lists it
     *  when they name it. */
    toolbar?: boolean;
    /** Build an instance from a (partial) serialized record. Serves create + deserialize. */
    create(init: Partial<SerializedDrawing> & {
        paneId: string;
    }): Drawing;
}
/** A toolbar group a host adds for its own tools. */
interface DrawingGroupMeta {
    /** The id the tools name as their `group`. */
    id: string;
    /** The group's name; a message reads in the chart's language. */
    label: MessageLike;
    /** Inline SVG markup for the group's toolbar button while the group has no tool. With
     *  tools, the button shows the last-used tool's icon, like the built-in groups. */
    icon?: string;
    /** Keep the group on the toolbar while it has no tool. Default false: a group shows
     *  once a tool names it. An empty group shows only where its menu has something to
     *  list (an action a shell contributes to it). */
    showEmpty?: boolean;
}
/**
 * Follow the registry: `cb` runs after a type or a group is registered, replaced or
 * unregistered. Charts follow it themselves (their toolbar and their drawings update);
 * a host needs it only for a tool list of its own. Returns the unsubscribe.
 */
declare function onDrawingTypesChange(cb: () => void): () => void;
/** Register (or replace) a drawing type. Built-ins register at module load; new
 *  types (fibs/patterns) call this — no base/port/facade change. Every chart's toolbar
 *  follows, and drawings of the type that were waiting for it come back as themselves. */
declare function registerDrawingType(meta: DrawingTypeMeta): void;
/**
 * Unregister a drawing type. Its tool leaves the toolbars; the drawings of that type stay
 * in their charts and documents as placeholders, and come back when the type is registered
 * again. Returns whether a type was removed.
 */
declare function unregisterDrawingType(type: string): boolean;
/** Register (or rename) a toolbar group for custom tools. A tool whose `group` names no
 *  registered group still gets one, labelled with the id. */
declare function registerDrawingGroup(meta: DrawingGroupMeta): void;
/** Remove a toolbar group's registration (its tools keep the group, labelled with its id). */
declare function unregisterDrawingGroup(id: string): boolean;
/** A registered type as the read APIs hand it out: its label and hint as plain text. */
type ResolvedDrawingTypeMeta = DrawingTypeMeta & {
    label: string;
    placementHint?: string;
};
/** A registered drawing type, its label and hint in `i18n`'s language (English without one). */
declare function getDrawingType(type: string, i18n?: Translator): ResolvedDrawingTypeMeta | undefined;
/** Every registered drawing type, labels in `i18n`'s language (English without one). */
declare function drawingTypes(i18n?: Translator): ResolvedDrawingTypeMeta[];
/** Build a fresh drawing of `type` on `paneId`, seeding the type's default style. */
declare function createDrawing(type: DrawingTypeKey, init: Partial<SerializedDrawing> & {
    paneId: string;
}): Drawing | null;
/** Rehydrate a {@link Drawing} from a plain record, or null for an unknown type. */
declare function deserializeDrawing(doc: SerializedDrawing): Drawing | null;
/**
 * Rebuild a drawing from its saved record, whatever its type: a registered type gives the
 * real drawing, any other a placeholder that keeps the record whole until the type is
 * registered. This is how documents load, so a drawing is never dropped for being unknown.
 */
declare function reviveDrawing(doc: SerializedDrawing): Drawing;
/** Whether `type` is one of the tools Vela ships (as opposed to one a host registered). */
declare function isBuiltinDrawingType(type: string): boolean;

/**
 * Pure hit-test geometry for user drawings. Lives in core (not `renderers/`)
 * because {@link Drawing} hit-test methods consume it and core must not import
 * from a renderer. All inputs/outputs are media pixels; no DOM, no canvas.
 */
/** Distance from point (px,py) to the segment (ax,ay)→(bx,by). */
declare function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number;
/** Distance from a point to a polyline (min over its segments); ∞ for <2 points. */
declare function distToPolyline(px: number, py: number, pts: ReadonlyArray<readonly [number, number]>): number;
/** Whether (px,py) lies inside the axis-aligned box, expanded by `pad` px. */
declare function pointInBox(px: number, py: number, x1: number, y1: number, x2: number, y2: number, pad?: number): boolean;
/** Whether (px,py) is within `r` px of the circle centered at (cx,cy). */
declare function pointInCircle(px: number, py: number, cx: number, cy: number, r: number): boolean;
/** Ray-casting point-in-polygon (for filled channel/shape interiors). <3 points ⇒ false. */
declare function pointInPolygon(px: number, py: number, poly: ReadonlyArray<readonly [number, number]>): boolean;
/**
 * Index of the handle within `rad` px of (px,py), else -1. Handles are tested in
 * order; the first match wins (callers pass them in priority order).
 */
declare function handleAt(px: number, py: number, handles: ReadonlyArray<readonly [number, number]>, rad?: number): number;
/**
 * Extend a segment p1→p2 to the chart edges per Pine-style `extend`. Returns the
 * endpoints to stroke (left→right not guaranteed; arrowheads use the originals).
 * Mirrors `renderers/shared/drawing-geometry.extendEndpoints` but lives in core
 * so a drawing's hit-test can extend without importing from a renderer.
 */
declare function extendRay(x1: number, y1: number, x2: number, y2: number, extend: 'none' | 'left' | 'right' | 'both', width: number, height: number): [number, number, number, number];

/**
 * Parse a tick-count timeframe (`1T`, `100T`, `1000T`, or bare `T` ⇒ `1`). Returns the
 * positive integer tick count, or `null` for any non-tick timeframe.
 */
declare function parseTickTimeframe(timeframe: string): number | null;
/** Whether `timeframe` is a tick-count resolution (`1T`, `100T`, …). */
declare function isTickTimeframe(timeframe: string): boolean;
/**
 * Whether bars on `timeframe` have no fixed wall-clock duration (tick bars, etc.).
 * Fixed-duration assumptions — time-based gap healing, bar-close countdowns, and
 * time-keyed deduplication — stand down for these series.
 */
declare function isVariableDurationTimeframe(timeframe: string): boolean;
/**
 * Bar duration in ms for a Vela timeframe: a bare number is **minutes** (Pine
 * resolution — `60` = 1h, `240` = 4h), `D`/`W`/`M` are the named periods, also with a
 * count (`1D`, `2W`, `3M`, `12M`), `S` counts seconds (`30S`), and the `15m`/`4h`/`1d`/`1w`
 * aliases are also accepted. Letters are case-insensitive except `M` (month) vs `m`
 * (minute). Falls back to 1h for anything unparsed.
 */
declare function timeframeToMs(timeframe: string): number;

/**
 * Context handed to a {@link SeriesAdapter} for one `(provider, ticker, timeframe)` request.
 * Everything needed to read base data, metadata, or extended provider surfaces without
 * reaching into feed internals.
 */
interface SeriesAdapterContext {
    /** Registered provider name (e.g. `'binance'`). */
    readonly providerName: string;
    /** The registered provider instance (narrow with a type guard for extended feeds). */
    readonly provider: DataProvider;
    /** Provider-scoped ticker (without the `provider:` prefix). */
    readonly ticker: string;
    /** Requested chart timeframe (e.g. `'100T'`). */
    readonly timeframe: string;
    /** Trading session (`'regular'` | `'extended'` | `'all'`), when declared. */
    readonly session?: string;
    /** Cached per-symbol metadata from the owning provider, when available. */
    symbolInfo(): Promise<SymbolInfo | undefined>;
}
/**
 * A pluggable series adapter for custom or synthetic timeframe families (tick bars, volume
 * bars, range bars, derived resolutions). Registered globally through
 * {@link registerSeriesAdapter}; `MultiProviderFeed` consults registered adapters before
 * calling a provider's `getBars`/`subscribe` directly.
 */
interface SeriesAdapter {
    /** Stable id — re-registering an id replaces the previous adapter. */
    readonly id: string;
    /** Return true when this adapter handles `(timeframe, provider)` (first match wins). */
    matches(timeframe: string, provider: DataProvider, providerName: string): boolean;
    /** Fetch historical bars for the adapted series. Throw `DataUnavailableError` to refuse permanently. */
    getBars(ctx: SeriesAdapterContext, range: BarRange): Promise<OHLCV[]>;
    /** Stream live updates for the adapted series. Absent ⇒ the feed polls `getBars`. */
    subscribe?(ctx: SeriesAdapterContext, onBar: (bar: OHLCV) => void): Unsubscribe;
    /** Optional per-symbol availability check powering timeframe picker gating. */
    supports?(ctx: Omit<SeriesAdapterContext, 'timeframe'>, timeframe: string): boolean | Promise<boolean>;
}
/**
 * Register a {@link SeriesAdapter}. Re-registering the same `id` replaces it. Returns a
 * disposer that removes this registration (leaving any later replacement intact).
 */
declare function registerSeriesAdapter(adapter: SeriesAdapter): () => void;
/** Remove a registered series adapter by id. */
declare function unregisterSeriesAdapter(id: string): void;
/** All currently registered series adapters, in registration order. */
declare function seriesAdapters(): readonly SeriesAdapter[];

/** Things that need a stable id within an indicator instance. */
type IdentifiableKind = SeriesKind | 'fill' | 'background' | 'hline' | 'line' | 'box' | 'label' | 'polyline' | 'linefill' | 'table';
/**
 * Content-addressed id for a plotted element, stable across re-runs of
 * identical source.
 *
 * Deliberately NOT an engine's own callsite counter: those renumber whenever the
 * source is edited (insert a plot near the top and every downstream callsite
 * shifts), so keying persistent state on one would silently rebind to the wrong
 * element. The ordinal disambiguates multiple plots that share a title within one
 * indicator. Every engine MUST mint its series ids through this — it is the
 * identity contract value patches are keyed by.
 */
declare function stableSeriesId(parts: {
    instanceId: string;
    kind: IdentifiableKind;
    title: string;
    ordinal: number;
}): string;

/**
 * Whether `style` can draw the symbol `facts` describe. `null`/`undefined` facts (not known
 * yet, or a source that states none) ⇒ every style applies. A registered type answers
 * through its `supports` predicate (a throwing one counts as supporting).
 */
declare function priceStyleApplies(style: string, facts: Readonly<SymbolFacts> | null | undefined): boolean;
/**
 * The style a chart set to `style` draws for the symbol `facts` describe: `style` itself
 * when it applies, else the first of {@link PRICE_STYLE_FALLBACKS} among `known` (the style
 * ids that exist right now) that applies, else `style` (nothing better to offer).
 */
declare function shownPriceStyle(style: string, facts: Readonly<SymbolFacts> | null | undefined, known: readonly string[]): string;

/**
 * Register default values for renderer features — every chart built afterwards applies
 * them once its renderer is mounted, before the first paint. Keys are renderer feature
 * names (`chart.renderer.features`); one the active renderer does not support is warned
 * about and ignored, exactly as `renderer.set()` does.
 *
 * These are DEFAULTS, not locks: an explicit `chart.renderer.set(...)`, an applied config
 * template, or the user's own in-chart settings still win afterwards. Charts already
 * built are untouched. Returns a disposer that removes precisely the values it set
 * (leaving any later re-registration of the same key in place).
 */
declare function registerRendererDefaults(values: Record<string, unknown>): () => void;
/** Drop registered defaults by key — all of them when called with no arguments. */
declare function unregisterRendererDefaults(...keys: string[]): void;
/** The defaults a chart applies at construction (empty when no plugin registered any). */
declare function rendererDefaults(): Record<string, unknown>;

/** The shell options a plugin may give a default. */
interface ShellDefaults {
    /** The right-edge toolbar (`sidebar`), as a shell option takes it. */
    sidebar?: boolean | SidebarComposition;
    /** Default timeframe presets for shells constructed without an explicit `timeframes` option. */
    timeframes?: readonly string[];
}
/**
 * Register defaults for shell options. Every shell built afterwards uses one where its host
 * gave no value for that option: the host's own value, `false` included, always wins. Shells
 * already built are untouched. Returns a disposer that removes precisely the values it set
 * (leaving any later re-registration of the same key in place).
 */
declare function registerShellDefaults(values: ShellDefaults): () => void;
/** Drop registered defaults by key — all of them when called with no arguments. */
declare function unregisterShellDefaults(...keys: Array<keyof ShellDefaults>): void;
/** The defaults a shell applies at construction (empty when no plugin registered any). */
declare function shellDefaults(): ShellDefaults;

/** One stored column: `values[i]` belongs to row `row0 + i`. */
interface HeatmapColumnData {
    readonly row0: number;
    readonly values: Float32Array;
}
/** A span of column indices that changed, both ends included. */
type HeatmapChange = readonly [lo: number, hi: number];
/** The distribution of a grid's values, for a threshold control. */
interface HeatmapHistogram {
    min: number;
    max: number;
    /** How many sampled values fall in each of the equal-width bins between `min` and `max`. */
    counts: number[];
}
declare class HeatmapGrid {
    private step;
    private origin;
    private edges;
    private bucket;
    private aggregate;
    private maxColumns;
    private columnMs;
    private cols;
    /** The index of `cols[0]`. Indices are stable: older history arriving lowers it, and
     *  dropping the oldest columns raises it, without renumbering the columns kept. */
    private base;
    private pooled;
    private journal;
    private listeners;
    private ver;
    private struct;
    private rowLo;
    private rowHi;
    private sampled;
    private warnedSpan;
    constructor(options?: HeatmapGridOptions);
    /** Apply options. Changing `rows` empties the grid: stored columns are bound to their lattice. */
    configure(options: HeatmapGridOptions): void;
    setRows(rows: HeatmapRows): void;
    /** The number of rows with `edges`; `null` for stepped rows, which are unbounded. */
    get rowCount(): number | null;
    /** The row a price falls in. With `edges`, -1 outside them. */
    rowOf(price: number): number;
    /** A price as a continuous row coordinate: its integer part is the row, its fraction
     *  how far up the row the price sits. With `edges`, -1 outside them. */
    rowCoord(price: number): number;
    /** The low price of a row (the high price of row `r` is `rowLow(r + 1)`). */
    rowLow(row: number): number;
    /** The rows that hold a value in at least one column, both ends included, or `null` when empty. */
    rowExtent(): [number, number] | null;
    /** Replace every column. */
    set(columns: readonly HeatmapColumn[]): void;
    /**
     * Add columns, each at its place by `time`: a later one is appended, an earlier one
     * joins the history, and one whose `time` is already held replaces that column. A live
     * feed calls this for every snapshot — a repeated `time` updates the forming column.
     */
    add(columns: HeatmapColumn | readonly HeatmapColumn[]): void;
    /** Drop every column that starts before `time`. */
    trimBefore(time: number): void;
    clear(): void;
    /** Be told after the grid changed. Returns the unsubscribe. */
    onChange(listener: () => void): () => void;
    /** The number of columns. */
    get size(): number;
    /** Changes on every write. */
    get version(): number;
    /** Changes when columns were replaced or renumbered wholesale, so that nothing read
     *  before can be patched. */
    get structure(): number;
    /** The index of the oldest column (the newest is `firstIndex + size - 1`). */
    get firstIndex(): number;
    get options(): {
        bucket: HeatmapBucket;
        aggregate: HeatmapAggregate;
    };
    /** When the column at an index starts. */
    timeAt(index: number): number;
    /**
     * When the column at an index ends: its own `end`, else the next column's start, else
     * (the newest column) its start plus one column's length. `fallbackMs` is that length
     * when the grid has neither `columnMs` nor two columns to measure.
     */
    endAt(index: number, fallbackMs?: number): number;
    /** The index of the last column that starts at or before `time` (`firstIndex - 1` when none does). */
    indexAt(time: number): number;
    /**
     * The cell holding a time and a price, or `null` outside the columns or the rows.
     * `fallbackMs` is how long the only column of a grid lasts when nothing says (see
     * `endAt`); by default it has no end.
     */
    cellAt(time: number, price: number, fallbackMs?: number): HeatmapCell | null;
    /** The value at a time and a price, or `null` where there is none. */
    valueAt(time: number, price: number): number | null;
    /**
     * A column pooled over time: at `level` k, bucket `b` combines the columns of indices
     * `[b * 2^k, (b + 1) * 2^k)` as the grid's `aggregate` says. Level 0 is the stored
     * columns. `null` where no column exists.
     */
    column(level: number, bucket: number): HeatmapColumnData | null;
    /**
     * What changed after `version`: `null` for nothing, the spans of column indices that
     * changed, or `'all'` when the change cannot be told apart (replaced data, or a version
     * too old for the journal).
     */
    changedSince(version: number): HeatmapChange[] | 'all' | null;
    /** Up to 65,536 of the grid's values, spread evenly over the columns. Empty cells are left out. */
    sample(): Float32Array;
    /** The distribution of the values, for a control that picks the scale's bounds. */
    histogram(bins?: number): HeatmapHistogram;
    /** Position in `cols` of the last column starting at or before `time` (-1 when none). */
    private at;
    private build;
    private buildDense;
    private buildSparse;
    private pool;
    private grow;
    private trim;
    /** Drop the `n` oldest columns. The columns kept keep their indices. */
    private drop;
    /** Record a change to the columns `[lo, hi]` and drop the pooled columns built from them. */
    private mark;
    private log;
    private touchAll;
    private notify;
}

/**
 * The vertical axis of a heatmap: how prices fall into rows.
 *
 * - `{ step, origin? }` — rows of equal height. Row `r` covers
 *   `[origin + r * step, origin + (r + 1) * step)`. The lattice is unbounded: a column
 *   stores only the rows it has values for.
 * - `{ edges }` — rows of any height, for values that sit at irregular prices (strikes).
 *   `edges` is ascending and holds one more entry than there are rows.
 */
type HeatmapRows = {
    step: number;
    origin?: number;
} | {
    edges: ArrayLike<number>;
};
/**
 * One column of a heatmap: the values at one moment. Give the values in ONE of three forms.
 *
 * - `values` (dense): one value per row, lowest price first. With stepped rows, `from` is
 *   the price of the first value's row (default: the rows' origin). With `edges`, the
 *   values line up with the rows.
 * - `levels` (sparse): alternating `price, value, price, value, …`.
 * - `prices` + `sizes` (sparse): the same pairs as two arrays.
 *
 * Sparse values are put in their rows for you; several values in one row combine as the
 * grid's `bucket` says. `NaN` (or a missing row) means "no value": such a cell paints
 * nothing and reads as empty under the pointer, which is different from a zero.
 */
interface HeatmapColumn {
    /** When the column starts, in epoch milliseconds. */
    time: number;
    /** When it ends. Default: the next column's `time`. */
    end?: number;
    values?: ArrayLike<number>;
    from?: number;
    levels?: ArrayLike<number>;
    prices?: ArrayLike<number>;
    sizes?: ArrayLike<number>;
}
/** How several sparse values that land in one row combine. */
type HeatmapBucket = 'sum' | 'max' | 'last';
/**
 * How columns combine when the chart is zoomed out so far that several share one pixel.
 * `'max'` keeps the value farthest from zero, so a thin wall stays visible; `'mean'`
 * averages; `'last'` keeps the newest.
 */
type HeatmapAggregate = 'max' | 'mean' | 'last';
/** Options of a {@link HeatmapGrid}. */
interface HeatmapGridOptions {
    rows?: HeatmapRows;
    /** Default `'sum'`. */
    bucket?: HeatmapBucket;
    /** Default `'max'`. */
    aggregate?: HeatmapAggregate;
    /** Keep at most this many columns: the oldest are dropped as newer ones arrive. */
    maxColumns?: number;
    /** How long the newest column lasts when it has no `end`, in milliseconds. Default: the
     *  gap between the two newest columns, else one chart bar. */
    columnMs?: number;
}
/** One cell, as the pointer readout and `HeatmapGrid.cellAt` report it. */
interface HeatmapCell {
    /** The column's span, in epoch milliseconds. */
    time: number;
    end: number;
    /** The row's price span. */
    low: number;
    high: number;
    /** The cell's value, or `null` for an empty cell. */
    value: number | null;
}
/** The names of the built-in color ramps. The last four are diverging: their middle is the
 *  neutral color, for signed values. */
type HeatmapPaletteName = 'viridis' | 'magma' | 'inferno' | 'plasma' | 'cividis' | 'turbo' | 'ice' | 'fire' | 'mono' | 'redblue' | 'redgreen' | 'coolwarm' | 'spectral';
/** A color at a position of a ramp (`at` runs from 0, the low end, to 1). */
interface HeatmapColorStop {
    at: number;
    color: string;
}
/** A color ramp, low values first: a built-in name, evenly spaced colors, or explicit stops.
 *  Colors are hex or `rgb()`/`rgba()` strings; an alpha fades the ramp. */
type HeatmapPalette = HeatmapPaletteName | readonly string[] | readonly HeatmapColorStop[];
/** How a value is curved before it meets the ramp. `'sqrt'` and `'log'` give small values
 *  more of the ramp; both keep the sign of a negative value. */
type HeatmapTransform = 'linear' | 'sqrt' | 'log' | {
    pow: number;
};
/**
 * How values become colors.
 *
 * Without `mid` the scale is sequential: `min` maps to the low end of the ramp and `max` to
 * its high end. With `mid` it is diverging, for signed values: `mid` sits at the middle of
 * the ramp, `max` is the distance from `mid` that reaches either end, and `min` the
 * distance under which a value stays at the middle.
 *
 * A bound you leave out is read from the data (see `robust`).
 */
interface HeatmapScale {
    /** Default `'viridis'`, or `'redblue'` with `mid`. */
    palette?: HeatmapPalette;
    /** Read the ramp from its high end. */
    reverse?: boolean;
    /** Default `'linear'`. */
    transform?: HeatmapTransform;
    min?: number;
    max?: number;
    /** The neutral value of a diverging scale (usually 0). */
    mid?: number;
    /**
     * Where an automatic bound is read in the data, as quantiles from 0 to 1. Default
     * `[0.02, 0.98]`, which keeps a few extreme values from flattening every other color.
     * `false` uses the smallest and the largest value.
     */
    robust?: readonly [number, number] | false;
    /** Cut the ramp into this many flat color classes (2 or more). Default: continuous. */
    steps?: number;
    /** What a value under `min` does: take the lowest color (`'clamp'`, default) or paint
     *  nothing (`'hide'`), which makes `min` a threshold. */
    below?: 'clamp' | 'hide';
    /** What a value over `max` does: take the highest color (`'clamp'`, default) or paint nothing. */
    above?: 'clamp' | 'hide';
    /**
     * Two ramps split at a price: cells above it use `palette`, cells below it use
     * `split.below`. `at: 'last'` follows the chart's latest price.
     */
    split?: {
        at: number | 'last';
        below: HeatmapPalette;
    };
}
/**
 * How a cell is drawn.
 * - `'tiles'` fills it.
 * - `'smooth'` blends each row into the next, for continuous bands; columns stay distinct.
 * - `'surface'` blends in both directions, for a continuous field.
 * - `'beads'` draws a dash whose thickness grows with the value.
 * - `'dots'` draws a disc whose size grows with the value.
 * - `'ellipses'` draws a soft-edged ellipse as wide as the cell and as tall as the value
 *   makes it: flat for a small value, round for a large one, whose edge then reaches into
 *   the cells beside it so that a run of large values reads as one band.
 */
type HeatmapMark = 'tiles' | 'smooth' | 'surface' | 'beads' | 'dots' | 'ellipses';
/**
 * Lines where the values cross a level, drawn over the cells. Give the `levels`, or a
 * `step` for a line at every multiple of it.
 */
interface HeatmapContours {
    /** Up to 8 values. */
    levels?: readonly number[];
    step?: number;
    /** Default: the chart's text color. */
    color?: string;
    /** In pixels, 1 to 3. Default 1. */
    width?: number;
}
/** A corner of the heatmap's pane. */
type HeatmapCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
/** The look of a heatmap. Every member is optional. */
interface HeatmapView {
    /** Default `'tiles'`. */
    mark?: HeatmapMark;
    scale?: HeatmapScale;
    /** 0 to 1. Default 1. */
    opacity?: number;
    /** Space between cells in pixels: one number, or `[between columns, between rows]`.
     *  Applied where cells are large enough to keep most of their area. Default 0. */
    gap?: number | readonly [number, number];
    /** Run the newest column on to the right edge of the chart. */
    extendLast?: boolean;
    /** Lines where the values cross a level (a zero line on signed values, isolines). */
    contours?: HeatmapContours;
    /** How a value reads in cell labels, the pointer readout and the color bar. Default: an
     *  abbreviated number in the chart's locale. */
    format?: (value: number) => string;
    /** Print each cell's value inside it, where the cell has room. */
    labels?: boolean | {
        color?: string;
    };
    /** Bars of the newest column against the right edge. `width` is the share of the plot's
     *  width the largest value takes (default 0.12). */
    profile?: boolean | {
        width?: number;
    };
    /** A legend of the color scale in a corner of the pane (default `'top-right'`). */
    colorbar?: boolean | {
        position?: HeatmapCorner;
        title?: MessageLike;
    };
    /** What the pointer shows over a cell: a one-line readout (default), a magnified card of
     *  the cells around it, or nothing. */
    hover?: 'readout' | 'magnifier' | 'none';
    /** The painter. `'auto'` (default) uses the GPU when the device has one and the plain
     *  canvas painter otherwise; the other two force one. */
    backend?: 'auto' | 'webgl2' | 'canvas2d';
}
/** What a heatmap's data source is given when its heatmap starts on a chart. */
interface HeatmapSourceContext {
    /** The heatmap's indicator id on the chart. */
    readonly id: string;
    readonly symbol: string;
    readonly timeframe: string;
    /** Whether the chart streams live data (false during a bar replay). */
    readonly live: boolean;
    readonly session?: string;
    /** The heatmap's data: write columns here. */
    readonly grid: HeatmapGrid;
    /** The current values of the definition's `inputs`. */
    readonly inputs: Readonly<Record<string, InputValue>>;
    /** The chart's bars (always current). */
    bars(): readonly OHLCV[];
    /** The chart's market-data access. */
    readonly data: DataControl;
    fetchSeries?(symbol: string, timeframe: string, range: BarRange): Promise<OHLCV[]>;
    subscribeSeries?(symbol: string, timeframe: string, onBar: (bar: OHLCV) => void): Unsubscribe;
    /** Change part of the look from the data side (a scale bound a server sent). It wins
     *  over the definition's `view` until the heatmap stops. A `scale` patch changes the
     *  members it names and keeps the others. */
    setView(patch: HeatmapView): void;
    /**
     * Series, lines and levels to draw with the heatmap, as a native indicator emits them
     * (a line through each column's largest value, a level the cells cross). Series are
     * index-aligned to `bars()`.
     *
     * Call it inside `source()` with every series the heatmap will have, their values
     * `null` while the data is on its way: the first output decides which series exist,
     * and later calls update their values.
     */
    emit(output: NativeIndicatorOutput): void;
    /** The legend row's status: `'loading'`, `'live'` or `'idle'`. */
    setStatus(status: IndicatorStatus): void;
}
/** The hooks a data source may return. All are optional. */
interface HeatmapSource {
    /** The chart's bars changed: a tick, a new bar, older history. */
    onBars?(): void;
    /** The visible time range changed (debounced): load what scrolled into view. */
    onViewport?(range: VisibleRange): void;
    /** The user changed a setting. */
    onInputs?(inputs: Readonly<Record<string, InputValue>>): void;
    /** The heatmap was hidden: pause timers and streams. */
    suspend?(): void;
    resume?(): void;
    /** The heatmap was removed, or the chart switched market: release everything. */
    stop?(): void;
}
/** A heatmap type, as `defineHeatmap` registers it. */
interface HeatmapDefinition {
    /** The type key: what `chart.addNativeIndicator(type)` takes. Namespace it (`'acme.depth'`). */
    type: string;
    /** The name in the indicator picker, the legend and the settings dialog. */
    title: MessageLike;
    shortTitle?: MessageLike;
    /** `'price'` (default) paints over the price pane; `'new'` gives the heatmap a pane of its own. */
    pane?: 'price' | 'new';
    /** Where a new heatmap sits against the candles: `'behind'` (default) or `'front'`. The
     *  user can restack it afterwards like any indicator. */
    placement?: 'behind' | 'front';
    /** Allow several instances on one chart. */
    multiInstance?: boolean;
    /** `false` keeps the type out of the indicator picker. */
    catalog?: boolean;
    /** The settings the dialog shows. */
    inputs?: readonly InputSchema[];
    /** The rows, the way sparse values combine, and what is kept. A function reads the settings. */
    grid?: HeatmapGridOptions | ((inputs: Readonly<Record<string, InputValue>>) => HeatmapGridOptions);
    /** The look. A function reads the settings, so a setting can pick a palette or a mark. */
    view?: HeatmapView | ((inputs: Readonly<Record<string, InputValue>>) => HeatmapView);
    /** Whether the heatmap applies to a symbol (it may need data a provider lacks). */
    isSupported?(symbol: string, data: DataControl): boolean | Promise<boolean>;
    /** Called when the heatmap starts on a chart: fill `ctx.grid`, and return the hooks to follow the chart. */
    source(ctx: HeatmapSourceContext): HeatmapSource | void;
}

/**
 * Register a heatmap type. Add it to a chart with `chart.addNativeIndicator(type)`; it then
 * has a legend row, a settings dialog (its `inputs`), a place in the object tree and in
 * saved layouts, like any indicator. Returns the function that unregisters it.
 *
 * Register before the charts are built: a chart picks up the layers registered when it mounts.
 */
declare function defineHeatmap(def: HeatmapDefinition): () => void;

/** The built-in ramp names. */
declare const HEATMAP_PALETTES: readonly HeatmapPaletteName[];
/** A ramp as stops sorted by position. */
declare function paletteStops(palette: HeatmapPalette): HeatmapColorStop[];
/**
 * A ramp as `LUT_SIZE` colors: 4 bytes each, red, green, blue and (unmultiplied) alpha.
 * Colors blend with their alpha taken into account, so a ramp that fades to transparent
 * does not darken on the way.
 */
declare function buildLut(palette: HeatmapPalette, reverse?: boolean): Uint8Array;

export { createTranslator as $, type AnchorSpec as A, type BarsChange as B, CalloutBase as C, type DrawingDefinition as D, type HeatmapSource as E, type FibEntryLine as F, GlyphStamp as G, HEATMAP_PALETTES as H, type HeatmapSourceContext as I, type HeatmapTransform as J, type HeatmapView as K, type IdentifiableKind as L, type MessageValues as M, PinnedLabel as N, type PlacementStep as O, PatternDrawing as P, type RatioBand as Q, RadialFib as R, SegmentDrawing as S, type SeriesAdapter as T, type SeriesAdapterContext as U, ShapeDrawing as V, type ShapeHandle as W, type ShellDefaults as X, TwoPointLine as Y, UnknownDrawing as Z, createDrawing as _, type ComputeContext as a, defineDrawing as a0, defineHeatmap as a1, deserializeDrawing as a2, distToPolyline as a3, distToSegment as a4, drawingTypes as a5, extendRay as a6, getDrawingType as a7, handleAt as a8, buildLut as a9, unregisterDrawingType as aA, unregisterRendererDefaults as aB, unregisterSeriesAdapter as aC, unregisterShellDefaults as aD, withValues as aE, paletteStops as aa, isBuiltinDrawingType as ab, isTickTimeframe as ac, isVariableDurationTimeframe as ad, msg as ae, onDrawingTypesChange as af, parseTickTimeframe as ag, pointInBox as ah, pointInCircle as ai, pointInPolygon as aj, priceStyleApplies as ak, registerDrawingGroup as al, registerDrawingType as am, registerLocale as an, registerRendererDefaults as ao, registerSeriesAdapter as ap, registerShellDefaults as aq, registeredLocales as ar, rendererDefaults as as, reviveDrawing as at, seriesAdapters as au, shellDefaults as av, shownPriceStyle as aw, stableSeriesId as ax, timeframeToMs as ay, unregisterDrawingGroup as az, type DrawingGroupMeta as b, type DrawingTypeMeta as c, type FibLevel as d, FibLevels as e, FibRatios as f, HarmonicPattern as g, type HarmonicRanges as h, type HeatmapAggregate as i, type HeatmapBucket as j, type HeatmapCell as k, type HeatmapChange as l, type HeatmapColorStop as m, type HeatmapColumn as n, type HeatmapColumnData as o, type HeatmapContours as p, type HeatmapCorner as q, type HeatmapDefinition as r, HeatmapGrid as s, type HeatmapGridOptions as t, type HeatmapHistogram as u, type HeatmapMark as v, type HeatmapPalette as w, type HeatmapPaletteName as x, type HeatmapRows as y, type HeatmapScale as z };
