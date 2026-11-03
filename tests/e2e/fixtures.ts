import { test as base, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { z } from "zod";
// Shape-only validation for the test inspector. Domain validation is exercised
// in the application and repository suites, not reimplemented here.
const workspaceProjection = z.object({ mode: z.enum(["fresh", "demo"]), displayName: z.string(), weeklyGoal: z.number(),
  customProblems: z.array(z.object({ id: z.string(), title: z.string(), topic: z.string(), difficulty: z.string(), description: z.string(), url: z.string(), archived: z.boolean(), createdAt: z.string(), updatedAt: z.string() })),
  tasks: z.array(z.object({ id: z.string(), title: z.string(), category: z.string(), problemId: z.string().nullable(), url: z.string(), completedOn: z.string().nullable() })),
  events: z.array(z.object({ id: z.string(), kind: z.string(), date: z.string(), problemId: z.string().nullable(), label: z.string() })),
  revisions: z.array(z.object({ problemId: z.string(), lastReviewedOn: z.string().nullable(), nextReviewOn: z.string(), step: z.number() })),
  problemPreferences: z.record(z.string(), z.object({ attempted: z.boolean(), bookmarked: z.boolean(), notes: z.string() })),
  coreItemPreferences: z.record(z.string(), z.object({ bookmarked: z.boolean(), needsPractice: z.boolean() })) });
const noteProjection = z.object({ id: z.string(), workspace: z.string(), title: z.string(), markdown: z.string(), originalFilename: z.string().nullable(), createdAt: z.string(), updatedAt: z.string(), linkedProblemIds: z.array(z.string()) });
export { expect };
export const TEST_ACCOUNT_ID = "00000000-0000-4000-8000-000000000001";
export const TEST_STORAGE_KEY = `grindboard:account:${TEST_ACCOUNT_ID}:workspace:v1`;
export const TEST_NOTES_DATABASE = `grindboard:account:${TEST_ACCOUNT_ID}:markdown-notes`;
export async function cloudWorkspace(page: Page, userId = TEST_ACCOUNT_ID) {
  const result = await page.request.get(`http://127.0.0.1:54329/__test/workspace?userId=${userId}`, {
    headers: { apikey: "sb_publishable_grindboard_isolated_tests_only" },
  });
  expect(result.ok()).toBe(true);
  return z.object({ workspaces: z.object({ fresh: workspaceProjection }) }).parse(await result.json());
}
export async function cloudNotes(page: Page) {
  const result = await page.request.get("http://127.0.0.1:54329/__test/notes", {
    headers: { apikey: "sb_publishable_grindboard_isolated_tests_only" },
  });
  expect(result.ok()).toBe(true);
  return z.array(noteProjection).parse(await result.json());
}
export const test = base.extend<{ verifiedAccount: void }>({
  verifiedAccount: [
    async ({ page }, use) => {
      await page.request.post("http://127.0.0.1:54329/__test/reset");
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
