import { describe, expect, it } from "vitest";
import { normalizeSymbol, toExchangeSymbol } from "../symbols";

describe("normalizeSymbol", () => {
  it("returns the upper-case symbol for a covered stock typed in lower case", () => {
    expect(normalizeSymbol("  reliance ")).toBe("RELIANCE");
  });

  it("returns null for a symbol outside the covered universe", () => {
    expect(normalizeSymbol("NOTREAL")).toBeNull();
  });
});

describe("toExchangeSymbol", () => {
  it("adds the NSE suffix used by Yahoo Finance", () => {
    expect(toExchangeSymbol("TCS")).toBe("TCS.NS");
  });
});
