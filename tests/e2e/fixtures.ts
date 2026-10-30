import { test as base, expect } from "@playwright/test";
export { expect };
export const TEST_ACCOUNT_ID = "00000000-0000-4000-8000-000000000001";
export const TEST_STORAGE_KEY = `grindboard:account:${TEST_ACCOUNT_ID}:workspace:v1`;
export const TEST_NOTES_DATABASE = `grindboard:account:${TEST_ACCOUNT_ID}:markdown-notes`;
export const test = base.extend<{ verifiedAccount: void }>({
  verifiedAccount: [
    async ({ page }, use) => {
      await page.goto("/login");
      await page
        .getByLabel("Email address", { exact: true })
        .fill("student@example.test");
      await page
        .getByLabel("Password", { exact: true })
        .fill("Test-password-123");
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await page.waitForURL("**/dashboard");
      await page
        .getByRole("button", { name: "Switch workspace", exact: true })
        .last()
        .click();
      await page
        .getByRole("menuitemradio", { name: /^Demo workspace/ })
        .click();
      await use();
    },
    { auto: true },
  ],
});
