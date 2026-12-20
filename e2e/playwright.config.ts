// Browser tests for the built site. Run them with `task e2e` (against the
// production Docker image, which sends the real CSP and the language rule for
// "/") or `task e2e:screenshots`. They run inside the Playwright Docker image,
// so nothing here is installed into the site's own node_modules.
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  outputDir: "test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // CI also writes an HTML report (uploaded by .github/workflows/ci.yml when a test fails)
  reporter: process.env.CI ? [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]] : [["list"]],
  use: {
    baseURL: process.env.BASE_URL ?? "http://127.0.0.1:8080",
    ...devices["Desktop Chrome"],
  },
  projects: [
    { name: "checks", testMatch: /tests\/.*\.spec\.ts/ },
    // Only with `task e2e:screenshots`: images for a person to look at, into screenshots/
    { name: "screenshots", testMatch: /screenshots\.spec\.ts/ },
  ],
});
