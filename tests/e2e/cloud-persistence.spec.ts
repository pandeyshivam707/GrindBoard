import { test, expect, cloudNotes, cloudWorkspace } from "./fixtures";
import type { Page } from "@playwright/test";

async function personal(page: Page, path = "/dashboard") {
  await page.goto(path);
  await page
    .getByRole("button", { name: "Switch workspace", exact: true })
    .last()
    .click();
  await page.getByRole("menuitemradio", { name: /^Fresh workspace/ }).click();
  await expect(page.locator(".cloud-persistence-status")).toBeVisible();
}
async function login(page: Page, email = "student@example.test") {
  await page.goto("/login");
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Test-password-123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL("**/dashboard");
  await expect(page.getByTestId("solved-count")).toBeVisible();
}
async function createNote(page: Page, title: string, source: string) {
  await page.getByRole("button", { name: "Create Note", exact: true }).click();
  const editor = page.getByRole("dialog", {
    name: "Create Markdown note",
    exact: true,
  });
  await editor.getByLabel("Note title", { exact: true }).fill(title);
  await editor
    .getByRole("textbox", { name: "Markdown source", exact: true })
    .fill(source);
  await editor
    .getByRole("combobox", { name: "Link a problem", exact: true })
    .selectOption("two-sum");
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await expect(editor).toHaveCount(0);
}

