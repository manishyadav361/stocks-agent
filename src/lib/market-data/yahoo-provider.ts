import { z } from "zod";
import { findEntry, toExchangeSymbol } from "./symbols";
import {
  MarketDataError,
  type Candle,
  type MarketDataProvider,
  type StockSnapshot,
} from "./types";

const CACHE_TTL_MS = 30_000;
const USER_AGENT = "stocks-agent/0.1";

const yahooChartSchema = z.object({
  chart: z.object({
    result: z
      .array(
        z.object({
          meta: z.object({
            currency: z.string().optional(),
            regularMarketPrice: z.number(),
            regularMarketTime: z.number(),
            regularMarketDayHigh: z.number().optional(),
            regularMarketDayLow: z.number().optional(),
            regularMarketVolume: z.number().optional(),
            fiftyTwoWeekHigh: z.number().optional(),
            fiftyTwoWeekLow: z.number().optional(),
          }),
          timestamp: z.array(z.number()).optional(),
          indicators: z.object({
            quote: z.array(
              z.object({
                open: z.array(z.number().nullable()),
                high: z.array(z.number().nullable()),
                low: z.array(z.number().nullable()),
                close: z.array(z.number().nullable()),
                volume: z.array(z.number().nullable()),
              }),
            ),
          }),
        }),
      )
      .nullable(),
    error: z.object({ code: z.string(), description: z.string() }).nullable(),
  }),
});

type YahooChartResult = NonNullable<z.infer<typeof yahooChartSchema>["chart"]["result"]>[number];

/** Pure: turns a Yahoo chart payload into our snapshot shape. */
export function buildSnapshot(symbol: string, name: string, result: YahooChartResult): StockSnapshot {
  const quoteArrays = result.indicators.quote[0];
  if (!quoteArrays) {
    throw new MarketDataError("upstream", `No price arrays returned for ${symbol}`);
  }

  const history: Candle[] = [];
  (result.timestamp ?? []).forEach((time, index) => {
    const open = quoteArrays.open[index];
    const high = quoteArrays.high[index];
    const low = quoteArrays.low[index];
    const close = quoteArrays.close[index];
    if (open == null || high == null || low == null || close == null) {
      return; // Yahoo returns nulls for non-trading intervals
    }
    history.push({ time, open, high, low, close, volume: quoteArrays.volume[index] ?? 0 });
  });

  if (history.length < 2) {
    throw new MarketDataError("upstream", `Not enough price history for ${symbol}`);
  }

  const last = history[history.length - 1];
  const previous = history[history.length - 2];
  const meta = result.meta;
  const price = meta.regularMarketPrice;
  const change = price - previous.close;
  const changePct = previous.close === 0 ? 0 : (change / previous.close) * 100;
  const yearWindow = history.slice(-252);

  return {
    symbol,
    name,
    quote: {
      price,
      previousClose: previous.close,
      change,
      changePct,
      dayHigh: meta.regularMarketDayHigh ?? last.high,
      dayLow: meta.regularMarketDayLow ?? last.low,
      volume: meta.regularMarketVolume ?? last.volume,
      fiftyTwoWeekHigh: meta.fiftyTwoWeekHigh ?? Math.max(...yearWindow.map((c) => c.high)),
      fiftyTwoWeekLow: meta.fiftyTwoWeekLow ?? Math.min(...yearWindow.map((c) => c.low)),
      asOf: new Date(meta.regularMarketTime * 1000).toISOString(),
      currency: meta.currency ?? "INR",
      source: "Yahoo Finance",
    },
    history,
  };
}

interface YahooProviderOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
  cacheTtlMs?: number;
}

/**
 * Unofficial Yahoo Finance chart endpoint. Only symbols in the universe are
 * requested, so this cannot be used as an open proxy.
 */
export class YahooMarketDataProvider implements MarketDataProvider {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => number;
  private readonly cacheTtlMs: number;
  private readonly cache = new Map<string, { expiresAt: number; value: Promise<StockSnapshot> }>();

  constructor(options: YahooProviderOptions) {
    this.baseUrl = options.baseUrl;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.now = options.now ?? Date.now;
    this.cacheTtlMs = options.cacheTtlMs ?? CACHE_TTL_MS;
  }

  getSnapshot(symbol: string): Promise<StockSnapshot> {
    const entry = findEntry(symbol);
    if (!entry) {
      return Promise.reject(new MarketDataError("unknown_symbol", `Unsupported symbol: ${symbol}`));
    }

    const now = this.now();
    const cached = this.cache.get(symbol);
    if (cached && cached.expiresAt > now) {
      return cached.value;
    }

    const value = this.fetchSnapshot(symbol, entry.name).catch((error: unknown) => {
      this.cache.delete(symbol); // do not cache failures
      throw error;
    });
    this.cache.set(symbol, { expiresAt: now + this.cacheTtlMs, value });
    return value;
  }

  private async fetchSnapshot(symbol: string, name: string): Promise<StockSnapshot> {
    const url = new URL(`/v8/finance/chart/${encodeURIComponent(toExchangeSymbol(symbol))}`, this.baseUrl);
    url.searchParams.set("range", "1y");
    url.searchParams.set("interval", "1d");

    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        cache: "no-store",
      });
    } catch {
      throw new MarketDataError("upstream", "Market data request failed");
    }

    if (!response.ok) {
      throw new MarketDataError("upstream", `Market data returned HTTP ${response.status}`);
    }

    const parsed = yahooChartSchema.safeParse(await response.json());
    if (!parsed.success) {
      throw new MarketDataError("upstream", "Unexpected market data response shape");
    }

    const result = parsed.data.chart.result?.[0];
    if (!result) {
      throw new MarketDataError("upstream", `No market data for ${symbol}`);
    }

    return buildSnapshot(symbol, name, result);
  }
}
