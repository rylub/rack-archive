import { expect, signIn, test } from "./fixtures";
import { db, privatePhotoFiles } from "./members";

// One of our own openly licensed pictures, so the test copies nothing it shouldn't.
const LINK = "https://rack-archive.vercel.app/app-icon/192";

test("a private photo is only ever shown to the admin who saved it", async ({ page, browser, newMember }) => {
  test.setTimeout(90_000);
  const [admin, other] = await Promise.all([newMember(process.env.E2E_ADMIN_PHOTOS), newMember()]);
  const piece = await db.piece.findFirstOrThrow({ where: { brand: { slug: "carhartt-wip" }, createdById: null }, orderBy: { position: "asc" } });
  const url = `/pieces/${piece.id}`;
  const mine = page.getByRole("img", { name: `${piece.name}, private photo` });
  const box = page.getByRole("textbox", { name: "Private photo" });

  await signIn(page, admin);
  await page.goto(url);
  // A web page without a picture gets a useful answer. (Retried: the box can appear before the page reacts to it.)
  await expect(async () => {
    await box.fill("https://example.com/");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "find a picture on that page" })).toBeVisible({ timeout: 5000 });
  }).toPass({ timeout: 20_000 });

  await box.fill(LINK);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(mine).toBeVisible();
  await expect.poll(() => mine.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

  const row = await db.privatePhoto.findFirstOrThrow({ where: { user: { clerkId: admin.clerkId } } });
  expect(row.sourceUrl).toBe(LINK);
  const file = `/api/private-photos/${row.id}`;
  const served = await page.request.get(file);
  expect(served.status()).toBe(200);
  expect(served.headers()["cache-control"]).toContain("no-store");
  // It doesn't claim the admin owns the piece.
  expect(await db.userPiece.count({ where: { user: { clerkId: admin.clerkId } } })).toBe(0);
  await page.goto("/brands/carhartt-wip");
  const onCard = page.locator(`img[src="${file}"]`);
  await expect(onCard).toHaveCount(1); // there can be two for a moment while the page streams in
  await expect(onCard).toBeVisible();
  // The same check used on others below does find it for the admin.
  for (const path of [url, "/brands/carhartt-wip"]) expect(await (await page.request.get(path)).text()).toContain(file);

  const visitor = await (await browser.newContext()).newPage();
  const member = await (await browser.newContext()).newPage();
  await signIn(member, other);
  await member.goto(url);
  await expect(member.getByRole("button", { name: "Add a photo" })).toBeVisible(); // signed in, as a member
  for (const p of [visitor, member]) {
    for (const path of [url, "/brands/carhartt-wip"]) {
      const res = await p.request.get(path);
      expect(res.status()).toBe(200);
      const html = await res.text(); // everything the server sent, including the parts that stream in late
      expect(html).toContain(piece.name);
      expect(html).not.toContain("private-photos");
      expect(html).not.toContain("Private photo");
    }
    // Not directly, not through the image optimizer, and not from storage.
    const direct = await p.request.get(file, { maxRedirects: 0 });
    expect(direct.status()).toBe(p === visitor ? 307 : 404); // visitors are sent to sign in
    expect(direct.headers()["content-type"] ?? "").not.toContain("image");
    expect((await p.request.get(`/_next/image?url=${encodeURIComponent(file)}&w=640&q=75`)).ok()).toBe(false);
    expect((await p.request.get(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/private-photos/${row.path}`)).ok()).toBe(false);
  }

  await page.goto(url);
  await page.getByRole("button", { name: "Remove private photo" }).click();
  await expect(mine).toHaveCount(0);
  expect((await privatePhotoFiles().list("", { search: row.path })).data).toEqual([]);
  expect((await page.request.get(file)).status()).toBe(404);
});
