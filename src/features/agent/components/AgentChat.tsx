"use client";

import { useState, type SyntheticEvent } from "react";
import { formatAsOf } from "@/lib/format";
import { askAgent, AskAgentError } from "../api/askAgent";
import type { ChatMessage } from "../types";

interface AgentChatProps {
  symbol: string;
  name: string;
}

const SUGGESTED_QUESTIONS = [
  "What moved the price today?",
  "How does the price compare with its 1-year range?",
  "Compare with TCS",
];

export function AgentChat({ symbol, name }: AgentChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nextId, setNextId] = useState(1);

  async function sendQuestion(question: string): Promise<void> {
    const trimmed = question.trim();
    if (!trimmed || isPending) return;

    const userMessage: ChatMessage = { id: nextId, role: "user", text: trimmed };
    setNextId((id) => id + 2);
    setMessages((current) => [...current, userMessage]);
    setDraft("");
    setErrorMessage(null);
    setIsPending(true);

    try {
      const result = await askAgent({ symbol, question: trimmed });
      const reply: ChatMessage = {
        id: nextId + 1,
        role: "assistant",
        text: result.answer,
        sources: result.sources,
      };
      setMessages((current) => [...current, reply]);
    } catch (error) {
      setErrorMessage(error instanceof AskAgentError ? error.message : "Something went wrong.");
    } finally {
      setIsPending(false);
    }
  }

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>): void {
    event.preventDefault();
    void sendQuestion(draft);
  }

  return (
    <section aria-labelledby="agent-heading" className="flex flex-col gap-4">
      <h2 id="agent-heading" className="text-xl font-semibold">
        Ask about {name}
      </h2>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Suggested questions">
        {SUGGESTED_QUESTIONS.map((question) => (
          <button
            key={question}
            type="button"
            onClick={() => void sendQuestion(question)}
            disabled={isPending}
            className="rounded-full border border-zinc-300 px-3 py-1 text-sm hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            {question}
          </button>
        ))}
      </div>

      <ol className="flex flex-col gap-3" aria-label="Conversation" aria-live="polite">
        {messages.map((message) => (
          <li
            key={message.id}
            className={message.role === "user" ? "self-end max-w-[85%]" : "max-w-[85%]"}
          >
            <p
              className={
                message.role === "user"
                  ? "rounded-lg bg-zinc-900 px-3 py-2 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "rounded-lg bg-zinc-100 px-3 py-2 dark:bg-zinc-800"
              }
            >
              <span className="sr-only">{message.role === "user" ? "You: " : "Assistant: "}</span>
              {message.text}
            </p>
            {message.sources && message.sources.length > 0 ? (
              <ul className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                {message.sources.map((source) => (
                  <li key={`${source.label}-${source.asOf}`}>
                    Source: {source.label}, as of {formatAsOf(source.asOf)}
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ol>

      {isPending ? (
        <p role="status" className="text-sm text-zinc-600 dark:text-zinc-400">
          Thinking…
        </p>
      ) : null}

      {errorMessage ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {errorMessage}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <label htmlFor="agent-question" className="text-sm font-medium">
          Your question
        </label>
        <div className="flex gap-2">
          <input
            id="agent-question"
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={500}
            placeholder="e.g. What was the high this month?"
            className="flex-1 rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
          />
          <button
            type="submit"
            disabled={isPending || draft.trim().length === 0}
            className="rounded-md bg-zinc-900 px-4 py-2 text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            Ask
          </button>
        </div>
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          Information only, not financial advice. Answers use the data shown here; check the
          timestamp on every price.
        </p>
      </form>
    </section>
  );
}
