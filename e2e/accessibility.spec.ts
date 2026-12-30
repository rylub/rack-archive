import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, signIn, test } from "./fixtures";
import { db } from "./members";

/** What the checker finds against WCAG 2.2 A and AA, one line per element, e.g. "color-contrast: <p>…". */
async function problems(page: Page) {
  // Wait for sections to stream in and finish fading; half-faded text would look like poor contrast.
  // (Not for a quiet network: Clerk's bot check keeps connections open.)
  await page.waitForLoadState("load");
  await expect(page.locator(".animate-pulse")).toHaveCount(0);
  await page.evaluate(() => Promise.allSettled(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)));
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .exclude("[class*='cl-']") // Clerk's own sign-in boxes and menus aren't ours to fix
    .exclude("[data-monogram]") // faint initials that only decorate a tile, with the full name beside it
    .analyze();
  return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 160)} (${n.any[0]?.message ?? n.failureSummary})`));
}

const PUBLIC = ["/", "/brands", "/brands/hm", "/brands/vans", "/pieces/cat-vans-old-skool", "/compare?b=hm,zara", "/drops", "/lists", "/onboarding", "/photo-credits", "/privacy", "/terms"];
const MEMBER = ["/collection", "/collection/year", "/feed", "/notices", "/rank", "/rank/import", "/brands/levis", "/pieces/cat-vans-old-skool"];

/** Rankings in all three colours, a review, clothes and a worn day, so the member's pages aren't empty. */
async function fillIn(clerkId: string) {
  const { id: userId } = await db.user.findUniqueOrThrow({ where: { clerkId } });
  const brands = [["levis", 0, 9.1], ["lee", 1, 5.2], ["ag-jeans", 2, 2.1]] as const;
  const pieces = await db.piece.findMany({ where: { brand: { slug: "levis" }, createdById: null }, orderBy: { position: "asc" }, take: 2 });
  await db.$transaction([
    db.userBrand.createMany({ data: brands.map(([brandId]) => ({ userId, brandId })) }),
    db.brandRating.createMany({
      data: brands.map(([brandId, bucket, rating]) => ({ userId, brandId, bucket, rating, rankKey: 1, review: "Stiff at first, worth the wait." })),
    }),
    db.userPiece.createMany({ data: pieces.map((p) => ({ userId, pieceId: p.id, price: 90, size: "32" })) }),
    db.pieceRating.create({ data: { userId, pieceId: pieces[0].id, rating: 9, quality: 8, trueToSize: "TRUE_TO_SIZE", wouldBuyAgain: true } }),
    db.wear.create({ data: { userId, pieceId: pieces[0].id, day: new Date(new Date().toISOString().slice(0, 10)) } }),
  ]);
}

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`${colorScheme} theme`, () => {
    test.use({ colorScheme });
    test.beforeEach(({ page }) => page.addInitScript((theme) => localStorage.setItem("theme", theme), colorScheme));

    for (const path of PUBLIC) {
      test(`${path} has no accessibility problems`, async ({ page }) => {
        await page.goto(path);
        await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${colorScheme}\\b`));
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        expect(await problems(page)).toEqual([]);
      });
    }

    test("a member's pages have no accessibility problems", async ({ page, newMember }) => {
      test.setTimeout(90_000);
      const member = await newMember();
      await signIn(page, member);
      await page.goto("/collection"); // makes sure the member's row exists
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await fillIn(member.clerkId);
      const profile = `/members/${member.username}`;
      for (const path of [...MEMBER, profile, `${profile}/rankings`, `${profile}/year`]) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        expect.soft(await problems(page), path).toEqual([]);
        if (path === "/collection") await expect(page.getByText("9.1").first()).toBeVisible(); // not an empty page
      }
    });
  });
}

test("the search box and phone menu have no accessibility problems", async ({ page }) => {
  await page.goto("/brands");
  await page.getByRole("button", { name: "Search the archive" }).click();
  await page.getByRole("combobox").fill("van");
  await expect(page.getByRole("option").first()).toBeVisible();
  expect.soft(await problems(page), "search").toEqual([]);
  await page.keyboard.press("Escape");

  await page.setViewportSize({ width: 390, height: 800 });
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
  expect.soft(await problems(page), "phone menu").toEqual([]);
});

test("the keyboard can skip the menu, and shows where it is", async ({ page }) => {
  await page.goto("/brands");
  await expect(page.getByRole("link", { name: /^All/ })).toBeVisible(); // the page's first link, which streams in
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("#content")).toBeFocused();

  // The next stop is in the page itself, not the menu, and has a visible outline.
  await page.keyboard.press("Tab");
  const next = page.locator(":focus");
  await expect(next).toHaveText(/^All/);
  const outline = await next.evaluate((el) => {
    const { outlineStyle, outlineWidth, boxShadow } = getComputedStyle(el);
    return (outlineStyle !== "none" && parseFloat(outlineWidth) > 0) || boxShadow !== "none";
  });
  expect(outline).toBe(true);
});
