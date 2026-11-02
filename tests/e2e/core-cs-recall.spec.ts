import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { test, expect, cloudWorkspace, cloudNotes } from "./fixtures";

async function start(page: Page, query = "subject=os") {
  await page.goto(`/core-cs/recall?${query}`);
  await page.getByRole("button", { name: "Start recall", exact: true }).click();
  return page.getByRole("dialog", { name: "Core CS recall" });
}

test("entry points, validated topic selection, one-item recall and safe malformed routes", async ({
  page,
}) => {
  await page.goto("/core-cs");
  await page
    .getByRole("link", { name: "Practise recall", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Choose a subject" }),
  ).toBeVisible();
  await expect(page.locator(".core-recall-subject")).toHaveCount(5);
  await expect(page.getByRole("button", { name: "Start recall" })).toHaveCount(
    0,
  );
  await page.goto("/core-cs/os?topic=synchronization");
  await page
    .getByRole("link", { name: "Practise recall", exact: true })
    .click();
  await expect(page).toHaveURL(/subject=os&topic=synchronization/);
  await expect(page.locator(".core-recall-preview li")).toHaveCount(2);
  await page.goto("/core-cs/dbms/join-semantics");
  await page.getByRole("link", { name: "Test my recall", exact: true }).click();
  await expect(page.locator(".core-recall-preview li")).toHaveCount(1);
  for (const query of [
    "subject=unknown",
    "subject=os&item=core:sql:left-join-counts",
    "subject=os&topic=unknown",
    "subject=os&subject=sql",
    "subject=os&item=missing",
    "subject=os&scratch=not-accepted",
  ]) {
    await page.goto(`/core-cs/recall?${query}`);
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: "That recall selection is not available" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Start recall" }),
    ).toHaveCount(0);
  }
});

