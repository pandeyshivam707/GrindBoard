import { mkdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect, cloudWorkspace } from "./fixtures";

const os = "/core-cs/os/process-thread",
  dbms = "/core-cs/dbms/index-selection";
const save = (page: Page) =>
  page.getByRole("button", {
    name: "Save concept: Process versus thread",
    exact: true,
  });
const saved = (page: Page) =>
  page.getByRole("button", {
    name: "Remove saved concept: Process versus thread",
    exact: true,
  });
const rpc = "**/rest/v1/rpc/workspace_save_core_preference";
async function fresh(page: Page) {
  await page
    .getByRole("button", { name: "Switch workspace", exact: true })
    .last()
    .click();
  await page.getByRole("menuitemradio", { name: /^Fresh workspace/ }).click();
  await expect(save(page)).toBeEnabled();
}
async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Test-password-123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL("**/dashboard");
}
const demo = (page: Page) =>
  page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("grindboard:public-demo:v1")!).workspaces
        .demo,
  );

test("Demo bookmark persists after refresh/removal without changing any DSA history", async ({
  page,
}) => {
  await page.goto(os);
  const before = await demo(page),
    personalBefore = await cloudWorkspace(page);
  await save(page).click();
  await expect(saved(page)).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(saved(page)).toBeEnabled();
  await page.goto("/core-cs/saved");
  await expect(
    page.getByRole("navigation", { name: "Breadcrumb" }),
  ).toContainText("Saved");
  await expect(page.locator(".core-saved-list > li")).toHaveCount(1);
  await saved(page).click();
  await expect(
    page.getByRole("heading", { name: "A place for ideas to revisit" }),
  ).toBeVisible();
  const after = await demo(page);
  for (const key of [
    "events",
    "tasks",
    "revisions",
    "problemPreferences",
    "customProblems",
  ])
    expect(after[key]).toEqual(before[key]);
  expect(await cloudWorkspace(page)).toEqual(personalBefore);
  await page.reload();
  await expect(page.locator(".core-saved-list > li")).toHaveCount(0);
});

test("Needs practice, Saved filters and temporary recall assessments are independent", async ({
  page,
}) => {
  await page.goto(os);
  await save(page).click();
  await expect(saved(page)).toBeVisible();
  await page.goto(dbms);
  await page.getByRole("button", { name: /^Mark Needs practice:/ }).click();
  await expect(
    page.getByRole("button", { name: /^Remove Needs practice:/ }),
  ).toBeVisible();
  await page.goto("/core-cs/saved");
  await expect(page.locator(".core-saved-list > li")).toHaveCount(2);
  await page
    .getByRole("combobox", { name: "Subject", exact: true })
    .selectOption("dbms");
  await page
    .getByRole("combobox", { name: "Show", exact: true })
    .selectOption("practice");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/subject=dbms&status=practice/);
  await expect(page.locator(".core-saved-list > li")).toHaveCount(1);
  await page
    .getByRole("searchbox", { name: "Search saved concepts" })
    .fill("no matching topic");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(
    page.getByRole("heading", { name: "No matching concepts" }),
  ).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await page.goForward();
  await expect(page.getByRole("searchbox")).toHaveValue("no matching topic");
  await page.getByRole("link", { name: "Clear filters", exact: true }).click();
  const before = await demo(page);
  await page
    .locator(".core-saved-list > li")
    .filter({ hasText: "Process versus thread" })
    .getByRole("link", { name: "Practise recall" })
    .click();
  await page.getByRole("button", { name: "Start recall", exact: true }).click();
  const dialog = page.getByRole("dialog", {
    name: "Core CS recall",
    exact: true,
  });
  await dialog
    .getByRole("button", { name: "Reveal explanation", exact: true })
    .click();
  await dialog
    .getByRole("radio", { name: "Needs practice", exact: true })
    .check();
  await dialog
    .getByRole("button", { name: "Next question", exact: true })
    .click();
  await page.reload();
  expect(await demo(page)).toEqual(before);
});

