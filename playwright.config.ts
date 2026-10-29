import { defineConfig } from "@playwright/test";
const baseURL = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3100";
const testOrigin = new URL(baseURL);
if (!["127.0.0.1", "localhost"].includes(testOrigin.hostname))
  throw new Error(
    "Browser tests require an isolated local app, never a live deployment.",
  );

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL,
    headless: true,
    trace: "retain-on-failure",
    launchOptions: {
      ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
        ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
        : {}),
    },
  },
  webServer: [
    {
      command: "node tests/support/auth-server.mjs",
      url: "http://127.0.0.1:54329/health",
      reuseExistingServer: false,
    },
    {
      command:
        process.env.PLAYWRIGHT_USE_PRODUCTION === "1"
          ? "npm run start"
          : `npm run dev -- --port ${testOrigin.port || "3100"}`,
      url: baseURL,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        NEXT_TELEMETRY_DISABLED: "1",
        PORT: testOrigin.port || "3100",
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54329",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
          "sb_publishable_grindboard_isolated_tests_only",
        NEXT_PUBLIC_AUTH_GOOGLE_ENABLED: "true",
        NEXT_PUBLIC_APP_URL: testOrigin.origin,
      },
    },
  ],
});