test("think, reveal, self-assess, skip and revisit leave all persistent data unchanged", async ({
  page,
}) => {
  const before = await cloudWorkspace(page);
  const notesBefore = await cloudNotes(page);
  const demoBefore = await page.evaluate(() =>
    localStorage.getItem("grindboard:public-demo:v1"),
  );
  const dialog = await start(page);
  await expect(
    dialog.getByRole("heading", { name: "Process versus thread", exact: true }),
  ).toBeVisible();
  // Count nodes, not visibility: answers and rubrics must not be hidden in the DOM.
  for (const title of [
    "Interview answer",
    "Understand the idea",
    "Worked examples",
    "Recall checklist",
    "Common misconceptions",
  ])
    await expect(
      dialog.getByRole("heading", {
        name: title,
        exact: true,
        includeHidden: true,
      }),
    ).toHaveCount(0);
  await expect(dialog.getByRole("radio", { includeHidden: true })).toHaveCount(
    0,
  );
  await expect(dialog).not.toContainText(
    "A process provides an execution and resource context",
  );
  await dialog
    .getByLabel("Your answer (optional)")
    .fill("MY PRIVATE SCRATCH REASONING");
  await dialog
    .getByRole("button", { name: "Reveal explanation", exact: true })
    .click();
  await expect(
    dialog.getByRole("heading", { name: "Interview answer", exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Next question" }),
  ).toBeDisabled();
  await dialog
    .getByRole("radio", { name: "Needs practice", exact: true })
    .check();
  await dialog.getByRole("radio", { name: "Can explain", exact: true }).check();
  await dialog.getByRole("button", { name: "Next question" }).dblclick();
  await expect(
    dialog.getByRole("heading", {
      name: "Context switching and scheduling",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("heading", {
      name: "Interview answer",
      includeHidden: true,
    }),
  ).toHaveCount(0);
  for (let i = 0; i < 4; i++)
    await dialog.getByRole("button", { name: "Skip", exact: true }).click();
  await expect(
    dialog.getByRole("heading", { name: "Session summary" }),
  ).toBeVisible();
  const value = (label: string) =>
    dialog
      .locator(".core-recall-counts > div")
      .filter({ has: page.getByText(label, { exact: true }) })
      .locator("dd");
  await expect(value("Distinct items attempted")).toHaveText("1");
  await expect(value("Self-assessed")).toHaveText("1");
  await expect(value("Can explain")).toHaveText("1");
  await expect(value("Needs practice")).toHaveText("0");
  await expect(value("Skipped, unassessed")).toHaveText("4");
  await expect(dialog).not.toContainText("MY PRIVATE SCRATCH REASONING");
  const [reader] = await Promise.all([
    page.waitForEvent("popup"),
    dialog.getByRole("link", { name: /^Process versus thread/ }).click(),
  ]);
  await expect(reader).toHaveURL(/\/core-cs\/os\/process-thread$/);
  await reader.close();
  await dialog.getByRole("button", { name: "Return to skipped" }).click();
  await expect(
    dialog.getByRole("heading", {
      name: "Virtual memory and page faults",
      exact: true,
    }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Reveal explanation" }).click();
  await dialog
    .getByRole("radio", { name: "Partly explained", exact: true })
    .check();
  await dialog.getByRole("button", { name: "Next question" }).click();
  await expect(value("Self-assessed")).toHaveText("2");
  await expect(value("Skipped, unassessed")).toHaveText("3");
  expect(await cloudWorkspace(page)).toEqual(before);
  expect(await cloudNotes(page)).toEqual(notesBefore);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("grindboard:public-demo:v1"),
    ),
  ).toBe(demoBefore);
  await dialog.getByRole("button", { name: "Start another session" }).click();
  await expect(dialog.getByLabel("Your answer (optional)")).toHaveValue("");
  await expect(
    dialog.getByText("0 of 5 self-assessed", { exact: true }),
  ).toBeVisible();
});

test("closing, refreshing, navigation and workspace switching clear private memory", async ({
  page,
}) => {
  let dialog = await start(
    page,
    "subject=sql&item=core%3Asql%3Asalary-ranking",
  );
  await dialog.getByLabel("Your answer (optional)").fill("ONLY THIS SESSION");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Start recall" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Start recall" }).click();
  await expect(dialog.getByLabel("Your answer (optional)")).toHaveValue("");
  await dialog
    .getByLabel("Your answer (optional)")
    .fill("DO NOT RESTORE AFTER REFRESH");
  await page.reload();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button", { name: "Start recall" }).click();
  await expect(dialog.getByLabel("Your answer (optional)")).toHaveValue("");
  await dialog.getByRole("button", { name: "Close without saving" }).click();
  await page
    .getByRole("button", { name: "Switch workspace", exact: true })
    .last()
    .click();
  await page.getByRole("menuitemradio", { name: /^Fresh workspace/ }).click();
  await page.getByRole("button", { name: "Start recall" }).click();
  await expect(dialog.getByLabel("Your answer (optional)")).toHaveValue("");
  await expect(
    dialog.getByText("Session-only practice", { exact: true }),
  ).toBeVisible();
  await page.goto("/dashboard");
  dialog = await start(page);
  await expect(dialog.getByLabel("Your answer (optional)")).toHaveValue("");
});

test("sign-out and an account change in another tab invalidate an open scratch session", async ({
  page,
  context,
}) => {
  const dialog = await start(page);
  await dialog
    .getByLabel("Your answer (optional)")
    .fill("ACCOUNT A PRIVATE ANSWER");
  const other = await context.newPage();
  await other.goto("/account");
  await other.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(other).toHaveURL(/\/$/);
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByText("ACCOUNT A PRIVATE ANSWER", { exact: true }),
  ).toHaveCount(0);
  await other.goto("/login");
  await other
    .getByLabel("Email address", { exact: true })
    .fill("other@example.test");
  await other.getByLabel("Password", { exact: true }).fill("Test-password-123");
  await other.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(other).toHaveURL(/\/dashboard$/);
  await page.bringToFront();
  await page.getByRole("button", { name: "Start recall" }).click();
  await expect(dialog.getByLabel("Your answer (optional)")).toHaveValue("");
  await expect(
    page.getByText("ACCOUNT A PRIVATE ANSWER", { exact: true }),
  ).toHaveCount(0);
  await other.close();
});

test("all-skipped sessions remain unassessed and a one-question assessment never creates DSA activity", async ({
  page,
}) => {
  const before = await cloudWorkspace(page);
  const dialog = await start(page, "subject=cn&item=core%3Acn%3Atcp-framing");
  await dialog.getByRole("button", { name: "Skip", exact: true }).click();
  await expect(
    dialog.getByRole("heading", { name: "Session summary" }),
  ).toBeVisible();
  await expect(
    dialog
      .locator(".core-recall-counts > div")
      .filter({ hasText: "Self-assessed" })
      .locator("dd"),
  ).toHaveText("0");
  await dialog.getByRole("button", { name: "Return to skipped" }).click();
  await dialog.getByRole("button", { name: "Reveal explanation" }).click();
  await dialog
    .getByRole("radio", { name: "Needs practice", exact: true })
    .check();
  await dialog.getByRole("button", { name: "Next question" }).click();
  await expect(
    dialog
      .locator(".core-recall-counts > div")
      .filter({ hasText: "Self-assessed" })
      .locator("dd"),
  ).toHaveText("1");
  await expect(
    dialog.getByRole("button", { name: "Return to skipped" }),
  ).toHaveCount(0);
  expect(await cloudWorkspace(page)).toEqual(before);
});

test("responsive recall uses a reserved footer, contained keyboard focus and accessible controls", async ({
  page,
}) => {
  test.setTimeout(240_000);
  await mkdir(".cache/core-cs-recall/after", { recursive: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 360, 390, 430, 768, 1024, 1280, 1440, 1600]) {
    await page.setViewportSize({ width, height: width <= 430 ? 740 : 1000 });
    const dialog = await start(
      page,
      "subject=oop&item=core%3Aoop%3Aoverriding-overloading",
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `.cache/core-cs-recall/after/think-${width}.png`,
    });
    await dialog.getByRole("button", { name: "Reveal explanation" }).click();
    await expect(
      dialog.getByRole("heading", { name: "Interview answer", exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: `.cache/core-cs-recall/after/compare-${width}.png`,
    });
    for (const control of await dialog
      .locator("button, .core-recall-ratings label")
      .all()) {
      if (!(await control.isVisible())) continue;
      const bounds = await control.boundingBox();
      expect(bounds).not.toBeNull();
      if (!bounds) continue;
      expect(bounds.width, `${width}: control width`).toBeGreaterThanOrEqual(
        44,
      );
      expect(bounds.height, `${width}: control height`).toBeGreaterThanOrEqual(
        44,
      );
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
    }
    const body = dialog.locator(".core-recall-body");
    await body.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    const last = await dialog
      .locator(".core-source-list li")
      .last()
      .boundingBox();
    const footer = await dialog.locator(".core-recall-footer").boundingBox();
    if (!last || !footer)
      throw Error("Expected scroll body and reserved footer");
    expect(last.y + last.height).toBeLessThanOrEqual(footer.y + 1);
    expect(footer.y + footer.height).toBeLessThanOrEqual(
      width <= 430 ? 740 : 1000,
    );
    if ([320, 390, 1600].includes(width))
      expect(
        (await new AxeBuilder({ page }).include('[role="dialog"]').analyze())
          .violations,
      ).toEqual([]);
    await body.evaluate((element) => {
      element.scrollTop = 0;
    });
    await dialog
      .getByRole("button", { name: "Close dialog", exact: true })
      .focus();
    await page.keyboard.press("Tab");
    expect(
      await dialog.evaluate((element) =>
        element.contains(document.activeElement),
      ),
    ).toBe(true);
    await page.keyboard.press("Shift+Tab");
    expect(
      await dialog.evaluate((element) =>
        element.contains(document.activeElement),
      ),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "Start recall" }),
    ).toBeFocused();
  }
  await page.setViewportSize({ width: 320, height: 568 });
  const dialog = await start(
    page,
    "subject=sql&item=core%3Asql%3Asalary-ranking",
  );
  await dialog.getByRole("button", { name: "Reveal explanation" }).click();
  await expect(
    dialog.getByRole("radio", { name: "Can explain", exact: true }),
  ).toBeVisible();
  await page.addStyleTag({
    content:
      ".core-recall-session p, .core-recall-session li { font-size: 1.25em; }",
  });
  expect(
    await dialog
      .locator(".core-recall-body")
      .evaluate((element) => element.clientHeight > 90),
  ).toBe(true);
  expect(
    await dialog.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true);
  await dialog.getByRole("radio", { name: "Can explain", exact: true }).check();
  await dialog.getByRole("button", { name: "Next question" }).click();
  await expect(
    dialog.getByRole("heading", { name: "Session summary" }),
  ).toBeVisible();
  await page.screenshot({
    path: ".cache/core-cs-recall/after/summary-short-scaled-320.png",
  });
});

