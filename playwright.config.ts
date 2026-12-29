import { defineConfig, devices } from "@playwright/test";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

const port = Number(process.env.E2E_PORT ?? 3100);

// Test members the server treats as admins, one per test that needs one. Set once here, then inherited by the workers and the server.
process.env.E2E_ADMIN ??= `e2e_admin_${Date.now().toString(36)}`;
process.env.E2E_ADMIN_PHOTOS ??= `e2e_admin_p_${Date.now().toString(36)}`;
process.env.E2E_ADMIN_QUEUE ??= `e2e_admin_q_${Date.now().toString(36)}`;
process.env.E2E_ADMIN_DROPS ??= `e2e_admin_d_${Date.now().toString(36)}`;

// Runs against a production build: `npm run build` first, then `npm run test:e2e`.
export default defineConfig({
  testDir: "e2e",
  globalTeardown: "./e2e/teardown.ts",
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: { command: `npx next start -p ${port}`, port, reuseExistingServer: true, env: { ADMIN_USERNAMES: `${process.env.E2E_ADMIN},${process.env.E2E_ADMIN_PHOTOS},${process.env.E2E_ADMIN_QUEUE},${process.env.E2E_ADMIN_DROPS}` } },
});
