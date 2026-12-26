"use client";

import { HISTORY_RANGES, type HistoryRange } from "@/lib/market-data/range";

interface RangeSelectorProps {
  value: HistoryRange;
  onChange: (range: HistoryRange) => void;
}

export function RangeSelector({ value, onChange }: RangeSelectorProps) {
  return (
    <div role="group" aria-label="Chart range" className="flex gap-1">
      {HISTORY_RANGES.map((range) => {
        const isSelected = range === value;
        return (
          <button
            key={range}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onChange(range)}
            className={`rounded-md px-3 py-1 text-sm ${
              isSelected
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "hover:bg-zinc-100 dark:hover:bg-zinc-800"
            }`}
          >
            {range}
          </button>
        );
      })}
    </div>
  );
}
