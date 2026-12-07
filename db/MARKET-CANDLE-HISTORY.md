# Persistent broker candle history

This change stores verified cTrader/Exness OHLC candles in PostgreSQL and serves the user's previously stored candles when a broker history request temporarily fails. Cached candles are labeled `CACHED HISTORY`; they are not represented as live prices.

## Apply the database migration once

Run this against the existing Edge Terminal database (the database configured by `DATABASE_URL`):

```bash
psql "$DATABASE_URL" -f db/market-candles.sql
```

The migration only creates the `market_candles` table and its lookup index. It does not alter or delete existing application or trading data.

Then build and deploy the application as usual. The application stores candles as successful broker history requests arrive; it cannot backfill history until it has successfully received broker candles at least once.

Rows are scoped by user, broker provider, symbol, and timeframe. Only broker-returned OHLC candles are stored; no synthetic candles are generated.
