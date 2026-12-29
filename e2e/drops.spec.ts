import { expect, test } from "./fixtures";

test("every drop on the calendar links to a source, and fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/drops");
  await expect(page.getByRole("heading", { name: "Drops", exact: true })).toBeVisible();
  // Counts rather than names, so this keeps passing as dates go by.
  const rows = page.locator("main li, section li");
  const sources = page.getByText(/^Source:/);
  await expect(sources).toHaveCount(await rows.count());
  await expect(page.getByText(/placeholder/i)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("a brand page gives a drop's date and where it comes from", async ({ page }) => {
  await page.goto("/brands/vans");
  const drop = page.getByRole("listitem").filter({ hasText: "VANSZA with SZA" });
  await expect(drop).toContainText("8 April 2027");
  await expect(drop.getByRole("link", { name: /FashionUnited/ })).toHaveAttribute("href", /^https:\/\/fashionunited\.com\//);
});
