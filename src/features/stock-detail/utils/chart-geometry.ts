import { formatInr, formatIstDate } from "@/lib/format";
import type { Candle } from "@/lib/market-data/types";

const PADDING = 8;

/** Pure: builds an SVG path through the closing prices, scaled to the viewBox. */
export function buildLinePath(candles: readonly Candle[], width: number, height: number): string | null {
  if (candles.length < 2) return null;

  const closes = candles.map((candle) => candle.close);
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const span = max - min || 1;
  const innerWidth = width - PADDING * 2;
  const innerHeight = height - PADDING * 2;
  const step = innerWidth / (candles.length - 1);

  return candles
    .map((candle, index) => {
      const x = PADDING + index * step;
      const y = PADDING + innerHeight - ((candle.close - min) / span) * innerHeight;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

/** Pure: a short text summary of the visible range, shown under the chart. */
export function describeRange(candles: readonly Candle[]): string {
  const first = candles[0];
  const last = candles[candles.length - 1];
  if (!first || !last) return "";

  const closes = candles.map((candle) => candle.close);
  const high = Math.max(...closes);
  const low = Math.min(...closes);
  return `Range high ${formatInr(high)}, low ${formatInr(low)}, from ${formatIstDate(first.time)} to ${formatIstDate(last.time)}.`;
}
