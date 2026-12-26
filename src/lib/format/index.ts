const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactFormatter = new Intl.NumberFormat("en-IN", {
  notation: "compact",
  maximumFractionDigits: 2,
});

const asOfFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZoneName: "short",
});

export function formatInr(value: number): string {
  return inrFormatter.format(value);
}

export function formatSignedPct(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function formatVolume(value: number): string {
  return compactFormatter.format(value);
}

/** Formats an ISO timestamp in Indian Standard Time, the exchange's timezone. */
export function formatAsOf(iso: string): string {
  return asOfFormatter.format(new Date(iso));
}

/** YYYY-MM-DD in Indian Standard Time, for dates in the exchange's timezone. */
export function formatIstDate(unixSeconds: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
    new Date(unixSeconds * 1000),
  );
}
