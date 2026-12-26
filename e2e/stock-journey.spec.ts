import { expect, test } from "@playwright/test";

test("user finds a stock, opens its page and changes the chart range", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("searchbox", { name: "Search stocks" }).fill("reliance");
  await page.getByRole("link", { name: "Reliance Industries" }).click();

  await expect(page).toHaveURL(/\/stocks\/RELIANCE$/);
  await expect(page.getByRole("heading", { level: 1, name: "Reliance Industries" })).toBeVisible();
  await expect(page.getByText(/^As of /)).toBeVisible();

  await page.getByRole("button", { name: "1Y" }).click();
  await expect(page.getByRole("button", { name: "1Y" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("img", { name: /Reliance Industries closing price, 1Y/ })).toBeVisible();
});

test("unknown stock symbols show the not-found page", async ({ page }) => {
  const response = await page.goto("/stocks/NOTREAL");
  expect(response?.status()).toBe(404);
});