test("a second browser retrieves confirmed progress, custom questions, bookmarks, original notes and settings, while B and Demo stay isolated", async ({
  page,
  browser,
}) => {
  test.setTimeout(60000);
  await personal(page, "/problems");
  const row = page.locator(".problem-table tbody tr").filter({
    has: page.getByRole("button", { name: "Two Sum", exact: true }),
  });
  await row
    .getByRole("combobox", { name: "Status for Two Sum", exact: true })
    .selectOption("solved");
  await expect(row.getByRole("combobox")).toHaveValue("solved");
  await row
    .getByRole("button", { name: "Bookmark Two Sum", exact: true })
    .click();
  await expect(
    row.getByRole("button", {
      name: "Remove bookmark for Two Sum",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Add Problem", exact: true }).click();
  const question = page.getByRole("dialog", {
    name: "Add personal question",
    exact: true,
  });
  await question
    .getByLabel("Problem title", { exact: true })
    .fill("Cross-device practice");
  await question
    .getByRole("combobox", { name: "Topic", exact: true })
    .fill("Arrays");
  await question
    .getByRole("button", { name: "Add question", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Cross-device practice", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.goto("/notes");
  const source =
    "# Across devices\n\nOriginal **source**, $n^2$, and a code block.\n\n```ts\nconst n = 1;\n```\n";
  await createNote(page, "Across devices", source);
  const href = await page
    .getByRole("link", { name: "Across devices", exact: true })
    .getAttribute("href");
  await page.goto("/settings");
  await page.getByLabel("Weekly problem goal").fill("35");
  await page
    .getByRole("button", { name: "Save preferences", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Preferences applied");
  const device = await browser.newContext({
    baseURL: new URL(page.url()).origin,
    viewport: { width: 1600, height: 1000 },
  });
  const second = await device.newPage();
  try {
    await login(second);
    await expect(second.getByTestId("solved-count")).toHaveText("1 / 371");
    await expect(
      second.getByTestId("weekly-goal-card").locator(".stat-number"),
    ).toHaveText("1 / 35");
    await second.screenshot({
      path: ".cache/screenshots/cloud-dashboard-1600.png",
      fullPage: true,
    });
    await second.setViewportSize({ width: 390, height: 844 });
    expect(
      await second.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await second.screenshot({
      path: ".cache/screenshots/cloud-dashboard-390.png",
      fullPage: true,
    });
    await second.goto("/problems");
    await expect(
      second.getByRole("button", {
        name: "Remove bookmark for Two Sum",
        exact: true,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    await second
      .getByRole("button", { name: "My Questions 1", exact: true })
      .click();
    await expect(
      second.getByRole("button", {
        name: "Cross-device practice",
        exact: true,
      }),
    ).toBeVisible();
    await second.goto(href!);
    await expect(
      second.getByRole("heading", { name: "Across devices", exact: true }),
    ).toBeVisible();
    expect((await cloudNotes(page))[0].markdown).toBe(source);
    await second.goto("/dashboard");
    await second
      .getByRole("button", { name: "Switch workspace", exact: true })
      .last()
      .click();
    await second
      .getByRole("menuitemradio", { name: /^Demo workspace/ })
      .click();
    await expect(second.getByTestId("solved-count")).toHaveText("14 / 370");
  } finally {
    await device.close();
  }
  const otherDevice = await browser.newContext({
    baseURL: new URL(page.url()).origin,
  });
  const other = await otherDevice.newPage();
  try {
    await login(other, "other@example.test");
    await expect(other.getByTestId("solved-count")).toHaveText("0 / 370");
    await other.goto(href!);
    await expect(
      other.getByRole("heading", { name: "Note not found in this workspace." }),
    ).toBeVisible();
  } finally {
    await otherDevice.close();
  }
  expect((await cloudWorkspace(page)).workspaces.fresh.weeklyGoal).toBe(35);
});

test("a failed cloud note save keeps source and editor open, then an explicit retry saves only after confirmation", async ({
  page,
}) => {
  await personal(page, "/notes");
  await page.route("**/rest/v1/rpc/workspace_save_note", (route) =>
    route.abort("failed"),
  );
  await page.getByRole("button", { name: "Create Note", exact: true }).click();
  const editor = page.getByRole("dialog", {
    name: "Create Markdown note",
    exact: true,
  });
  await editor
    .getByLabel("Note title", { exact: true })
    .fill("Preserve my cloud draft");
  await editor
    .getByRole("textbox", { name: "Markdown source", exact: true })
    .fill("# Original draft\n\nDo not lose this text.");
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await expect(editor.getByRole("alert")).toContainText(
    "could not be confirmed",
  );
  await expect(
    editor.getByRole("textbox", { name: "Markdown source", exact: true }),
  ).toHaveValue("# Original draft\n\nDo not lose this text.");
  expect(await cloudNotes(page)).toHaveLength(0);
  await page.screenshot({
    path: ".cache/screenshots/cloud-note-save-failed-1600.png",
    fullPage: true,
  });
  await page.unroute("**/rest/v1/rpc/workspace_save_note");
  await editor
    .getByRole("button", {
      name: "Refresh and review saved version",
      exact: true,
    })
    .click();
  await expect(
    editor.getByText(/No document with this ID is currently saved/),
  ).toBeVisible();
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await expect(editor).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Preserve my cloud draft", exact: true }),
  ).toBeVisible();
  expect(await cloudNotes(page)).toHaveLength(1);
});

test("stale Markdown edits keep the draft and require review before overwriting a newer saved version", async ({
  page,
  browser,
}) => {
  test.setTimeout(60000);
  await personal(page, "/notes");
  await createNote(page, "Concurrent note", "# Initial source");
  await page
    .getByRole("button", { name: "Edit Concurrent note", exact: true })
    .click();
  const editor = page.getByRole("dialog", {
    name: "Edit Markdown note",
    exact: true,
  });
  await editor
    .getByRole("textbox", { name: "Markdown source", exact: true })
    .fill("# My retained draft");
  const device = await browser.newContext({
    baseURL: new URL(page.url()).origin,
  });
  const second = await device.newPage();
  try {
    await login(second);
    await second.goto("/notes");
    await second
      .getByRole("button", { name: "Edit Concurrent note", exact: true })
      .click();
    const otherEditor = second.getByRole("dialog", {
      name: "Edit Markdown note",
      exact: true,
    });
    await otherEditor
      .getByRole("textbox", { name: "Markdown source", exact: true })
      .fill("# Newer saved source");
    await otherEditor
      .getByRole("button", { name: "Save Markdown note", exact: true })
      .click();
    await expect(otherEditor).toHaveCount(0);
    await editor
      .getByRole("button", { name: "Save Markdown note", exact: true })
      .click();
    await expect(editor.getByRole("alert")).toContainText("changed elsewhere");
    await expect(
      editor.getByRole("textbox", { name: "Markdown source", exact: true }),
    ).toHaveValue("# My retained draft");
    expect((await cloudNotes(page))[0].markdown).toBe("# Newer saved source");
    await editor
      .getByRole("button", {
        name: "Refresh and review saved version",
        exact: true,
      })
      .click();
    await editor.getByText("Latest saved Markdown", { exact: true }).click();
    await expect(editor.locator("pre")).toHaveText("# Newer saved source");
    await page.screenshot({
      path: ".cache/screenshots/cloud-note-conflict-1600.png",
      fullPage: true,
    });
    await editor
      .getByRole("button", {
        name: "Use reviewed version for next save",
        exact: true,
      })
      .click();
    await editor
      .getByRole("button", { name: "Save Markdown note", exact: true })
      .click();
    await expect(editor).toHaveCount(0);
    expect((await cloudNotes(page))[0].markdown).toBe("# My retained draft");
  } finally {
    await device.close();
  }
});

test("a delayed A save response cannot repopulate B after sign-out and account switching", async ({
  page,
  context,
}) => {
  test.setTimeout(60000);
  await personal(page, "/notes");
  let release!: () => void, committed!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const reachedServer = new Promise<void>((resolve) => {
    committed = resolve;
  });
  await page.route("**/rest/v1/rpc/workspace_save_note", async (route) => {
    const response = await route.fetch();
    committed();
    await held;
    try {
      await route.fulfill({ response });
    } catch {
      /* The account switch aborts A's request. */
    }
  });
  await page.getByRole("button", { name: "Create Note", exact: true }).click();
  const editor = page.getByRole("dialog", {
    name: "Create Markdown note",
    exact: true,
  });
  await editor
    .getByLabel("Note title", { exact: true })
    .fill("Private A slow response");
  await editor
    .getByRole("textbox", { name: "Markdown source", exact: true })
    .fill("# Account A only");
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await reachedServer;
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
    await expect(
      page.getByRole("dialog", { name: "Create Markdown note", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Private A slow response", exact: true }),
    ).toHaveCount(0);
    const savedA = (await cloudNotes(page)).find(
      (n) => n.title === "Private A slow response",
    );
    expect(savedA).toBeTruthy();
    await page.goto(`/notes/${savedA!.id}`);
    await expect(
      page.getByRole("heading", { name: "Note not found in this workspace." }),
    ).toBeVisible();
  } finally {
    release();
    await other.close();
  }
});

test("signed-in Demo remains writable when the cloud database API is unavailable", async ({
  page,
}) => {
  await page.route("**/rest/v1/**", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        code: "unavailable",
        message: "Local test outage",
      }),
    }),
  );
  await page.goto("/settings");
  await page
    .getByLabel("Display name")
    .fill("Demo during outage");
  await page
    .getByRole("button", { name: "Save preferences", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Preferences applied");
  await page.goto("/dashboard");
  await expect(
    page.getByText(/, Demo during outage\. A little progress/),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Add your own task", exact: true })
    .click();
  const task = page.getByRole("dialog", {
    name: "One small step for today",
    exact: true,
  });
  await task
    .getByLabel("Task name", { exact: true })
    .fill("Offline Demo study");
  await task.getByRole("button", { name: "Add task", exact: true }).click();
  await expect(task).toHaveCount(0);
  await expect(
    page.getByRole("checkbox", {
      name: "Complete Offline Demo study",
      exact: true,
    }),
  ).toBeVisible();
});
