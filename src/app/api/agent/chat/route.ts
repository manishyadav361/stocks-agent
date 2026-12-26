import { z } from "zod";
import { getAgentModel, getClaudeClient } from "@/lib/claude/client";
import { runStockAgent } from "@/lib/agent/run-stock-agent";
import { normalizeSymbol } from "@/lib/market-data/symbols";
import { getMarketDataProvider } from "@/lib/market-data/server";
import { MarketDataError } from "@/lib/market-data/types";

export const dynamic = "force-dynamic";

const requestSchema = z.object({
  symbol: z.string().min(1).max(20),
  question: z.string().trim().min(1).max(500),
});

function errorResponse(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "Request body must be JSON");
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(400, "Provide a stock symbol and a question of up to 500 characters");
  }

  const symbol = normalizeSymbol(parsed.data.symbol);
  if (!symbol) {
    return errorResponse(404, "This stock is not covered");
  }

  try {
    const result = await runStockAgent({
      symbol,
      question: parsed.data.question,
      provider: getMarketDataProvider(),
      claude: getClaudeClient(),
      model: getAgentModel(),
    });
    return Response.json(result);
  } catch (error) {
    if (error instanceof MarketDataError) {
      return errorResponse(502, "Market data is unavailable right now. Try again shortly.");
    }
    console.error("Agent request failed", error);
    return errorResponse(500, "The assistant could not answer. Try again shortly.");
  }
}
