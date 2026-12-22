import type { Page } from "@playwright/test";
import { expect, signIn, test } from "./fixtures";
import { db } from "./members";

const PICKS = ["Supreme", "Palace", "Stüssy", "Noah", "Kith"];
const pick = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();

async function pickFive(page: Page) {
  await page.goto("/onboarding");
  await page.getByRole("button", { name: "Pick your brands" }).click();
  for (const name of PICKS.slice(0, 4)) await pick(page, name);
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await pick(page, PICKS[4]);
}

test("a visitor's picks survive a reload and lead to sign-up", async ({ page }) => {
  await pickFive(page);
  await expect(page.getByRole("button", { name: "Join to save" })).toBeEnabled();

  await page.reload();
  await expect(page.getByTitle("Remove Kith")).toBeVisible();
  await page.getByRole("button", { name: "Join to save" }).click();
  await expect(page.getByRole("heading", { name: /create your account/i })).toBeVisible();
});

test("picks made before joining are saved on return, then ranked", async ({ page, newMember }) => {
  const member = await newMember();
  await pickFive(page);
  await signIn(page, member);

  await page.goto("/onboarding?resume=1");
  await page.waitForURL("**/rank");
  await expect(page.getByText("Brand 1 of 5")).toBeVisible();
  const user = await db.user.findUniqueOrThrow({
    where: { clerkId: member.clerkId },
    include: { collection: { include: { brand: true } } },
  });
  expect(user.collection.map((c) => c.brand.name).sort()).toEqual([...PICKS].sort());
  expect(user.onboardedAt).not.toBeNull();

  // Every pick comes up once, in order. The first has nothing to compare against; the rest need a question.
  const names = [...PICKS].sort();
  for (const [i, name] of names.entries()) {
    await expect(page.getByText(`Brand ${i + 1} of 5`)).toBeVisible();
    await expect(page.getByText(`How was ${name}?`)).toBeVisible();
    await page.getByRole("button", { name: /Loved it/ }).click();
    if (i > 0) await page.getByRole("button", { name: "Too close to call" }).click();
    await expect(page.getByText(new RegExp(`#\\d of ${i + 1}\\b`))).toBeVisible();
    await page.getByRole("button", { name: i < 4 ? "Next brand" : "Finish" }).click();
  }
  await expect(page.getByText("Nice: 5 brands ranked.")).toBeVisible();
});
