import { expect, test } from "./fixtures";

test("a sourced brand links to its sources, and its score is still an estimate", async ({ page }) => {
  await page.goto("/brands/hm");
  const card = (label: string) => page.locator("dl > div").filter({ has: page.locator("dt", { hasText: label }) });

  const link = card("Made in").getByRole("link", { name: /H&M Group/ });
  await expect(link).toHaveAttribute("href", "https://hmgroup.com/sustainability/supply-chain/");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer nofollow");
  await expect(card("Made in")).toContainText("checked Dec 2026");
  await expect(card("Made in").getByText("Estimate", { exact: true })).toHaveCount(0);

  await expect(card("Sustainability").getByText("Estimate", { exact: true })).toBeVisible();
  await expect(card("Sustainability").getByRole("link", { name: /Fashion Revolution/ })).toBeVisible();
});

test("a brand with only an index score keeps its made in as an estimate", async ({ page }) => {
  await page.goto("/brands/nike");
  const facts = page.locator("dl").filter({ hasText: "Made in" });
  await expect(facts).toContainText("Scored 27% in a 2025 index");
  await expect(facts).toContainText("This fact has a source:");
  await expect(facts.getByText("Estimate", { exact: true })).toHaveCount(2);
});

test("a fast fashion page says why its score is capped", async ({ page }) => {
  await page.goto("/brands/hm");
  await expect(page.getByText("Fast fashion gets 2 at most, because of how much it makes.")).toBeVisible();
  await page.goto("/brands/burberry");
  const facts = page.locator("dl").filter({ hasText: "Made in" });
  await expect(facts).toContainText("2/5 · Weak"); // from the code, whatever an older database copy says
  await expect(facts).not.toContainText("Fast fashion gets");
});

test("a brand without sources still says Estimate", async ({ page }) => {
  await page.goto("/brands/supreme");
  const facts = page.locator("dl").filter({ hasText: "Made in" });
  await expect(facts.getByText("Estimate", { exact: true })).toHaveCount(2);
  await expect(facts.getByText("Source:")).toHaveCount(0);
});

test("compare marks only the values without a source as estimates", async ({ page }) => {
  await page.goto("/compare?b=hm,supreme");
  const row = page.getByRole("row", { name: /^Made in/ });
  await expect(row.getByRole("cell").nth(0)).toContainText("Source: H&M Group");
  await expect(row.getByRole("cell").nth(0)).not.toContainText("est.");
  await expect(row.getByRole("cell").nth(1)).toContainText("(est.)");
});

test("on a phone the compare table scrolls, not the whole page", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/compare?b=hm,zara");
  await expect(page.getByRole("row", { name: /^Made in/ })).toContainText("Source: Inditex");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
