export interface UniverseEntry {
  symbol: string;
  name: string;
}

/** The stocks this app covers. Only these symbols can be requested. */
export const UNIVERSE: readonly UniverseEntry[] = [
  { symbol: "RELIANCE", name: "Reliance Industries" },
  { symbol: "TCS", name: "Tata Consultancy Services" },
  { symbol: "INFY", name: "Infosys" },
  { symbol: "HDFCBANK", name: "HDFC Bank" },
  { symbol: "ICICIBANK", name: "ICICI Bank" },
  { symbol: "SBIN", name: "State Bank of India" },
  { symbol: "ITC", name: "ITC" },
  { symbol: "BHARTIARTL", name: "Bharti Airtel" },
  { symbol: "LT", name: "Larsen & Toubro" },
  { symbol: "HINDUNILVR", name: "Hindustan Unilever" },
  { symbol: "KOTAKBANK", name: "Kotak Mahindra Bank" },
  { symbol: "AXISBANK", name: "Axis Bank" },
  { symbol: "MARUTI", name: "Maruti Suzuki" },
  { symbol: "SUNPHARMA", name: "Sun Pharmaceutical" },
  { symbol: "ULTRACEMCO", name: "UltraTech Cement" },
  { symbol: "WIPRO", name: "Wipro" },
  { symbol: "HCLTECH", name: "HCL Technologies" },
  { symbol: "BAJFINANCE", name: "Bajaj Finance" },
  { symbol: "ASIANPAINT", name: "Asian Paints" },
  { symbol: "NTPC", name: "NTPC" },
];

/** Normalises user input and returns a known symbol, or null if it is not covered. */
export function normalizeSymbol(input: string): string | null {
  const candidate = input.trim().toUpperCase();
  return UNIVERSE.some((entry) => entry.symbol === candidate) ? candidate : null;
}

export function findEntry(symbol: string): UniverseEntry | undefined {
  return UNIVERSE.find((entry) => entry.symbol === symbol);
}

/** NSE symbols carry the `.NS` suffix on Yahoo Finance. */
export function toExchangeSymbol(symbol: string): string {
  return `${symbol}.NS`;
}
