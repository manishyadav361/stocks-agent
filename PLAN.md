# Stocks Agent: Implementation Plan (v1)

**Status:** Implemented. Deviations from this plan are listed in README.md under "Known gaps" and in the ADRs. Not committed or pushed.
**Autonomy:** L1 (Assisted). Each checkpoint below needs explicit approval before the next step.

---

## 1. Goal

A Next.js web app with two pages and a context-aware chat:

1. **Listing page:** searchable table of stocks with price, change %, volume and a sparkline.
2. **Stock page:** price header with data timestamp, price chart with range buttons, key stats, and an **agent chat** that answers the user's questions using the data shown for that stock.

The agent is read-only. It explains and compares data. It never gives buy/sell advice and never places trades.

## 2. Scope

### In scope (v1)
- Listing page with search and sort
- Stock page with chart (1D, 1W, 1M, 1Y) and stats
- Agent chat on the stock page with three capabilities:
  - Answer questions about the current stock from its snapshot
  - Explain a price move using the snapshot and recent headlines (if available)
  - Compare the current stock with one other stock via a tool call
- Visible data timestamp and source on every price
- "Information, not financial advice" notice in the chat

### Out of scope (v1)
- Natural-language screener (planned for v2)
- Chart-pattern reading
- Watchlists, alerts, user accounts
- Trading, order placement, portfolio tracking
- Real-time streaming prices (polling is enough for v1)
- Mobile app

## 3. Decisions to confirm

| # | Decision | Recommendation | Why |
|---|----------|----------------|-----|
| D1 | Data source for live prices | Yahoo Finance wrapper (`.NS` / `.BO`) behind a provider interface | Free, no key. Unofficial, so it must be swappable. |
| D2 | Data source for history | NSE/BSE bhavcopy files, ingested daily | Official and free. Used for charts beyond the live window. |
| D3 | Data rights for public launch | Check Yahoo terms and exchange terms before launch | Wrapper may not permit public commercial use. |
| D4 | Hosting | Vercel or similar, decided at deployment | Not needed for build. |
| D5 | Model | Claude Haiku 5.5 for routine Q&A, Sonnet 5.5 for comparisons and explanations | Cost control. Confirm current IDs in the Claude docs before coding. |
| D6 | Repo layout | Single Next.js app. No monorepo until a second consumer exists | Matches the `architecture.md` rule on shared code (3+ features). |
| D7 | Package manager | pnpm | Fast and simple. Kodo uses per-app npm, so this is a new convention. |

**Needs your decision before Phase 0:** D1 and D2 (data sources), and whether the first public launch is planned. If it is, D3 must be resolved first.

## 4. Architecture

```
stocks-agent/                       (single Next.js app, App Router, TypeScript strict)
  app/
    page.tsx                        → Listing page
    stocks/[symbol]/page.tsx        → Stock page
    api/
      stocks/route.ts               → GET list (cached)
      stocks/[symbol]/route.ts      → GET quote + history
      agent/chat/route.ts           → POST chat (streamed)
  src/
    features/
      listing/                      components/, hooks/, types/, __tests__/, index.ts
      stock-detail/                 components/, hooks/, types/, __tests__/, index.ts
      agent/                        components/, hooks/, api/, types/, __tests__/, index.ts
    lib/
      market-data/                  provider interface + yahoo adapter + bhavcopy adapter
      claude/                       Anthropic client wrapper, model config
      context/                      builds the per-stock context snapshot
  e2e/                              Playwright critical journeys
  .env.example                      ANTHROPIC_API_KEY, MARKET_DATA_* (no secrets committed)
```

**Key rules** (from your `architecture.md` and `testing.md`):
- Features import only from each other's `index.ts`.
- All external HTTP calls go through `lib/market-data` or `lib/claude`, never inline in components.
- API functions return typed responses. No `any`.
- Pure utilities in `lib/` only. A utility moves to `shared/` only when three features use it.
- New dependencies need an ADR if the choice is non-obvious (chart library, Anthropic SDK, market data adapter).

### Data flow for a chat question

1. User submits a question on `/stocks/[symbol]`.
2. Client calls `POST /api/agent/chat` with the symbol and question.
3. Route handler calls `lib/context` to build a snapshot:
   - Current price, previous close, change %, data timestamp, source
   - Last 30 daily closes and volume
   - Key stats (day high/low, 52-week high/low)
   - Headlines for the symbol, if a news source is configured
4. Route handler sends the question and snapshot to Claude with a system prompt that:
   - Answers only from the provided data
   - Quotes the timestamp for any price
   - Says so when the data doesn't contain the answer
   - Never gives buy/sell advice
5. For comparisons or questions outside the snapshot, Claude calls a tool (`get_stock_snapshot(symbol)`), and the route handler executes it through `lib/market-data`.
6. Response streams back with the sources used listed under the answer.

### Tools exposed to the agent (v1)

| Tool | Input | Output | Notes |
|------|-------|--------|-------|
| `get_stock_snapshot` | `symbol` | quote, timestamp, source | Read-only, cached 15–60 s |
| `get_price_history` | `symbol`, `range` | daily OHLCV | Range limited to 1Y in v1 |

