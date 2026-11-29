// End-to-end tests: a real browser drives the website, which talks to the real API and the
// development (staging) database. Run with: npm run e2e
// Locally they read server/.env and .env.local; in GitHub Actions the same names come from
// the repository's secrets (see .github/workflows/e2e.yml).
import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

for (const file of ["server/.env", ".env.local"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  // One at a time: the tests share one database and the API's attempt limits.
  workers: 1,
  fullyParallel: false,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: CI ? [["list"], ["html", { open: "never" }]] : "list",
  globalTeardown: "./e2e/teardown.ts",
  use: {
    baseURL: "http://localhost:3100",
    // Locally, use the Chrome that's already installed; CI downloads Playwright's own.
    ...(CI ? {} : { channel: "chrome" }),
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    // Logs each role in once and saves the session, so tests don't log in again and again.
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "phone",
      testMatch: /(booking|payments|customer|barber|access)\.spec\.ts/,
      use: { ...devices["Pixel 7"] },
      dependencies: ["setup"],
    },
    {
      name: "desktop",
      testMatch: /owner\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["setup"],
    },
  ],
  webServer: [
    {
      command: "npm run dev:api",
      url: "http://localhost:3200/health",
      reuseExistingServer: !CI,
      timeout: 120_000,
    },
    {
      command: "npm run dev",
      url: "http://localhost:3100",
      reuseExistingServer: !CI,
      timeout: 180_000,
    },
  ],
});
