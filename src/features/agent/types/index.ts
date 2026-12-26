import { z } from "zod";

export const askAgentResponseSchema = z.object({
  answer: z.string(),
  sources: z.array(z.object({ label: z.string(), asOf: z.string() })),
  refused: z.boolean(),
});

export type AskAgentResponse = z.infer<typeof askAgentResponseSchema>;

export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  text: string;
  sources?: AskAgentResponse["sources"];
}
