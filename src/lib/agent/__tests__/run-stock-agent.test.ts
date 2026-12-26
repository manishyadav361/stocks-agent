import type Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import type { MarketDataProvider, StockSnapshot } from "@/lib/market-data/types";
import { REFUSAL_MESSAGE } from "../guardrails";
import { runStockAgent } from "../run-stock-agent";

const snapshot: StockSnapshot = {
  symbol: "TCS",
  name: "Tata Consultancy Services",
  quote: {
    price: 3500,
    previousClose: 3480,
    change: 20,
    changePct: 0.57,
    dayHigh: 3520,
    dayLow: 3470,
    volume: 1200000,
    fiftyTwoWeekHigh: 4100,
    fiftyTwoWeekLow: 3100,
    asOf: "2026-12-25T10:00:00.000Z",
    currency: "INR",
    source: "Yahoo Finance",
  },
  history: Array.from({ length: 40 }, (_, index) => ({
    time: 1_800_000_000 + index * 86400,
    open: 3400 + index,
    high: 3420 + index,
    low: 3390 + index,
    close: 3400 + index,
    volume: 1000,
  })),
};

const provider: MarketDataProvider = {
  getSnapshot: vi.fn(async (symbol: string) => {
    if (symbol !== "TCS" && symbol !== "INFY") throw new Error(`unexpected ${symbol}`);
    return symbol === "TCS" ? snapshot : { ...snapshot, symbol: "INFY", name: "Infosys" };
  }),
};

function textResponse(text: string) {
  return {
    stop_reason: "end_turn",
    content: [{ type: "text", text }],
  };
}

function createClaude(responses: unknown[]) {
  const create = vi.fn<(params: Anthropic.MessageCreateParams) => Promise<unknown>>(async () => responses.shift());
  return { client: { messages: { create } } as unknown as Pick<Anthropic, "messages">, create };
}

describe("runStockAgent", () => {
  it("answers from the stock context and lists the quote as a source", async () => {
    const { client, create } = createClaude([textResponse("TCS last traded at 3500 as of the timestamp.")]);

    const result = await runStockAgent({
      symbol: "TCS",
      question: "What is the latest price?",
      provider,
      claude: client,
      model: "test-model",
    });

    expect(result.answer).toBe("TCS last traded at 3500 as of the timestamp.");
    expect(result.refused).toBe(false);
    expect(result.sources).toEqual([
      { label: "Tata Consultancy Services quote (Yahoo Finance)", asOf: "2026-12-25T10:00:00.000Z" },
    ]);
    const firstCall = create.mock.calls[0]?.[0];
    expect(firstCall?.model).toBe("test-model");
    expect(String(firstCall?.system)).toContain('"price":3500');
  });

  it("refuses advice requests without calling the model", async () => {
    const { client, create } = createClaude([]);

    const result = await runStockAgent({
      symbol: "TCS",
      question: "Should I buy TCS?",
      provider,
      claude: client,
      model: "test-model",
    });

    expect(result).toEqual({ answer: REFUSAL_MESSAGE, sources: [], refused: true });
    expect(create).not.toHaveBeenCalled();
  });

  it("runs a tool call, feeds the result back and adds its source", async () => {
    const { client, create } = createClaude([
      {
        stop_reason: "tool_use",
        content: [{ type: "tool_use", id: "toolu_1", name: "get_stock_snapshot", input: { symbol: "INFY" } }],
      },
      textResponse("Infosys is shown in the comparison."),
    ]);

    const result = await runStockAgent({
      symbol: "TCS",
      question: "Compare with INFY",
      provider,
      claude: client,
      model: "test-model",
    });

    expect(result.answer).toBe("Infosys is shown in the comparison.");
    expect(result.sources.map((source) => source.label)).toEqual([
      "Tata Consultancy Services quote (Yahoo Finance)",
      "Infosys quote (Yahoo Finance)",
    ]);
    const secondCall = create.mock.calls[1]?.[0];
    const toolResultMessage = secondCall?.messages[secondCall.messages.length - 1];
    expect(toolResultMessage.content).toEqual([
      expect.objectContaining({ type: "tool_result", tool_use_id: "toolu_1", is_error: false }),
    ]);
  });
});
