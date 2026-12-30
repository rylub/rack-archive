import { defineConfig, devices } from "@playwright/test";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

// The tests add and delete members and photos, so never let them near the live site's.
for (const name of ["DATABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"]) {
  const value = process.env[name] ?? "";
  if (!URL.canParse(value) || new URL(value).hostname !== "localhost") {
    throw new Error(`Browser tests only run on this computer: ${name} must point at localhost. See "Browser tests" in README.md.`);
  }
}

const port = Number(process.env.E2E_PORT ?? 3100);
const storage = process.env.NEXT_PUBLIC_SUPABASE_URL!;

// In every test member's name, so runs that overlap leave each other's members alone.
// Set once here, then inherited by the workers and the server.
process.env.E2E_RUN ??= Date.now().toString(36);
// Test members the server treats as admins, one per test that needs one.
process.env.E2E_ADMIN ??= `e2e_${process.env.E2E_RUN}_admin`;
process.env.E2E_ADMIN_PHOTOS ??= `e2e_${process.env.E2E_RUN}_admin_p`;
process.env.E2E_ADMIN_QUEUE ??= `e2e_${process.env.E2E_RUN}_admin_q`;
process.env.E2E_ADMIN_DROPS ??= `e2e_${process.env.E2E_RUN}_admin_d`;

// Runs against a production build: `npm run build` first, then `npm run test:e2e`.
export default defineConfig({
  testDir: "e2e",
  globalTeardown: "./e2e/teardown.ts",
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  // A test that only passes the second time is reported as flaky.
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    { command: "node e2e/fake-storage.mjs", url: storage, reuseExistingServer: false, env: { PORT: new URL(storage).port } },
    {
      command: `npx next start -p ${port}`,
      port,
      reuseExistingServer: false, // one left running could have older code, and wouldn't know this run's admins
      env: { ADMIN_USERNAMES: [process.env.E2E_ADMIN, process.env.E2E_ADMIN_PHOTOS, process.env.E2E_ADMIN_QUEUE, process.env.E2E_ADMIN_DROPS].join(",") },
    },
  ],
});
