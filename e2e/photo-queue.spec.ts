import type { Page } from "@playwright/test";
import sharp from "sharp";
import { expect, signIn, test } from "./fixtures";
import { db, privatePhotoFiles } from "./members";

const SOURCE = "https://example.com/jacket.png";

/** Pastes a plain square the way a browser does after "Copy image": the picture, plus HTML with its link. */
async function pastePicture(page: Page, color: string, size: number) {
  const png = await sharp({ create: { width: size, height: size, channels: 3, background: color } }).png().toBuffer();
  await page.evaluate(
    ([data, source]) => {
      const clipboardData = new DataTransfer();
      clipboardData.items.add(new File([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], "image.png", { type: "image/png" }));
      clipboardData.setData("text/html", `<img src="${source}">`);
      document.activeElement!.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
    },
    [png.toString("base64"), SOURCE],
  );
}

test("an admin fills in photos by pasting, skipping and undoing", async ({ page, browser, newMember }) => {
  test.setTimeout(90_000);
  const [admin, other] = await Promise.all([newMember(process.env.E2E_ADMIN_QUEUE), newMember()]);
  const owned = await db.piece.findFirstOrThrow({ where: { brand: { slug: "patagonia" }, createdById: null }, orderBy: { position: "desc" } });
  const mine = { user: { clerkId: admin.clerkId } };

  await signIn(page, admin);
  await page.goto("/collection"); // makes sure the member's row exists
  await expect.poll(() => db.user.count({ where: { clerkId: admin.clerkId } })).toBe(1);
  const { id: userId } = await db.user.findUniqueOrThrow({ where: { clerkId: admin.clerkId } });
  await db.userPiece.create({ data: { userId, pieceId: owned.id, status: "OWNED" } });

  await page.goto("/admin");
  await page.getByRole("link", { name: "Fill in photos" }).click();
  const current = page.getByRole("heading", { level: 2 }).first();
  const box = page.getByRole("textbox", { name: /^Paste a picture or link/ });
  const saved = page.getByRole("region", { name: "Just saved" });
  await expect(page.getByText(/^Drop · /)).toBeVisible(); // upcoming drops come first
  await page.getByRole("combobox", { name: /^Brand/ }).selectOption("patagonia");
  await expect(current).toHaveText(owned.name); // then what the admin owns
  await box.focus();
  await expect(box).toBeFocused();

  // A pasted picture saves in the background while the next piece comes up.
  await pastePicture(page, "#7a8f6a", 400);
  await expect(current).not.toHaveText(owned.name);
  const thumb = saved.getByRole("img", { name: `${owned.name}, private photo` });
  await expect(thumb).toBeVisible();
  await expect.poll(() => thumb.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(400);
  const row = await db.privatePhoto.findFirstOrThrow({ where: mine });
  expect([row.pieceId, row.sourceUrl]).toEqual([owned.id, SOURCE]);

  // The same picture again is a slip, so it's refused and nothing moves on.
  const second = await current.textContent();
  await pastePicture(page, "#7a8f6a", 400);
  await expect(page.getByRole("alert").filter({ hasText: "the picture you just used" })).toBeVisible();
  await expect(current).toHaveText(second!);

  // The arrow keys skip and go back.
  await box.press("ArrowRight");
  await expect(current).not.toHaveText(second!);
  await box.press("ArrowLeft");
  await expect(current).toHaveText(second!);

  // Undoing a save brings the piece back and deletes the file.
  await saved.getByRole("button", { name: `Undo ${owned.name}` }).click();
  await expect(current).toHaveText(owned.name);
  await expect.poll(() => db.privatePhoto.count({ where: mine })).toBe(0);
  await expect.poll(async () => (await privatePhotoFiles().list("", { search: row.path })).data?.length).toBe(0);

  // One brand at a time, and a link that doesn't lead to a picture says so.
  await page.getByRole("combobox", { name: /^Brand/ }).selectOption("vans");
  await expect(page.getByText("Vans", { exact: true })).toBeVisible();
  await box.fill("https://example.com/");
  await box.press("Enter");
  await expect(saved.getByRole("alert")).toContainText("find a picture on that page");
  expect(await db.privatePhoto.count({ where: mine })).toBe(0);

  // Nobody else gets the page.
  const member = await (await browser.newContext()).newPage();
  await signIn(member, other);
  await member.goto("/admin/photos");
  await expect(member.getByText("Fill in photos")).toHaveCount(0);
  expect(await (await member.request.get("/admin/photos")).text()).not.toContain(owned.id);
});

test("a drop's private photo shows on the calendar for its admin only", async ({ page, browser, newMember }) => {
  test.setTimeout(90_000);
  const admin = await newMember(process.env.E2E_ADMIN_DROPS);
  const mine = { user: { clerkId: admin.clerkId } };
  await signIn(page, admin);
  await page.goto("/admin/photos");
  await expect(page.getByText(/^Drop · /)).toBeVisible();
  const name = (await page.getByRole("heading", { level: 2 }).first().textContent())!;
  await expect(page.getByRole("textbox", { name: /^Paste a picture or link/ })).toBeFocused();
  await pastePicture(page, "#8f6a7a", 400);
  await expect(page.getByRole("region", { name: "Just saved" }).getByRole("img", { name: `${name}, private photo` })).toBeVisible();

  const row = await db.privatePhoto.findFirstOrThrow({ where: mine });
  expect(row.pieceId).toBeNull();
  expect(row.dropId).toBeTruthy();
  const file = `/api/private-photos/${row.id}`;

  await page.goto("/drops");
  const shown = page.getByRole("img", { name: `${name}, private photo` });
  await expect(shown).toBeVisible();
  await expect.poll(() => shown.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(400);
  // The check used on a visitor below does find it for the admin.
  expect(await (await page.request.get("/drops")).text()).toContain(file);

  const visitor = await (await browser.newContext()).newPage();
  const html = await (await visitor.request.get("/drops")).text();
  expect(html).toContain("Source:");
  expect(html).not.toContain("private-photos");
  expect((await visitor.request.get(file, { maxRedirects: 0 })).status()).toBe(307);
});
