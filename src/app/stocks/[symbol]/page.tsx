import { notFound } from "next/navigation";
import { AgentChat } from "@/features/agent";
import { PriceChart, PriceHeader, StockStats } from "@/features/stock-detail";
import { findEntry, normalizeSymbol } from "@/lib/market-data/symbols";
import { getMarketDataProvider } from "@/lib/market-data/server";
import { MarketDataError } from "@/lib/market-data/types";

export const dynamic = "force-dynamic";

interface StockPageProps {
  params: Promise<{ symbol: string }>;
}

export default async function StockPage({ params }: StockPageProps) {
  const { symbol: rawSymbol } = await params;
  const symbol = normalizeSymbol(rawSymbol);
  if (!symbol) notFound();

  const entry = findEntry(symbol);
  if (!entry) notFound();

  let snapshot;
  try {
    snapshot = await getMarketDataProvider().getSnapshot(symbol);
  } catch (error) {
    if (error instanceof MarketDataError) {
      return (
        <main className="flex flex-col gap-4">
          <h1 className="text-3xl font-semibold">{entry.name}</h1>
          <p role="alert" className="text-red-700 dark:text-red-400">
            Price data is unavailable right now. Try again shortly.
          </p>
        </main>
      );
    }
    throw error;
  }

  return (
    <main className="flex flex-col gap-8">
      <PriceHeader name={entry.name} symbol={symbol} quote={snapshot.quote} />
      <PriceChart name={entry.name} candles={snapshot.history} />
      <StockStats quote={snapshot.quote} />
      <AgentChat symbol={symbol} name={entry.name} />
    </main>
  );
}
