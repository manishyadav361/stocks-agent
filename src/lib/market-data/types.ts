export interface Candle {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Quote {
  price: number;
  previousClose: number;
  change: number;
  changePct: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  asOf: string; // ISO 8601
  currency: string;
  source: string;
}

export interface StockSnapshot {
  symbol: string;
  name: string;
  quote: Quote;
  history: Candle[]; // daily candles, oldest first
}

export type MarketDataErrorKind = "unknown_symbol" | "upstream";

export class MarketDataError extends Error {
  readonly kind: MarketDataErrorKind;

  constructor(kind: MarketDataErrorKind, message: string) {
    super(message);
    this.name = "MarketDataError";
    this.kind = kind;
  }
}

export interface MarketDataProvider {
  getSnapshot(symbol: string): Promise<StockSnapshot>;
}
