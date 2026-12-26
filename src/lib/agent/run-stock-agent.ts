import type Anthropic from "@anthropic-ai/sdk";
import { buildStockContext } from "@/lib/context/build-stock-context";
import type { MarketDataProvider } from "@/lib/market-data/types";
import { isAdviceRequest, REFUSAL_MESSAGE } from "./guardrails";
import { buildSystemPrompt } from "./system-prompt";
import { AGENT_TOOLS, executeAgentTool } from "./tools";
import type { AgentAnswer, AgentSource } from "./types";

const MAX_STEPS = 4;
const MAX_OUTPUT_TOKENS = 1024;

export class AgentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AgentError";
  }
}

export interface RunStockAgentInput {
  symbol: string;
  question: string;
  provider: MarketDataProvider;
  claude: Pick<Anthropic, "messages">;
  model: string;
}

function collectText(content: Anthropic.ContentBlock[]): string {
  return content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("\n")
    .trim();
}

/**
 * Answers one question about one stock. Advice requests are refused before any
 * model call. Otherwise the model answers from the stock context, calling tools
 * when it needs data outside that context.
 */
export async function runStockAgent(input: RunStockAgentInput): Promise<AgentAnswer> {
  if (isAdviceRequest(input.question)) {
    return { answer: REFUSAL_MESSAGE, sources: [], refused: true };
  }

  const snapshot = await input.provider.getSnapshot(input.symbol);
  const system = buildSystemPrompt(buildStockContext(snapshot));
  const sources: AgentSource[] = [
    { label: `${snapshot.name} quote (${snapshot.quote.source})`, asOf: snapshot.quote.asOf },
  ];

  const messages: Anthropic.MessageParam[] = [{ role: "user", content: input.question }];

  for (let step = 0; step < MAX_STEPS; step += 1) {
    const response = await input.claude.messages.create({
      model: input.model,
      max_tokens: MAX_OUTPUT_TOKENS,
      system,
      tools: AGENT_TOOLS,
      messages,
    });

    if (response.stop_reason !== "tool_use") {
      return { answer: collectText(response.content), sources, refused: false };
    }

    messages.push({ role: "assistant", content: response.content });

    const toolResults: Anthropic.ToolResultBlockParam[] = [];
    for (const block of response.content) {
      if (block.type !== "tool_use") continue;
      const execution = await executeAgentTool(block.name, block.input, input.provider);
      if (execution.source) sources.push(execution.source);
      toolResults.push({
        type: "tool_result",
        tool_use_id: block.id,
        content: execution.content,
        is_error: execution.isError,
      });
    }
    messages.push({ role: "user", content: toolResults });
  }

  throw new AgentError("The agent needed too many steps to answer");
}