All tool outputs are validated with Zod schemas before they reach Claude.

## 5. Phases and checkpoints

Each phase ends with a checkpoint. I stop and wait for your approval before starting the next phase.

### Phase 0: Setup (after approval of this plan)
- Create the repo and `git init`
- Scaffold Next.js (App Router, TypeScript strict, ESLint)
- Add Vitest, React Testing Library, MSW, Playwright
- Add `.env.example`, `.gitignore` (excludes `.env*`)
- **Checkpoint 0:** Confirm dependency list before installing. Installing dependencies needs your approval under your CLAUDE.md.
- **Exit criteria:** `pnpm dev` runs a blank page, `pnpm test` and `pnpm lint` pass with zero tests.

### Phase 1: Market data layer
- Define the `MarketDataProvider` interface with typed responses
- Implement the Yahoo adapter behind the interface (`.NS` / `.BO` suffixes)
- Implement a bhavcopy parser for historical data (can be stubbed in Phase 1 if D2 is deferred)
- Caching for quote calls
- **Tests:** unit tests for parsing and symbol normalisation. Adapter tests use MSW to mock the upstream API.
- **Checkpoint 1:** Review adapter choice and the ADR for it.

### Phase 2: Listing page
- `GET /api/stocks` returns the list with price, change % and volume
- Listing feature: searchable, sortable table with sparkline
- **Tests:** component tests for loading, empty, error and search states. One Playwright journey: search and open a stock.
- **Checkpoint 2:** Review the UI against the plan.

### Phase 3: Stock page (no agent yet)
- Price header with timestamp and source
- Chart with range buttons (1D, 1W, 1M, 1Y)
- Key stats panel
- **Tests:** component tests for each state; hook test for range switching; Playwright journey: open a stock and switch range.
- **Checkpoint 3:** Review the stock page and the chart library choice (ADR).

### Phase 4: Agent backend
- `lib/claude` wrapper with model config
- `lib/context` snapshot builder
- `POST /api/agent/chat` with streaming and tool execution
- System prompt with guardrails
- **Tests:** unit tests for the snapshot builder and tool schema validation. Route tests with a mocked Claude client. Test cases for: answer from context, admit missing data, refuse buy/sell requests, compare via tool.
- **Checkpoint 4:** Review the system prompt and guardrail tests. Confirm the API key is never sent to the browser.

### Phase 5: Agent chat UI
- Chat component on the stock page with suggested questions
- Sources shown under each answer
- "Information, not financial advice" notice
- Loading, streaming and error states
- **Tests:** component tests for submit, streaming, error and empty states. Playwright journey: ask a question and see a sourced answer (with a mocked model in CI).
- **Checkpoint 5:** Manual review of answers on real data.

### Phase 6: Hardening and handover
- Rate limiting on the chat route
- Cost logging per request (tokens and model)
- Accessibility pass (keyboard, labels, contrast)
- README with setup and data-source terms
- **Checkpoint 6:** Final review before any deployment. Deployment and git push need your explicit approval.

## 6. Test strategy

| Layer | Tool | Focus |
|-------|------|-------|
| Utilities and parsers | Vitest | Symbol normalisation, bhavcopy parsing, snapshot builder |
| Hooks | Vitest + `renderHook` | Range switching, chat state |
| Components | Vitest + RTL | Listing states, stock page states, chat UI |
| API calls | MSW | Mock Yahoo and Claude responses; no fetch mocks |
| Critical journeys | Playwright | Search → stock page → chart; ask a question → sourced answer |

**Guardrail tests (must pass before Phase 5):**
- Agent refuses "should I buy X?" with the advice disclaimer
- Agent states it lacks data when the snapshot doesn't contain the answer
- Agent quotes the timestamp for every price it mentions
- API key never appears in client bundles (checked in build)

## 7. Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Yahoo wrapper breaks or is blocked | Live prices stop | Provider interface; bhavcopy fallback with delayed data; clear "data unavailable" state |
| Data terms prohibit public use | Launch blocked | Resolve D3 before launch; switch to licensed vendor if needed |
| Model invents numbers | Wrong financial information | Answers restricted to tool and snapshot data; timestamps quoted; guardrail tests |
| Advice-like answers | Regulatory and user-harm risk | System prompt rules, refusal tests, fixed disclaimer |
| Cost from chat traffic | Budget overrun | Rate limit, snapshot caching, model tiering, cost logging |
| Scope creep into screener or trading | Delay | Out-of-scope list enforced at each checkpoint |

## 8. Open questions

1. Which data sources should we use for D1 and D2?
2. Is public launch planned? If yes, D3 must be resolved first.
3. Do you want the chat on the stock page only, or also a global chat on the listing page? (Plan assumes stock page only.)
4. Should v1 include headlines for the explain-a-move feature? That needs a news source, which adds a data-terms question.
5. Any preference for chart library (e.g., Lightweight Charts, Recharts)? Plan assumes one is chosen in Phase 3 with an ADR.

## 9. Approval needed before Phase 0

- [ ] Plan approved
- [ ] D1 and D2 decided
- [ ] Scope (section 2) confirmed
- [ ] Permission to create the repo and install the Phase 0 dependencies
