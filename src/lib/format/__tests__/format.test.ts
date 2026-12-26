import { describe, expect, it } from "vitest";
import { formatInr, formatIstDate, formatSignedPct } from "../index";

describe("formatInr", () => {
  it("formats rupees with the Indian grouping and two decimals", () => {
    expect(formatInr(1234567.5)).toBe("₹12,34,567.50");
  });
});

describe("formatSignedPct", () => {
  it("prefixes positive changes with a plus sign", () => {
    expect(formatSignedPct(1.5)).toBe("+1.50%");
    expect(formatSignedPct(-0.25)).toBe("-0.25%");
  });
});

describe("formatIstDate", () => {
  it("uses the exchange timezone, so late UTC evening rolls into the next IST day", () => {
    // 2026-12-25 20:00 UTC is 2026-12-26 01:30 IST
    expect(formatIstDate(Date.UTC(2026, 11, 25, 20, 0) / 1000)).toBe("2026-12-26");
  });
});
