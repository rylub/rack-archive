import { expect, test } from "./fixtures";

test("every footer page opens without signing in", async ({ page, request }) => {
  await page.goto("/");
  const links = await page.locator("footer nav a").evaluateAll((all) => all.map((a) => a.getAttribute("href")!));
  expect(links).toContain("/photo-credits");
  for (const href of links) expect((await request.get(href)).status(), href).toBe(200);
});
