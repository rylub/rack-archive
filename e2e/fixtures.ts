import { test as base, expect, type Page } from "@playwright/test";
import { createMember, deleteMember, type Member } from "./members";

type Fixtures = {
  /** Makes a throwaway member; removed after the test, pass or fail. */
  newMember: (username?: string) => Promise<Member>;
  /** Uncaught errors on `page`. Any left at the end fail the test. */
  pageErrors: string[];
};

export const test = base.extend<Fixtures>({
  newMember: async ({}, provide) => {
    const made: Member[] = [];
    await provide(async (username) => {
      const m = await createMember(username);
      made.push(m);
      return m;
    });
    for (const m of made) await deleteMember(m);
  },
  pageErrors: [
    async ({ page }, provide) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));
      await provide(errors);
      expect(errors, "uncaught page errors").toEqual([]);
    },
    { auto: true },
  ],
});

/** Signs in with a one-time ticket, no password or email code needed. */
export async function signIn(page: Page, member: Member) {
  await page.goto(`/sign-in?__clerk_ticket=${member.ticket}`);
  await page.waitForURL((url) => !url.pathname.startsWith("/sign-in"), { timeout: 30_000 });
  await expect(page.getByRole("link", { name: /^Notices/ })).toBeVisible();
}

export { expect };