test("a delayed public explanation cannot reveal an answer after its question was skipped", async ({
  page,
}) => {
  const dialog = await start(page);
  await page.waitForLoadState("networkidle");
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let intercepted = false;
  let delivered = false;
  await page.route("**/_next/static/chunks/**", async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (
      body.includes("core:os:process-thread") &&
      body.includes("shortAnswer")
    ) {
      intercepted = true;
      await gate;
      await route.fulfill({ response, body });
      delivered = true;
    } else await route.fulfill({ response, body });
  });
  await dialog
    .getByRole("button", { name: "Reveal explanation", exact: true })
    .click();
  await expect.poll(() => intercepted).toBe(true);
  await expect(
    dialog.getByRole("button", { name: "Loading explanation…" }),
  ).toBeDisabled();
  await dialog.getByRole("button", { name: "Skip", exact: true }).click();
  release();
  await expect.poll(() => delivered).toBe(true);
  await expect(
    dialog.getByRole("heading", {
      name: "Context switching and scheduling",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("heading", {
      name: "Interview answer",
      includeHidden: true,
    }),
  ).toHaveCount(0);
  await expect(dialog.getByRole("radio", { includeHidden: true })).toHaveCount(
    0,
  );
  await expect(
    dialog.getByText("0 of 5 self-assessed", { exact: true }),
  ).toBeVisible();
});

test("an explanation load failure does not accept a rating or fabricate completion", async ({
  page,
}) => {
  const before = await cloudWorkspace(page);
  const dialog = await start(page);
  await page.waitForLoadState("networkidle");
  await page.route("**/_next/static/chunks/**", async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (body.includes("core:os:process-thread") && body.includes("shortAnswer"))
      await route.abort("failed");
    else await route.fulfill({ response, body });
  });
  await dialog
    .getByRole("button", { name: "Reveal explanation", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText(
    "The explanation could not load",
  );
  await expect(
    dialog.getByRole("button", { name: "Retry reveal" }),
  ).toBeEnabled();
  await expect(dialog.getByRole("radio", { includeHidden: true })).toHaveCount(
    0,
  );
  await page.unroute("**/_next/static/chunks/**");
  await dialog.getByRole("button", { name: "Retry reveal" }).click();
  await expect(
    dialog.getByRole("heading", { name: "Interview answer", exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Next question" }),
  ).toBeDisabled();
  await dialog.getByRole("button", { name: "Skip", exact: true }).click();
  await expect(
    dialog.getByRole("heading", {
      name: "Context switching and scheduling",
      exact: true,
    }),
  ).toBeVisible();
  expect(await cloudWorkspace(page)).toEqual(before);
});
