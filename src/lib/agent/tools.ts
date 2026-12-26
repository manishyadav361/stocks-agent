import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { buildStockContext } from "@/lib/context/build-stock-context";
import { UNIVERSE, normalizeSymbol } from "@/lib/market-data/symbols";
import { HISTORY_RANGES, sliceCandles } from "@/lib/market-data/range";
import type { MarketDataProvider } from "@/lib/market-data/types";
import type { AgentSource } from "./types";

export const AGENT_TOOLS: Anthropic.Tool[] = [
  {
    name: "get_stock_snapshot",
    description:
      "Get the latest quote and recent closes for one stock. Use this to compare stocks or when the current stock context does not cover the question.",
    input_schema: {
      type: "object",
      properties: {
        symbol: {
          type: "string",
          description: `NSE symbol. One of: ${UNIVERSE.map((entry) => entry.symbol).join(", ")}`,
        },
      },
      required: ["symbol"],
    },
  },
  {
    name: "get_price_history",
    description: "Get daily closing prices and volume for one stock over a range of trading days.",
    input_schema: {
      type: "object",
      properties: {
        symbol: { type: "string", description: "NSE symbol" },
        range: { type: "string", enum: [...HISTORY_RANGES] },
      },
      required: ["symbol", "range"],
    },
  },
];

const snapshotInputSchema = z.object({ symbol: z.string() });
const historyInputSchema = z.object({ symbol: z.string(), range: z.enum(HISTORY_RANGES) });

export interface ToolExecution {
  content: string;
  isError: boolean;
  source?: AgentSource;
}

function errorResult(message: string): ToolExecution {
  return { content: message, isError: true };
}

/** Runs one tool call. Input is validated before any data is fetched. */
export async function executeAgentTool(
  name: string,
  input: unknown,
  provider: MarketDataProvider,
): Promise<ToolExecution> {
  if (name === "get_stock_snapshot") {
    const parsed = snapshotInputSchema.safeParse(input);
    const symbol = parsed.success ? normalizeSymbol(parsed.data.symbol) : null;
    if (!symbol) return errorResult("Unknown symbol. Use one of the supported NSE symbols.");

    const snapshot = await provider.getSnapshot(symbol);
    return {
      content: JSON.stringify(buildStockContext(snapshot)),
      isError: false,
      source: { label: `${snapshot.name} quote (${snapshot.quote.source})`, asOf: snapshot.quote.asOf },
    };
  }

  if (name === "get_price_history") {
    const parsed = historyInputSchema.safeParse(input);
    const symbol = parsed.success ? normalizeSymbol(parsed.data.symbol) : null;
    if (!parsed.success || !symbol) {
      return errorResult("Invalid input. Use a supported symbol and one of: 1W, 1M, 3M, 1Y.");
    }

    const snapshot = await provider.getSnapshot(symbol);
    const candles = sliceCandles(snapshot.history, parsed.data.range);
    const asOf = snapshot.quote.asOf;
    return {
      content: JSON.stringify({
        symbol,
        range: parsed.data.range,
        asOf,
        closes: candles.map((candle) => ({
          time: candle.time,
          close: candle.close,
          volume: candle.volume,
        })),
      }),
      isError: false,
      source: { label: `${snapshot.name} daily prices, ${parsed.data.range}`, asOf },
    };
  }

  return errorResult(`Unknown tool: ${name}`);
}
