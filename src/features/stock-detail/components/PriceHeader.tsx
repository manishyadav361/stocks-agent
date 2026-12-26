import { formatAsOf, formatInr, formatSignedPct } from "@/lib/format";
import type { Quote } from "@/lib/market-data/types";

interface PriceHeaderProps {
  name: string;
  symbol: string;
  quote: Quote;
}

export function PriceHeader({ name, symbol, quote }: PriceHeaderProps) {
  const isUp = quote.change >= 0;
  return (
    <header className="flex flex-col gap-2">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">NSE: {symbol}</p>
      <h1 className="text-3xl font-semibold">{name}</h1>
      <p className="flex flex-wrap items-baseline gap-3">
        <span className="text-4xl font-semibold tabular-nums">{formatInr(quote.price)}</span>
        <span
          className={`text-lg tabular-nums ${
            isUp ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"
          }`}
        >
          {quote.change >= 0 ? "+" : ""}
          {quote.change.toFixed(2)} ({formatSignedPct(quote.changePct)})
        </span>
      </p>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        As of {formatAsOf(quote.asOf)} · Source: {quote.source}
      </p>
    </header>
  );
}
