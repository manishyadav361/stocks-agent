import { formatIstDate } from "@/lib/format";
import type { StockSnapshot } from "@/lib/market-data/types";

export interface StockContext {
  symbol: string;
  name: string;
  price: number;
  previousClose: number;
  change: number;
  changePct: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  asOf: string;
  source: string;
  currency: string;
  recentCloses: { date: string; close: number }[];
}

const RECENT_DAYS = 30;

/** Pure: the subset of a snapshot that is safe and useful to send to the model. */
export function buildStockContext(snapshot: StockSnapshot): StockContext {
  const { quote, history } = snapshot;
  return {
    symbol: snapshot.symbol,
    name: snapshot.name,
    price: quote.price,
    previousClose: quote.previousClose,
    change: quote.change,
    changePct: Number(quote.changePct.toFixed(2)),
    dayHigh: quote.dayHigh,
    dayLow: quote.dayLow,
    volume: quote.volume,
    fiftyTwoWeekHigh: quote.fiftyTwoWeekHigh,
    fiftyTwoWeekLow: quote.fiftyTwoWeekLow,
    asOf: quote.asOf,
    source: quote.source,
    currency: quote.currency,
    recentCloses: history.slice(-RECENT_DAYS).map((candle) => ({
      date: formatIstDate(candle.time),
      close: candle.close,
    })),
  };
}
