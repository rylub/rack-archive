import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/** Opens search from the home page. Shortcuts only work once the page is interactive, so retry. */
async function openSearch(page: Page, key: string) {
  await page.goto("/");
  await expect(async () => {
    await page.keyboard.press(key);
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 1000 });
  }).toPass();
}

test("finds a brand with the keyboard alone", async ({ page }) => {
  await openSearch(page, "Control+k");
  const input = page.getByRole("combobox", { name: "Search brands and pieces" });
  await expect(input).toBeFocused();

  await page.keyboard.type("den");
  const options = page.getByRole("option");
  await expect(options.nth(1)).toBeVisible();
  await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowDown");
  await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowUp");

  await input.fill("stussy");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/brands/stussy");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("keeps the highlighted result in view", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 420 });
  await openSearch(page, "Control+k");
  await page.keyboard.type("de");
  const options = page.getByRole("option");
  await expect(options.nth(8)).toBeAttached();
  for (let i = 1; i < (await options.count()); i++) await page.keyboard.press("ArrowDown");
  await expect(options.last()).toHaveAttribute("aria-selected", "true");
  await expect(options.last()).toBeInViewport();
});

test("closes with Escape or the shortcut, and starts fresh", async ({ page }) => {
  const dialog = page.getByRole("dialog");
  await openSearch(page, "/");
  await page.keyboard.type("levis");
  await expect(page.getByRole("option").first()).toBeVisible();
  await page.keyboard.press("Tab"); // focus leaves the text box
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Search the archive" })).toBeFocused();

  await page.keyboard.press("Control+k");
  await page.keyboard.type("denim");
  await page.keyboard.press("Control+k");
  await expect(dialog).toHaveCount(0);
  await page.keyboard.press("Control+k");
  await expect(dialog.locator("input")).toHaveValue("");
});

test("clicking a result opens it", async ({ page }) => {
  await openSearch(page, "Control+k");
  await page.keyboard.type("stussy");
  await page.getByRole("option").first().click();
  await page.waitForURL("**/brands/stussy");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("clicking the page behind closes it", async ({ page }) => {
  await openSearch(page, "Control+k");
  const { width, height } = page.viewportSize()!;
  await page.mouse.click(width / 2, height - 20);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(new URL(page.url()).pathname).toBe("/"); // the click didn't also open something underneath
});
