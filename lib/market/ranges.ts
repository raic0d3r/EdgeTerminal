/** One closed time span, inclusive, in epoch milliseconds. */
export type TimeRange = { from: number; to: number };

/**
 * The parts of `[from, to]` that `covered` does not hold yet.
 * `covered` may be unsorted and may overlap; the result is sorted and disjoint.
 */
export function missingRanges(covered: readonly TimeRange[], from: number, to: number): TimeRange[] {
  if (!(to >= from)) return [];
  const sorted = [...covered].sort((a, b) => a.from - b.from);
  const out: TimeRange[] = [];
  let cursor = from;

  for (const range of sorted) {
    if (range.to < cursor) continue;
    if (range.from > to) break;
    if (range.from > cursor) out.push({ from: cursor, to: Math.min(range.from - 1, to) });
    cursor = Math.max(cursor, range.to + 1);
    if (cursor > to) break;
  }

  if (cursor <= to) out.push({ from: cursor, to });
  return out.filter((r) => r.to >= r.from);
}

/** Merge overlapping or touching ranges into the fewest spans. */
export function mergeRanges(ranges: readonly TimeRange[]): TimeRange[] {
  const sorted = [...ranges].sort((a, b) => a.from - b.from);
  const out: TimeRange[] = [];
  for (const range of sorted) {
    const last = out[out.length - 1];
    if (last && range.from <= last.to + 1) last.to = Math.max(last.to, range.to);
    else out.push({ ...range });
  }
  return out;
}
