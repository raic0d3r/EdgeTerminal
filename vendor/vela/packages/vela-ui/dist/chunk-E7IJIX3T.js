// src/lib/search.ts
var normalize = (text) => text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
function subsequence(text, term) {
  let at = 0;
  for (const ch of term) {
    at = text.indexOf(ch, at);
    if (at < 0) return false;
    at += 1;
  }
  return true;
}
function matchScore(text, query, name = text) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return 1;
  const hay = normalize(text);
  const loose = normalize(name);
  let score = 0;
  for (const term of terms) {
    const at = hay.indexOf(term);
    if (at === 0 || at > 0 && /[^a-z0-9]/.test(hay[at - 1])) score += 3;
    else if (at > 0) score += 2;
    else if (subsequence(loose, term)) score += 1;
    else return 0;
  }
  return score;
}

export { matchScore };
