import { describe, expect, it } from "vitest";
import type { StockSnapshot } from "@/lib/market-data/types";
import { buildStockContext } from "../build-stock-context";

function snapshotWithDays(days: number): StockSnapshot {
  return {
    symbol: "INFY",
    name: "Infosys",
    quote: {
      price: 1500,
      previousClose: 1490,
      change: 10,
      changePct: 0.6711,
      dayHigh: 1510,
      dayLow: 1480,
      volume: 900000,
      fiftyTwoWeekHigh: 1700,
      fiftyTwoWeekLow: 1200,
      asOf: "2026-12-25T10:00:00.000Z",
      currency: "INR",
      source: "Yahoo Finance",
    },
    history: Array.from({ length: days }, (_, index) => ({
      time: Date.UTC(2026, 10, 1) / 1000 + index * 86400,
      open: 1,
      high: 1,
      low: 1,
      close: 1000 + index,
      volume: 1,
    })),
  };
}

describe("buildStockContext", () => {
  it("keeps the last 30 closes with IST dates", () => {
    const context = buildStockContext(snapshotWithDays(60));

    expect(context.recentCloses).toHaveLength(30);
    expect(context.recentCloses[29].close).toBe(1059);
    expect(context.recentCloses[29].date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("rounds the change percentage to two decimals", () => {
    expect(buildStockContext(snapshotWithDays(5)).changePct).toBe(0.67);
  });
});
