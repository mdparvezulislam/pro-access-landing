import { defineConfig, devices } from "@playwright/test";

/**
 * Runs against a PRODUCTION build, not `next dev` — the popup is code-split
 * with `next/dynamic`, and dev-mode chunking does not reflect what ships.
 *
 * Run:
 *   npx playwright install chromium     # once
 *   env -u NODE_ENV pnpm build
 *   pnpm test:e2e
 *
 * `env -u NODE_ENV` is not optional. This machine exports
 * NODE_ENV=development from the shell profile (and .env sets it too), which
 * makes `next build` emit a production build while React resolves its
 * development copy — two React instances, and every render crashes.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  timeout: 60_000,
  expect: { timeout: 10_000 },

  use: {
    baseURL: "http://localhost:3111",
    trace: "retain-on-failure",
  },

  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],

  webServer: {
    command: "env -u NODE_ENV npx next start -p 3111",
    url: "http://localhost:3111",
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
