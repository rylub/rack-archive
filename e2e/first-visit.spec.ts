import { expect, signIn, test } from "./fixtures";
import { db } from "./members";

test("a new member's first requests can arrive together", async ({ page, newMember }) => {
  const member = await newMember();
  await signIn(page, member);
  await page.goto("about:blank"); // so nothing else on the page makes the row first

  for (let round = 0; round < 3; round++) {
    // Back to "never seen before", then race to create the member's row.
    await db.user.deleteMany({ where: { clerkId: member.clerkId } });
    const pages = await Promise.all(Array.from({ length: 6 }, () => page.request.get("/rank").then((r) => r.text())));
    // The page still answers 200 when a section fails on the server, so check the section itself arrived.
    expect(pages.every((html) => html.includes("That&#x27;s the list."))).toBe(true);
    expect(await db.user.count({ where: { clerkId: member.clerkId } })).toBe(1);
  }
});
