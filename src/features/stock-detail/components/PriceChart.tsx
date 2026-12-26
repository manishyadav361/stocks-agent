"use client";

import { useMemo, useState } from "react";
import { formatInr, formatIstDate } from "@/lib/format";
import { sliceCandles, type HistoryRange } from "@/lib/market-data/range";
import type { Candle } from "@/lib/market-data/types";
import { RangeSelector } from "./RangeSelector";
import { buildLinePath, describeRange } from "../utils/chart-geometry";

interface PriceChartProps {
  name: string;
  candles: Candle[];
}

const CHART_WIDTH = 640;
const CHART_HEIGHT = 240;

export function PriceChart({ name, candles }: PriceChartProps) {
  const [range, setRange] = useState<HistoryRange>("1M");
  const visible = useMemo(() => sliceCandles(candles, range), [candles, range]);
  const path = useMemo(() => buildLinePath(visible, CHART_WIDTH, CHART_HEIGHT), [visible]);

  const first = visible[0];
  const last = visible[visible.length - 1];
  const description = first && last
    ? `${name} closing price, ${range}: from ${formatInr(first.close)} on ${formatIstDate(first.time)} to ${formatInr(last.close)} on ${formatIstDate(last.time)}`
    : `${name} has no price history for this range`;

  return (
    <section aria-labelledby="chart-heading" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="chart-heading" className="text-xl font-semibold">
          Price chart
        </h2>
        <RangeSelector value={range} onChange={setRange} />
      </div>
      {path ? (
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          role="img"
          aria-label={description}
          className="w-full"
          preserveAspectRatio="none"
        >
          <path d={path} fill="none" strokeWidth={2} className="stroke-zinc-900 dark:stroke-zinc-100" />
        </svg>
      ) : (
        <p className="text-zinc-600 dark:text-zinc-400">No price history for this range.</p>
      )}
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{describeRange(visible)}</p>
    </section>
  );
}
