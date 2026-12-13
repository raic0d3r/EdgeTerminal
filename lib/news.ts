// Breaking market news from public RSS feeds. No API key is needed: the server
// reads the feeds and the result is cached for a few minutes.

export type NewsItem = {
  title: string;
  link: string;
  source: string;
  publishedAt: number | null;
};

const FEEDS: { source: string; url: string }[] = [
  { source: "BBC Business", url: "https://feeds.bbci.co.uk/news/business/rss.xml" },
  { source: "Investing.com", url: "https://www.investing.com/rss/news_1.rss" },
  { source: "Cointelegraph", url: "https://cointelegraph.com/rss" },
  {
    source: "Yahoo Finance",
    url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=EURUSD%3DX&region=US&lang=en-US",
  },
];

const CACHE_MS = 5 * 60 * 1000;
const globalCache = globalThis as unknown as {
  __etNews?: { items: NewsItem[]; expires: number };
};

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "'",
  lsquo: "'",
  ldquo: '"',
  rdquo: '"',
  ndash: "-",
  mdash: "-",
  hellip: "...",
};

function decode(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, code: string) => {
      if (code.startsWith("#x") || code.startsWith("#X")) {
        return String.fromCodePoint(parseInt(code.slice(2), 16));
      }
      if (code.startsWith("#")) return String.fromCodePoint(parseInt(code.slice(1), 10));
      return ENTITIES[code.toLowerCase()] ?? match;
    })
    .replace(/\s+/g, " ")
    .trim();
}

function tag(block: string, name: string): string | null {
  const match = new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i").exec(block);
  return match ? decode(match[1]) : null;
}

function parseFeed(xml: string, source: string): NewsItem[] {
  const items: NewsItem[] = [];
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
  for (const block of blocks.slice(0, 8)) {
    const title = tag(block, "title");
    if (!title) continue;
    const link = tag(block, "link") ?? "";
    const date = tag(block, "pubDate");
    const time = date ? Date.parse(date) : NaN;
    items.push({
      title,
      link,
      source,
      publishedAt: Number.isFinite(time) ? time : null,
    });
  }
  return items;
}

async function loadFeed(feed: { source: string; url: string }): Promise<NewsItem[]> {
  const res = await fetch(feed.url, {
    headers: { "user-agent": "EdgeTerminal/1.0 (+market news reader)", accept: "application/rss+xml, application/xml, text/xml" },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!res.ok) return [];
  return parseFeed(await res.text(), feed.source);
}

/** Newest headlines from every feed, failures skipped. Cached for five minutes. */
export async function marketNews(): Promise<NewsItem[]> {
  const cached = globalCache.__etNews;
  if (cached && cached.expires > Date.now()) return cached.items;

  const results = await Promise.allSettled(FEEDS.map(loadFeed));
  const items = results
    .flatMap((result) => (result.status === "fulfilled" ? result.value : []))
    .sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0));

  // Drop duplicates (the same headline can arrive through two feeds).
  const seen = new Set<string>();
  const unique = items.filter((item) => {
    const key = item.title.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const list = unique.slice(0, 24);
  // Keep a short retry window when every feed failed.
  const ttl = list.length ? CACHE_MS : 60 * 1000;
  globalCache.__etNews = { items: list, expires: Date.now() + ttl };
  return list;
}
