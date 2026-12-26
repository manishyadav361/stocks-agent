import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { StockTable, type StockRow } from "../components/StockTable";

const rows: StockRow[] = [
  {
    symbol: "TCS",
    name: "Tata Consultancy Services",
    quote: { price: 3500, changePct: 0.57, volume: 1200000 },
    sparkline: [3400, 3450, 3500],
  },
  { symbol: "WIPRO", name: "Wipro", quote: null, sparkline: [] },
];

describe("StockTable", () => {
  it("renders each stock with its price and a link to its page", () => {
    render(<StockTable rows={rows} />);

    const link = screen.getByRole("link", { name: "Tata Consultancy Services" });
    expect(link).toHaveAttribute("href", "/stocks/TCS");
    expect(within(screen.getByRole("row", { name: /Tata Consultancy Services/ })).getByText("₹3,500.00")).toBeVisible();
  });

  it("shows a data-unavailable message for a stock without a quote", () => {
    render(<StockTable rows={rows} />);

    expect(within(screen.getByRole("row", { name: /Wipro/ })).getByText("Data unavailable")).toBeVisible();
  });

  it("filters rows as the user types a name or symbol", async () => {
    const user = userEvent.setup();
    render(<StockTable rows={rows} />);

    await user.type(screen.getByRole("searchbox", { name: "Search stocks" }), "wip");

    expect(screen.getByRole("link", { name: "Wipro" })).toBeVisible();
    expect(screen.queryByRole("link", { name: "Tata Consultancy Services" })).not.toBeInTheDocument();
  });

  it("says when no stock matches the search", async () => {
    const user = userEvent.setup();
    render(<StockTable rows={rows} />);

    await user.type(screen.getByRole("searchbox", { name: "Search stocks" }), "zzz");

    expect(screen.getByText(/No stocks match/)).toBeVisible();
  });

  it("renders an empty state when there are no stocks", () => {
    render(<StockTable rows={[]} />);

    expect(screen.getByText("No stocks are available right now.")).toBeVisible();
  });
});
