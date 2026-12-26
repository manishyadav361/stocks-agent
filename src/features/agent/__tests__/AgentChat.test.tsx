import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/test/msw-server";
import { AgentChat } from "../components/AgentChat";

const chatPath = "/api/agent/chat";

describe("AgentChat", () => {
  it("shows the answer with its source after the user asks a question", async () => {
    server.use(
      http.post(chatPath, () =>
        HttpResponse.json({
          answer: "Infosys last traded at ₹1,500.00.",
          sources: [{ label: "Infosys quote (Yahoo Finance)", asOf: "2026-12-25T10:00:00.000Z" }],
          refused: false,
        }),
      ),
    );
    const user = userEvent.setup();
    render(<AgentChat symbol="INFY" name="Infosys" />);

    await user.type(screen.getByRole("textbox", { name: "Your question" }), "What is the price?");
    await user.click(screen.getByRole("button", { name: "Ask" }));

    expect(await screen.findByText("Infosys last traded at ₹1,500.00.")).toBeVisible();
    expect(screen.getByText(/Source: Infosys quote \(Yahoo Finance\)/)).toBeVisible();
  });

  it("shows the error message when the assistant cannot answer", async () => {
    server.use(
      http.post(chatPath, () =>
        HttpResponse.json({ error: "Market data is unavailable right now. Try again shortly." }, { status: 502 }),
      ),
    );
    const user = userEvent.setup();
    render(<AgentChat symbol="INFY" name="Infosys" />);

    await user.type(screen.getByRole("textbox", { name: "Your question" }), "What is the price?");
    await user.click(screen.getByRole("button", { name: "Ask" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Market data is unavailable right now.");
  });

  it("keeps the Ask button disabled until the user types a question", async () => {
    const user = userEvent.setup();
    render(<AgentChat symbol="INFY" name="Infosys" />);

    const askButton = screen.getByRole("button", { name: "Ask" });
    expect(askButton).toBeDisabled();

    await user.type(screen.getByRole("textbox", { name: "Your question" }), "Hi");
    expect(askButton).toBeEnabled();
  });
});
