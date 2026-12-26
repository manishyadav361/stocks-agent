import Anthropic from "@anthropic-ai/sdk";

const DEFAULT_MODEL = "claude-sonnet-5-5";

let client: Anthropic | undefined;

/** Server-only. The API key is read from ANTHROPIC_API_KEY and never reaches the browser. */
export function getClaudeClient(): Anthropic {
  if (!client) {
    client = new Anthropic();
  }
  return client;
}

export function getAgentModel(): string {
  return process.env.ANTHROPIC_MODEL ?? DEFAULT_MODEL;
}
