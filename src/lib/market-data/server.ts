import { YahooMarketDataProvider } from "./yahoo-provider";
import type { MarketDataProvider } from "./types";

const DEFAULT_BASE_URL = "https://query1.finance.yahoo.com";

let provider: MarketDataProvider | undefined;

/** Server-only singleton. Base URL comes from env so tests can point it at a mock. */
export function getMarketDataProvider(): MarketDataProvider {
  if (!provider) {
    provider = new YahooMarketDataProvider({
      baseUrl: process.env.MARKET_DATA_BASE_URL ?? DEFAULT_BASE_URL,
    });
  }
  return provider;
}
