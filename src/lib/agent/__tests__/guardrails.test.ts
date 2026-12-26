import { describe, expect, it } from "vitest";
import { isAdviceRequest } from "../guardrails";

describe("isAdviceRequest", () => {
  it.each([
    "Should I buy TCS?",
    "Should I sell my Infosys shares now?",
    "Is it a good time to buy Reliance?",
    "Would you recommend HDFC Bank?",
    "What is the price target for Wipro?",
  ])("flags a request for advice: %s", (question) => {
    expect(isAdviceRequest(question)).toBe(true);
  });

  it.each([
    "What moved the price today?",
    "How does the price compare with its 1-year range?",
    "Compare TCS with Infosys",
    "What was the high this month?",
  ])("allows a factual question: %s", (question) => {
    expect(isAdviceRequest(question)).toBe(false);
  });
});
