# ADR 0002: Use Yahoo Finance's chart endpoint for market data

**Status:** Accepted for development. Must be revisited before any public launch.

## Context
BSE/NSE do not offer a free public API for live prices. Yahoo Finance's chart endpoint returns NSE prices for `SYMBOL.NS` without a key, but it is unofficial and its terms restrict some uses.

## Decision
Access Yahoo only through `YahooMarketDataProvider`, behind the `MarketDataProvider` interface. Only symbols in `UNIVERSE` are requested. Base URL comes from `MARKET_DATA_BASE_URL`, so tests and e2e runs use a local mock.

## Consequences
- Easy to replace with a licensed feed: implement `MarketDataProvider` and change `lib/market-data/server.ts`.
- Yahoo may change or block the endpoint. The listing shows "Data unavailable" per row, and the stock page shows a clear error. Neither crashes.
- **Before public launch:** confirm Yahoo's terms allow this use, or switch to a licensed source.
