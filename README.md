# Stocks Agent

A Next.js app with a live NSE stock listing, a stock page with a price chart, and a read-only assistant that answers questions from the data on that page.

The assistant is information only. It refuses buy, sell and hold questions, and it never gives price targets or predictions.

## Setup

```bash
pnpm install
cp .env.example .env.local   # then add ANTHROPIC_API_KEY
pnpm dev
```

## Scripts

| Command | What it does |
|---------|--------------|
| `pnpm dev` | Run the app locally |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript, strict mode |
| `pnpm test` | Unit and component tests (Vitest, Testing Library, MSW) |
| `pnpm test:e2e` | End-to-end tests (Playwright). Builds the app and starts a local mock of the market-data feed and the Claude API. No keys needed. |

## Structure

```
app/                      routes (App Router). Pages and route handlers only.
src/features/listing/     listing page components
src/features/stock-detail/ header, stats, chart
src/features/agent/       chat UI and client API call
src/lib/market-data/      provider interface, Yahoo adapter, universe of symbols
src/lib/agent/            tool-use loop, guardrails, tools, system prompt
src/lib/context/          builds the per-stock context sent to the model
src/lib/claude/           Anthropic client (server only)
src/lib/format/           INR, IST and volume formatting
e2e/                      Playwright journeys and the local mock server
docs/adr/                 architecture decisions
```

## Data and limits

- **Prices:** Yahoo Finance's public chart endpoint (unofficial). See [ADR 0002](docs/adr/0002-unofficial-yahoo-market-data.md) before any public launch.
- **Covered stocks:** the 20 symbols in `src/lib/market-data/symbols.ts`. Only these can be requested.
- **Caching:** quotes are cached in memory for 30 seconds.
- **Charts:** daily candles only, so the ranges are 1W, 1M, 3M and 1Y. Intraday (1D) needs a different data source.

## Known gaps (v1)

- Chat replies arrive all at once. Streaming is not implemented.
- Every question uses one model. Cheaper-model routing is not implemented.
- The chat has no rate limit yet.
- No news source, so the assistant cannot explain a move using headlines.
