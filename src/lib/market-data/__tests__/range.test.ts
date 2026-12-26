import { describe, expect, it } from "vitest";
import { isHistoryRange, sliceCandles } from "../range";
import type { Candle } from "../types";

function candles(count: number): Candle[] {
  return Array.from({ length: count }, (_, index) => ({
    time: index,
    open: index,
    high: index,
    low: index,
    close: index,
    volume: 1,
  }));
}

describe("sliceCandles", () => {
  it("keeps the last five trading days for 1W", () => {
    const result = sliceCandles(candles(300), "1W");
    expect(result).toHaveLength(5);
    expect(result[4].close).toBe(299);
  });

  it("returns everything when history is shorter than the range", () => {
    expect(sliceCandles(candles(3), "1Y")).toHaveLength(3);
  });
});

describe("isHistoryRange", () => {
  it("accepts supported ranges and rejects others", () => {
    expect(isHistoryRange("1M")).toBe(true);
    expect(isHistoryRange("1D")).toBe(false);
  });
});