test("unavailable editorial references are retained, never linked to invented articles and can be cleared", async ({
  page,
}) => {
  await page.goto(os);
  await page.evaluate(() => {
    const key = "grindboard:public-demo:v1",
      value = JSON.parse(localStorage.getItem(key)!);
    value.workspaces.demo.coreItemPreferences["core:os:retired-concept"] = {
      bookmarked: true,
      needsPractice: true,
    };
    localStorage.setItem(key, JSON.stringify(value));
  });
  await page.goto("/core-cs/saved");
  await page.reload();
  const row = page.locator(".core-saved-list > li");
  await expect(row).toContainText("Concept currently unavailable");
  await expect(row.getByRole("link")).toHaveCount(0);
  await row.getByRole("button", { name: /^Remove saved concept:/ }).click();
  await expect(
    row.getByRole("button", { name: /^Remove Needs practice:/ }),
  ).toBeEnabled();
  await row.getByRole("button", { name: /^Remove Needs practice:/ }).click();
  await expect(row).toHaveCount(0);
  expect(
    (await demo(page)).coreItemPreferences["core:os:retired-concept"],
  ).toEqual({ bookmarked: false, needsPractice: false });
});

test("personal bookmarks persist in a second browser context and survive A→B→A sign-ins without leaking to Demo", async ({
  page,
  browser,
}) => {
  await page.goto(os);
  await fresh(page);
  const before = await cloudWorkspace(page),
    demoBefore = await demo(page);
  await save(page).click();
  await expect(saved(page)).toBeEnabled();
  await page.reload();
  await expect(saved(page)).toBeEnabled();
  const other = await browser.newContext();
  const p2 = await other.newPage();
  try {
    await login(p2, "student@example.test");
    await p2.goto(os);
    await expect(saved(p2)).toBeEnabled();
    await p2.goto("/account");
    await p2.getByRole("button", { name: "Sign out", exact: true }).click();
    await p2.waitForURL("**/");
    await login(p2, "other@example.test");
    await p2.goto("/core-cs/saved");
    await expect(p2.locator(".core-saved-list > li")).toHaveCount(0);
    await p2.goto("/account");
    await p2.getByRole("button", { name: "Sign out", exact: true }).click();
    await p2.waitForURL("**/");
    await login(p2, "student@example.test");
    await p2.goto(os);
    await expect(saved(p2)).toBeEnabled();
  } finally {
    await other.close();
  }
  const after = await cloudWorkspace(page);
  expect(after.workspaces.fresh.events).toEqual(before.workspaces.fresh.events);
  expect(after.workspaces.fresh.revisions).toEqual(
    before.workspaces.fresh.revisions,
  );
  expect(await demo(page)).toEqual(demoBefore);
});

test("conflict and permission failures retain prior flags and require deliberate recovery", async ({
  page,
}) => {
  await page.goto(os);
  await fresh(page);
  for (const code of ["PT409", "42501"]) {
    let calls = 0;
    await page.route(rpc, (route) => {
      calls++;
      return route.fulfill({
        status: code === "PT409" ? 409 : 403,
        contentType: "application/json",
        body: JSON.stringify({ code }),
      });
    });
    await save(page).click();
    await expect(save(page)).toHaveAttribute("aria-pressed", "false");
    await expect(save(page)).toBeDisabled();
    await expect(page.locator(".core-preference-recovery")).toContainText(
      code === "PT409" ? "changed elsewhere" : "Permission denied",
    );
    expect(calls).toBe(1);
    await page.unroute(rpc);
    await page
      .getByRole("button", { name: "Refresh preferences", exact: true })
      .click();
    await expect(save(page)).toBeEnabled();
  }
});

test("offline preference saves remain unconfirmed until reconnect and refresh", async ({
  page,
  context,
}) => {
  await page.goto(os);
  await fresh(page);
  await context.setOffline(true);
  try {
    await save(page).click();
    await expect(save(page)).toBeDisabled();
    await expect(save(page)).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(".core-preference-recovery")).toContainText(
      "offline",
    );
  } finally {
    await context.setOffline(false);
  }
  await page
    .getByRole("button", { name: "Refresh preferences", exact: true })
    .click();
  await expect(save(page)).toBeEnabled();
});

test("a lost receipt after a real commit never appears saved before reconciliation; rapid clicks issue one request", async ({
  page,
}) => {
  await page.goto(os);
  await fresh(page);
  let calls = 0;
  await page.route(rpc, async (route) => {
    calls++;
    const response = await route.fetch();
    expect(response.ok()).toBe(true);
    await route.abort("failed");
  });
  await save(page).evaluate((button: HTMLButtonElement) => {
    button.click();
    button.click();
  });
  await expect(save(page)).toBeDisabled();
  await expect(page.locator(".core-preference-recovery")).toContainText(
    "could not be confirmed",
  );
  expect(calls).toBe(1);
  expect(
    (await cloudWorkspace(page)).workspaces.fresh.coreItemPreferences[
      "core:os:process-thread"
    ].bookmarked,
  ).toBe(true);
  await page.unroute(rpc);
  await page
    .getByRole("button", { name: "Refresh preferences", exact: true })
    .click();
  await expect(saved(page)).toBeEnabled();
});

