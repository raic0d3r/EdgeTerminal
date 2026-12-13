"use client";

import { useEffect, useState } from "react";
import { Newspaper, Send, X } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { selectTimeframe, useChartMarket } from "@/lib/market-bridge";
import type { SymbolInfo, Timeframe } from "@/lib/types";

type NewsItem = { title: string; link: string; source: string; publishedAt: number | null };

export function pairLabel(symbol: SymbolInfo | undefined, id: string): string {
  if (symbol && symbol.id.length === 6) return `${symbol.id.slice(0, 3)}/${symbol.id.slice(3)}`;
  return symbol?.display ?? id;
}

/** `$` for metals and crypto, which traders read in dollars. */
function money(category: string | undefined): string {
  return category === "Metals" || category === "Crypto" ? "$" : "";
}

/**
 * The top strip: breaking headlines, the chart symbol, the timeframe chips, the
 * price, the Telegram link and the theme switch.
 */
export function MarketStrip({
  symbols,
  telegramUrl,
  timeframes,
}: {
  symbols: SymbolInfo[];
  telegramUrl: string | null;
  timeframes: { id: Timeframe; label: string; locked: boolean }[];
}) {
  const market = useChartMarket();
  const [news, setNews] = useState<NewsItem[]>([]);
  const [newsLoaded, setNewsLoaded] = useState(false);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function fetchNews() {
      try {
        const res = await fetch("/api/news", { cache: "no-store" });
        const payload = (await res.json()) as { items?: NewsItem[] };
        if (!cancelled) setNews(payload.items ?? []);
      } catch {
        if (!cancelled) setNews([]);
      } finally {
        if (!cancelled) setNewsLoaded(true);
      }
    }
    void fetchNews();
    const timer = setInterval(() => void fetchNews(), 5 * 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  function close() {
    // Hide the bar until the page is loaded again.
    setClosed(true);
  }

  if (closed) return null;

  const symbol = symbols.find((item) => item.id === market.symbol);
  const up = market.changePct >= 0;
  const active = timeframes.find((tf) => tf.id === market.timeframe);
  // The ticker scrolls, so it carries more than the three visible headlines.
  const headlines = news.slice(0, 10);
  const tickerSpeed = Math.max(26, headlines.length * 8);

  return (
    <div className="top-strip">
      <div className="news-row">
        <span className="news-flag">
          <Newspaper size={14} /> BREAKING
        </span>
        <div className="news-list">
          {headlines.length > 0 ? (
            <div
              className="news-track"
              style={{ animationDuration: `${tickerSpeed}s` }}
            >
              {[0, 1].map((copy) => (
                <div className="news-group" key={copy} aria-hidden={copy === 1}>
                  {headlines.map((item) => (
                    <a
                      className="news-link"
                      key={`${copy}-${item.title}`}
                      href={item.link || "#"}
                      target="_blank"
                      rel="noreferrer"
                      tabIndex={copy === 1 ? -1 : 0}
                      title={`${item.source}: ${item.title}`}
                    >
                      {item.title}
                    </a>
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <span className="news-empty">
              {newsLoaded ? "No headlines right now." : "Loading market headlines…"}
            </span>
          )}
        </div>
      </div>

      <div className="tool-row">
        <span className="tool-tagline">Real-time analysis &amp; target zones.</span>

        <div className="tool-center">
          <span className="symbol-pill" title="The symbol on the chart">
            {pairLabel(symbol, market.symbol)}
          </span>

          <div className="tf-chips">
            {timeframes.map((tf) => (
              <button
                type="button"
                key={tf.id}
                className={`tf-chip${tf.id === market.timeframe ? " active" : ""}`}
                disabled={tf.locked}
                title={tf.locked ? `${tf.label} needs the Pro plan` : `Show ${tf.label} on the chart`}
                onClick={() => selectTimeframe(tf.id)}
              >
                {tf.label}
              </button>
            ))}
          </div>

          <div className="price-pill">
            <span className="price num">
              {money(symbol?.category)}
              {market.price !== null ? market.price.toFixed(market.digits) : "—"}
            </span>
            <span className={`price-change ${up ? "up" : "down"}`}>
              {up ? "+" : ""}
              {market.changePct.toFixed(2)}%{active ? ` (${active.label})` : ""}
            </span>
          </div>
        </div>

        <div className="tool-actions">
          {telegramUrl && (
            <a className="btn sm telegram" href={telegramUrl} target="_blank" rel="noreferrer">
              <Send size={14} /> Join Telegram
            </a>
          )}
          <ThemeToggle />
          <button type="button" className="strip-close" onClick={close} title="Close this bar" aria-label="Close this bar">
            <X size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
