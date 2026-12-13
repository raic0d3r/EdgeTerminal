/** How well an entry answers `query`: 0 when it does not, higher for a closer match. `text`
 *  is everything the entry is found by, `name` what the loose match reads (default: the
 *  text). An empty query matches everything alike. */
declare function matchScore(text: string, query: string, name?: string): number;

export { matchScore };
