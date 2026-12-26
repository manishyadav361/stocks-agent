import { describe, expect, it, vi } from "vitest";
import type { MarketDataProvider } from "@/lib/market-data/types";
import { executeAgentTool } from "../tools";

const provider: MarketDataProvider = {
  getSnapshot: vi.fn(async () => {
    throw new Error("should not be called for invalid input");
  }),
};

describe("executeAgentTool", () => {
  it("rejects an unknown symbol without fetching data", async () => {
    const result = await executeAgentTool("get_stock_snapshot", { symbol: "NOTREAL" }, provider);

    expect(result.isError).toBe(true);
    expect(result.content).toContain("Unknown symbol");
    expect(provider.getSnapshot).not.toHaveBeenCalled();
  });

  it("rejects a history request with an unsupported range", async () => {
    const result = await executeAgentTool("get_price_history", { symbol: "TCS", range: "1D" }, provider);

    expect(result.isError).toBe(true);
    expect(provider.getSnapshot).not.toHaveBeenCalled();
  });

  it("returns an error for a tool name it does not know", async () => {
    const result = await executeAgentTool("place_order", { symbol: "TCS" }, provider);

    expect(result.isError).toBe(true);
    expect(result.content).toBe("Unknown tool: place_order");
  });
});
