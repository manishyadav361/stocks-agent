import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Candle } from "@/lib/market-data/types";
import { PriceChart } from "../components/PriceChart";

function candles(count: number): Candle[] {
  return Array.from({ length: count }, (_, index) => ({
    time: Date.UTC(2026, 10, 1) / 1000 + index * 86400,
    open: 100,
    high: 101,
    low: 99,
    close: 100 + index,
    volume: 1,
  }));
}

describe("PriceChart", () => {
  it("starts on the 1M range", () => {
    render(<PriceChart name="Infosys" candles={candles(300)} />);

    expect(screen.getByRole("button", { name: "1M" })).toHaveAttribute("aria-pressed", "true");
  });

  it("describes the visible range and updates it when the user picks another range", async () => {
    const user = userEvent.setup();
    render(<PriceChart name="Infosys" candles={candles(300)} />);

    await user.click(screen.getByRole("button", { name: "1W" }));

    expect(screen.getByRole("button", { name: "1W" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("img", { name: /Infosys closing price, 1W/ })).toBeInTheDocument();
  });

  it("explains when there is no history to plot", () => {
    render(<PriceChart name="Infosys" candles={[]} />);

    expect(screen.getByText("No price history for this range.")).toBeVisible();
  });
});
