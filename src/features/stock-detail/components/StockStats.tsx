import { formatInr, formatVolume } from "@/lib/format";
import type { Quote } from "@/lib/market-data/types";

interface StockStatsProps {
  quote: Quote;
}

export function StockStats({ quote }: StockStatsProps) {
  const stats: { label: string; value: string }[] = [
    { label: "Previous close", value: formatInr(quote.previousClose) },
    { label: "Day high", value: formatInr(quote.dayHigh) },
    { label: "Day low", value: formatInr(quote.dayLow) },
    { label: "52-week high", value: formatInr(quote.fiftyTwoWeekHigh) },
    { label: "52-week low", value: formatInr(quote.fiftyTwoWeekLow) },
    { label: "Volume", value: formatVolume(quote.volume) },
  ];

  return (
    <section aria-labelledby="stats-heading" className="flex flex-col gap-3">
      <h2 id="stats-heading" className="text-xl font-semibold">
        Key stats
      </h2>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col">
            <dt className="text-sm text-zinc-600 dark:text-zinc-400">{stat.label}</dt>
            <dd className="font-medium tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
