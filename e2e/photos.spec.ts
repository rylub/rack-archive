import sharp from "sharp";
import { expect, signIn, test } from "./fixtures";
import { db, photoFiles } from "./members";

/** A phone-sized JPEG with GPS coordinates in it, like a real camera makes. */
const phonePhoto = () =>
  sharp({ create: { width: 3000, height: 4000, channels: 3, background: "#7a8f6a" } })
    .withExif({ IFD0: { Make: "TestPhone" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "51/1 30/1 0/1" } })
    .jpeg()
    .toBuffer();

test("a photo stays private until approved, then shows for everyone", async ({ page, browser, newMember }) => {
  test.setTimeout(90_000);
  const [owner, admin] = await Promise.all([newMember(), newMember(process.env.E2E_ADMIN)]);
  const piece = await db.piece.findFirstOrThrow({ where: { brand: { slug: "wrangler" }, createdById: null }, orderBy: { position: "asc" } });
  const url = `/pieces/${piece.id}`;
  const visitor = await (await browser.newContext()).newPage();
  const visitorPhotos = visitor.getByRole("heading", { name: /^Photos from owners/ });

  await signIn(page, owner);
  // Even on a new member's very first page, the brand's pieces offer a photo button.
  await page.goto("/brands/wrangler");
  await expect(page.getByRole("button", { name: `Add a photo of your ${piece.name}` })).toBeVisible();
  await page.goto(url);
  const file = page.getByLabel(`Photo of your ${piece.name}`);
  await expect(file).toBeAttached();

  // Something that isn't a photo is turned away.
  // (Retried because the picker can show up just before the page is ready to react to it.)
  await expect(async () => {
    await file.setInputFiles({ name: "notes.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") });
    await expect(page.getByRole("alert").filter({ hasText: "can't open that photo" })).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 15_000 });

  const original = await phonePhoto();
  expect((await sharp(original).metadata()).exif).toBeDefined();
  await file.setInputFiles({ name: "shirt.jpg", mimeType: "image/jpeg", buffer: original });
  await expect(page.getByText("Only you can see this photo until it's approved.")).toBeVisible();
  await expect(page.getByRole("img", { name: `Your ${piece.name}` })).toBeVisible();

  // Adding a photo also marks the piece as owned.
  expect((await db.userPiece.findFirst({ where: { pieceId: piece.id, user: { clerkId: owner.clerkId } } }))?.status).toBe("OWNED");

  // Stored small, as WebP, with the camera's details gone.
  const row = await db.piecePhoto.findFirstOrThrow({ where: { user: { clerkId: owner.clerkId } } });
  const { data } = await photoFiles().download(row.path);
  const stored = await sharp(Buffer.from(await data!.arrayBuffer())).metadata();
  expect([stored.format, stored.width, stored.height, stored.exif]).toEqual(["webp", 1050, 1400, undefined]);

  await visitor.goto(url);
  await expect(visitor.getByRole("heading", { name: piece.name, level: 1 })).toBeVisible();
  await expect(visitorPhotos).toHaveCount(0);

  // Members who aren't admins can't open the queue.
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: /^Photos waiting/ })).toHaveCount(0);

  const adminPage = await (await browser.newContext()).newPage();
  await signIn(adminPage, admin);
  await adminPage.goto("/admin");
  const waiting = adminPage.getByRole("listitem").filter({ hasText: owner.username });
  await waiting.getByRole("button", { name: "Approve" }).click();
  await expect(waiting.getByRole("button", { name: "Approve" })).toHaveCount(0);

  await visitor.goto(url);
  await expect(visitorPhotos).toBeVisible();
  const shown = visitor.getByRole("img", { name: /photo by/ });
  await expect.poll(() => shown.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

  // No longer owning the piece takes the photo, and its file, away.
  await page.goto(url);
  await page.getByRole("button", { name: "I own this" }).click();
  await expect.poll(() => db.piecePhoto.count({ where: { id: row.id } })).toBe(0);
  await expect.poll(async () => (await photoFiles().list("", { search: row.path })).data?.length).toBe(0);
  await visitor.goto(url);
  await expect(visitorPhotos).toHaveCount(0);
});
