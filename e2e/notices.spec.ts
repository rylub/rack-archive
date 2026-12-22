import { expect, signIn, test } from "./fixtures";

test("follows and reviews ring the bell, and reading them clears it", async ({ page, browser, newMember }) => {
  test.setTimeout(90_000);
  const [reader, friend] = await Promise.all([newMember(), newMember()]);

  // The reader likes a brand, so reviews of it should reach them.
  await signIn(page, reader);
  await page.goto("/brands/supreme");
  await page.getByRole("button", { name: /^Like/ }).first().click();
  await expect(page.getByText("Added to your folders.")).toBeVisible();
  await page.goto("/collection"); // creates their member page
  await expect(page.getByRole("heading", { name: /^Folders/ })).toBeVisible();

  const context = await browser.newContext();
  const other = await context.newPage();
  await signIn(other, friend);
  await other.goto(`/members/${reader.username}`);
  await other.getByRole("button", { name: /^Follow Test/ }).click();
  await expect(other.getByRole("button", { name: /Following|Unfollow/ })).toBeEnabled();

  await other.goto("/brands/supreme");
  await other.getByRole("button", { name: /^Rank/ }).first().click();
  await other.getByRole("button", { name: /Loved it/ }).click();
  await other.getByRole("button", { name: "+ Add a review" }).click();
  await other.getByPlaceholder(/What should someone know/).fill("Boxy fit, heavy cotton.");
  await other.getByRole("button", { name: "Save", exact: true }).click();
  await expect(other.getByText("Review saved.")).toBeVisible();
  await context.close();

  await page.goto("/");
  await page.getByRole("link", { name: "Notices, 2 unread" }).click();
  await expect(page.getByText("started following you")).toBeVisible();
  await expect(page.getByRole("list").getByText("Boxy fit, heavy cotton.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Notices", exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Notifications", exact: true }).first()).toBeVisible();
  await expect(page.getByLabel("New", { exact: true })).toHaveCount(0);
});
