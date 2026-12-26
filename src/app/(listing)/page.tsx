import { StockTable, type StockRow } from "@/features/listing";
import { getMarketDataProvider } from "@/lib/market-data/server";
import { UNIVERSE } from "@/lib/market-data/symbols";

export const dynamic = "force-dynamic";

const SPARKLINE_DAYS = 30;

export default async function HomePage() {
  const provider = getMarketDataProvider();
  const results = await Promise.allSettled(UNIVERSE.map((entry) => provider.getSnapshot(entry.symbol)));

  const rows: StockRow[] = UNIVERSE.map((entry, index) => {
    const result = results[index];
    if (result.status !== "fulfilled") {
      return { symbol: entry.symbol, name: entry.name, quote: null, sparkline: [] };
    }
    const { quote, history } = result.value;
    return {
      symbol: entry.symbol,
      name: entry.name,
      quote: { price: quote.price, changePct: quote.changePct, volume: quote.volume },
      sparkline: history.slice(-SPARKLINE_DAYS).map((candle) => candle.close),
    };
  });

  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-3xl font-semibold">NSE stocks</h1>
      <StockTable rows={rows} />
    </main>
  );
}