test("pending Account A mutation cannot publish into Account B", async ({
  page,
  context,
}) => {
  await page.goto(os);
  await fresh(page);
  let release!: () => void, committed!: () => void;
  const held = new Promise<void>((done) => {
    release = done;
  });
  const reached = new Promise<void>((done) => {
    committed = done;
  });
  await page.route(rpc, async (route) => {
    const response = await route.fetch();
    committed();
    await held;
    try {
      await route.fulfill({ response });
    } catch {
      /* scope invalidation cancels A's response */
    }
  });
  await save(page).click();
  await reached;
  await expect(save(page)).toHaveAttribute("aria-pressed", "false");
  const other = await context.newPage();
  try {
    await other.goto("/account");
    await other.getByRole("button", { name: "Sign out", exact: true }).click();
    await other.waitForURL("**/");
    await login(other, "other@example.test");
    await expect(
      page.getByRole("button", { name: /^Other Student Personal/ }),
    ).toBeVisible();
    release();
    await page.unroute(rpc);
    await page.goto(os);
    await expect(save(page)).toBeEnabled();
    expect(
      (await cloudWorkspace(page, "00000000-0000-4000-8000-000000000002"))
        .workspaces.fresh.coreItemPreferences,
    ).toEqual({});
  } finally {
    release();
    await other.close();
  }
});

test("Demo quota failures retain old bytes and do not claim a durable bookmark", async ({
  page,
}) => {
  await page.goto(os);
  const before = await demo(page);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "grindboard:public-demo:v1")
        throw new DOMException("Quota exceeded", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await save(page).click();
  await expect(save(page)).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".core-preference-recovery")).toBeVisible();
  expect(await demo(page)).toEqual(before);
  await page.reload();
  await expect(save(page)).toBeEnabled();
});

test("missing migration fails safely instead of displaying a false empty personal list", async ({
  page,
}) => {
  await page.route("**/rest/v1/core_item_preferences?*", (route) =>
    route.fulfill({
      status: 404,
      contentType: "application/json",
      body: JSON.stringify({ code: "PGRST205" }),
    }),
  );
  await page.goto(os);
  await page
    .getByRole("button", { name: "Switch workspace", exact: true })
    .last()
    .click();
  await page.getByRole("menuitemradio", { name: /^Fresh workspace/ }).click();
  await page.goto("/core-cs/saved");
  // The existing shell fails closed before mounting personal pages when any
  // required collection is unavailable. Reuse that established recovery path.
  await expect(page.getByRole("alert").filter({ hasText: "Cloud workspace setup is incomplete" })).toContainText(
    "Phase 05B Core CS migrations",
  );
  await expect(
    page.getByRole("heading", { name: "A place for ideas to revisit" }),
  ).toHaveCount(0);
  await page.unroute("**/rest/v1/core_item_preferences?*");
  await page
    .getByRole("button", { name: "Retry / refresh workspace", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "A place for ideas to revisit" }),
  ).toBeVisible();
});

test("Saved, reader and subject controls remain accessible at all nine requested widths", async ({
  page,
}) => {
  test.setTimeout(150_000);
  await mkdir(".cache/core-cs-persistence", { recursive: true });
  await page.goto(os);
  await save(page).click();
  await expect(saved(page)).toBeEnabled();
  await page.goto(dbms);
  await page.getByRole("button", { name: /^Mark Needs practice:/ }).click();
  for (const width of [320, 360, 390, 430, 768, 1024, 1280, 1440, 1600]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const path of ["/core-cs/saved", os, "/core-cs/os"]) {
      await page.goto(path);
      await expect(
        page.locator(".core-preference-button").first(),
      ).toBeEnabled();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      const targets = await page
        .locator(".core-preference-button")
        .evaluateAll((buttons) =>
          buttons.every(
            (button) =>
              button.getBoundingClientRect().height >= 44 &&
              button.getBoundingClientRect().width >= 44,
          ),
        );
      expect(targets).toBe(true);
      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(axe.violations).toEqual([]);
      await page.screenshot({
        path: `.cache/core-cs-persistence/${path === os ? "reader" : path.endsWith("saved") ? "saved" : "subject"}-${width}.png`,
        fullPage: true,
      });
    }
  }
  await page.goto("/core-cs/saved");
  await page.getByRole("searchbox").focus();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("combobox", { name: "Subject", exact: true }),
  ).toBeFocused();
  await saved(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".core-saved-list > li")).toHaveCount(1);
});
