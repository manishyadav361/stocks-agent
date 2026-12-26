import type { Candle } from "./types";

export const HISTORY_RANGES = ["1W", "1M", "3M", "1Y"] as const;

export type HistoryRange = (typeof HISTORY_RANGES)[number];

/** Trading days per range. Daily candles only, so 1D needs intraday data (not in v1). */
const RANGE_TRADING_DAYS: Record<HistoryRange, number> = {
  "1W": 5,
  "1M": 21,
  "3M": 63,
  "1Y": 252,
};

export function isHistoryRange(value: string): value is HistoryRange {
  return (HISTORY_RANGES as readonly string[]).includes(value);
}

export function sliceCandles(candles: readonly Candle[], range: HistoryRange): Candle[] {
  return candles.slice(-RANGE_TRADING_DAYS[range]);
}
