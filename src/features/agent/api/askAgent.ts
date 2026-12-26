import { askAgentResponseSchema, type AskAgentResponse } from "../types";

export interface AskAgentRequest {
  symbol: string;
  question: string;
}

export class AskAgentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AskAgentError";
  }
}

const GENERIC_ERROR = "The assistant could not answer. Try again shortly.";

/** Calls the agent route. All network access for the chat goes through this module. */
export async function askAgent(request: AskAgentRequest): Promise<AskAgentResponse> {
  let response: Response;
  try {
    response = await fetch("/api/agent/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
  } catch {
    throw new AskAgentError(GENERIC_ERROR);
  }

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const message =
      body && typeof body === "object" && "error" in body && typeof body.error === "string"
        ? body.error
        : GENERIC_ERROR;
    throw new AskAgentError(message);
  }

  const parsed = askAgentResponseSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new AskAgentError(GENERIC_ERROR);
  }
  return parsed.data;
}
