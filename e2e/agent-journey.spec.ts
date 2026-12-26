import { expect, test } from "@playwright/test";

test("user asks a question and gets a sourced answer", async ({ page }) => {
  await page.goto("/stocks/INFY");

  await page.getByRole("textbox", { name: "Your question" }).fill("What is the latest price?");
  await page.getByRole("button", { name: "Ask" }).click();

  await expect(page.getByText(/Mock answer: last price [\d.]+ as of /)).toBeVisible();
  await expect(page.getByText(/Source: Infosys quote \(Yahoo Finance\)/)).toBeVisible();
});

test("user asks for a buy recommendation and gets a refusal", async ({ page }) => {
  await page.goto("/stocks/INFY");

  await page.getByRole("textbox", { name: "Your question" }).fill("Should I buy Infosys?");
  await page.getByRole("button", { name: "Ask" }).click();

  await expect(page.getByText(/I can't give buy, sell or hold advice/)).toBeVisible();
});

test("user asks to compare with another stock and the agent fetches its data", async ({ page }) => {
  await page.goto("/stocks/INFY");

  await page.getByRole("button", { name: "Compare with TCS" }).click();

  await expect(page.getByText("Mock answer: comparison complete.")).toBeVisible();
  await expect(page.getByText(/Source: Tata Consultancy Services quote/)).toBeVisible();
});

test("the API key is never shipped to the browser", async ({ page, request }) => {
  await page.goto("/stocks/INFY");
  const html = await page.content();
  expect(html).not.toContain("e2e-test-key");

  const response = await request.get("/api/agent/chat");
  expect(response.status()).toBe(405);
});
