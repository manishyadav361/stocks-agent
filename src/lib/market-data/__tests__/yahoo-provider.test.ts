import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/test/msw-server";
import { yahooChartPayload } from "@/test/fixtures/yahoo-chart";
import { MarketDataError } from "../types";
import { YahooMarketDataProvider } from "../yahoo-provider";

const BASE_URL = "https://market.test";
const chartPath = "https://market.test/v8/finance/chart/TCS.NS";

function createProvider(now = () => 1_000_000): YahooMarketDataProvider {
  return new YahooMarketDataProvider({ baseUrl: BASE_URL, now, cacheTtlMs: 30_000 });
}

describe("YahooMarketDataProvider", () => {
  it("compares the live price with the close before the latest trading day", async () => {
    server.use(http.get(chartPath, () => HttpResponse.json(yahooChartPayload([100, 110], { regularMarketPrice: 112 }))));

    const snapshot = await createProvider().getSnapshot("TCS");

    expect(snapshot.name).toBe("Tata Consultancy Services");
    expect(snapshot.quote.price).toBe(112);
    expect(snapshot.quote.previousClose).toBe(100);
    expect(snapshot.quote.change).toBe(12);
    expect(snapshot.quote.changePct).toBeCloseTo(12, 5);
    expect(snapshot.quote.source).toBe("Yahoo Finance");
    expect(snapshot.quote.asOf).toBe("2026-12-02T10:00:00.000Z");
  });

  it("serves a repeat request from the cache without calling upstream again", async () => {
    let calls = 0;
    server.use(
      http.get(chartPath, () => {
        calls += 1;
        return HttpResponse.json(yahooChartPayload([100, 110]));
      }),
    );
    const provider = createProvider();

    await provider.getSnapshot("TCS");
    await provider.getSnapshot("TCS");

    expect(calls).toBe(1);
  });

  it("throws an upstream error when the market data service responds with an error status", async () => {
    server.use(http.get(chartPath, () => new HttpResponse(null, { status: 503 })));

    const request = createProvider().getSnapshot("TCS");

    await expect(request).rejects.toMatchObject({ kind: "upstream" });
    await expect(request).rejects.toBeInstanceOf(MarketDataError);
  });

  it("throws an upstream error when the payload does not match the expected shape", async () => {
    server.use(http.get(chartPath, () => HttpResponse.json({ unexpected: true })));

    await expect(createProvider().getSnapshot("TCS")).rejects.toMatchObject({ kind: "upstream" });
  });

  it("rejects symbols outside the covered universe without calling upstream", async () => {
    await expect(createProvider().getSnapshot("NOTREAL")).rejects.toMatchObject({ kind: "unknown_symbol" });
  });
});
