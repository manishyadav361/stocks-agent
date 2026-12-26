/** Builds a Yahoo-shaped chart payload from closing prices, oldest first. Times start 2026-12-01 10:00 UTC. */
export function yahooChartPayload(closes: number[], overrides: { regularMarketPrice?: number } = {}) {
  const start = Date.UTC(2026, 11, 1, 10, 0) / 1000;
  const day = 86400;
  const timestamp = closes.map((_, index) => start + index * day);
  const meta = {
    currency: "INR",
    regularMarketPrice: overrides.regularMarketPrice ?? closes[closes.length - 1],
    regularMarketTime: timestamp[timestamp.length - 1],
  };
  return {
    chart: {
      result: [
        {
          meta,
          timestamp,
          indicators: {
            quote: [
              {
                open: closes,
                high: closes.map((value) => value + 1),
                low: closes.map((value) => value - 1),
                close: closes,
                volume: closes.map(() => 1000),
              },
            ],
          },
        },
      ],
      error: null,
    },
  };
}
