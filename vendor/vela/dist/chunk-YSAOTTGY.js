import { BEARISH, BULLISH, registerRendererLayer, registerNativeIndicator, unregisterNativeIndicator, unregisterRendererLayer, parseColor2, parseColor, beginPlotFrame } from './chunk-RD3I22C7.js';
export { iconMarkup, registerIcon } from '@luxalgo/vela-ui/icons';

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
    let changed = false;
    let all = false;
    const front = [];
    for (const c of built) {
      const n = this.cols.length;
      this.grow(c);
      if (n === 0 || c.time > this.cols[n - 1].time) {
        this.cols.push(c);
        this.mark(this.base + n, this.base + n);
        changed = true;
      } else if (c.time < this.cols[0].time) {
        if (front.length > 0 && front[front.length - 1].time === c.time) front[front.length - 1] = c;
        else front.push(c);
      } else {
        const i = this.at(c.time);
        if (this.cols[i].time === c.time) {
          this.cols[i] = c;
          this.mark(this.base + i, this.base + i);
          changed = true;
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
      changed = true;
    }
    const trimmed = this.trim();
    if (all) this.touchAll();
    else if (changed || trimmed) this.notify();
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
    const prev = this.cols[i - 1];
    return c.time + (this.columnMs ?? (prev ? c.time - prev.time : fallbackMs));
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
  changedSince(version) {
    if (version === this.ver) return null;
    const j = this.journal;
    if (j.length === 0 || j[0].version > version + 1) return "all";
    const out = [];
    for (const e of j) {
      if (e.version <= version) continue;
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
    const slotX = (t) => coords.logicalToX(coords.timeToLogical(t) - 0.5) * dpr;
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
function paletteStops(palette) {
  if (palette === "redgreen") {
    return [
      { at: 0, color: BEARISH },
      { at: 0.5, color: faded(BEARISH) },
      { at: 0.5, color: faded(BULLISH) },
      { at: 1, color: BULLISH }
    ];
  }
  const list = typeof palette === "string" ? HEATMAP_RAMPS[palette] ?? HEATMAP_RAMPS.viridis : palette;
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
  const t = transform === 1 ? Math.sqrt(a) : transform === 2 ? Math.log(Math.fround(1 + a)) : Math.pow(a, pow);
  return v < 0 ? -t : t;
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
  const t = scale.transform ?? "linear";
  const transform = t === "linear" ? 0 : t === "sqrt" ? 1 : t === "log" ? 2 : 3;
  const pow = f(typeof t === "object" && t.pow > 0 ? t.pow : 1);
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
  const t = rampPosition(s, v);
  return t < 0 ? -1 : t * (LUT_SIZE - 1) + 0.5 | 0;
}
function rampStrength(s, t) {
  return s.diverging ? Math.abs(t - 0.5) * 2 : t;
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
          const t = rampPosition(scale, v);
          if (t < 0) continue;
          cellIndex[c] = t * (LUT_SIZE - 1) + 0.5 | 0;
          cellStrength[c] = rampStrength(scale, t);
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
          const t = rampPosition(scale, v);
          if (t < 0) continue;
          cellIndex[c] = t * (LUT_SIZE - 1) + 0.5 | 0;
          const strength = rampStrength(scale, t);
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
        const t = diverging ? 0.5 + (negative ? -0.5 : 0.5) * n : n;
        buf[at] = lut[lutOff + (t * (LUT_SIZE - 1) + 0.5 | 0)];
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
      for (const t of [this.texData, this.texX, this.texY, this.texLut]) if (t) s.gl.deleteTexture(t);
    }
    this.texData = this.texX = this.texY = this.texLut = null;
  }
  texture(gl) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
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
    const changed = grid.version !== this.scaleVersion;
    const due = auto && changed && (grid.structure !== this.scaleStructure || nowMs - this.scaleAt >= AUTO_BOUNDS_MS);
    if (!this.scale || key !== this.scaleKey || grid !== this.scaleGrid || due) {
      this.scale = resolveScale(options, auto ? grid.sample() : []);
      this.scaleKey = key;
      this.scaleGrid = grid;
      this.scaleVersion = grid.version;
      this.scaleStructure = grid.structure;
      this.scaleAt = nowMs;
    } else if (auto && changed && this.boundsTimer === null) {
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
      const t = rampPosition(scale, v);
      if (t < 0) continue;
      const low = grid.rowLow(row);
      const high = grid.rowLow(row + group);
      const y0 = args.coords.priceToY(high, args.scale, args.bounds);
      const y1 = args.coords.priceToY(low, args.scale, args.bounds);
      const top = Math.min(y0, y1);
      const h = Math.max(1 / frame.dpr, Math.abs(y1 - y0) - (Math.abs(y1 - y0) > 3 ? 1 : 0));
      const w = Math.max(1, maxW * rampStrength(scale, t));
      ctx.fillStyle = lutCss(scale, t * 255 + 0.5 | 0, splitPrice !== null && (low + high) / 2 < splitPrice ? 1 : 0);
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
      let t = 1 - i / Math.max(1, bands - 1);
      if (scale.steps > 1) t = Math.min(Math.floor(t * scale.steps), scale.steps - 1) / (scale.steps - 1);
      ctx.fillStyle = lutCss(scale, Math.round(t * (LUT_SIZE - 1)), row);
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

export { HEATMAP_PALETTES, HeatmapGrid, buildLut, defineHeatmap, paletteStops };
