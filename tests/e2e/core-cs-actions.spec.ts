import type { Page } from "@playwright/test";
import { test, expect, cloudWorkspace, cloudNotes } from "./fixtures";

const lesson = "/core-cs/os/process-thread";
async function personal(page: Page) {
  await page.goto(lesson);
  await page
    .getByRole("button", { name: "Switch workspace", exact: true })
    .last()
    .click();
  await page.getByRole("menuitemradio", { name: /^Fresh workspace/ }).click();
  await expect(
    page.getByRole("button", { name: "Add study task", exact: true }),
  ).toBeEnabled();
}
async function login(page: Page, email = "student@example.test") {
  await page.goto("/login");
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Test-password-123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL("**/dashboard");
  await expect(page.getByTestId("solved-count")).toBeVisible();
}
async function taskForm(page: Page) {
  await page
    .getByRole("button", { name: "Add study task", exact: true })
    .click();
  return page.getByRole("dialog", {
    name: "One small step for today",
    exact: true,
  });
}
async function noteForm(page: Page) {
  await page
    .getByRole("button", { name: "Create study note", exact: true })
    .click();
  return page.getByRole("dialog", {
    name: "Create Markdown note",
    exact: true,
  });
}

test("Core task creation is deliberate, editable, persists in Demo and uses existing Dashboard editing", async ({
  page,
}) => {
  await page.goto(lesson);
  let dialog = await taskForm(page);
  await expect(dialog.getByLabel("Task name", { exact: true })).toHaveValue(
    "Revise Process versus thread",
  );
  await expect(dialog.getByLabel("Category", { exact: true })).toHaveValue(
    "Core CS",
  );
  await expect(dialog.getByLabel("Practice link (optional)")).toHaveValue(
    `${new URL(page.url()).origin}${lesson}`,
  );
  await expect(
    dialog.getByLabel("Link a catalog problem", { exact: false }),
  ).toHaveCount(0);
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.goto("/dashboard");
  await expect(
    page.getByRole("checkbox", {
      name: "Complete Revise Process versus thread",
      exact: true,
    }),
  ).toHaveCount(0);
  await page.goto(lesson);
  dialog = await taskForm(page);
  await dialog
    .getByLabel("Task name", { exact: true })
    .fill("Explain OS in my own words");
  await dialog.getByRole("button", { name: "Add task", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Study task added to this browser’s Demo workspace" }),
  ).toBeVisible();
  await page.reload();
  await page.goto("/dashboard");
  await expect(
    page.getByRole("checkbox", {
      name: "Complete Explain OS in my own words",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Explain OS in my own words Core CS",
      exact: true,
    })
    .click();
  const edit = page.getByRole("dialog", {
    name: "Edit your task",
    exact: true,
  });
  await expect(edit.getByLabel("Task name", { exact: true })).toHaveValue(
    "Explain OS in my own words",
  );
  await expect(edit.getByLabel("Category", { exact: true })).toHaveValue(
    "Core CS",
  );
  await edit.getByRole("button", { name: "Cancel", exact: true }).click();
  expect((await cloudWorkspace(page)).workspaces.fresh.tasks).toEqual([]);
});

test("confirmed personal Core tasks persist across browsers and completion adds only general study activity", async ({
  page,
  browser,
}) => {
  test.setTimeout(60000);
  await personal(page);
  const before = (await cloudWorkspace(page)).workspaces.fresh;
  const task = await taskForm(page);
  await task
    .getByLabel("Task name", { exact: true })
    .fill("Personal Core CS review");
  await task.getByRole("button", { name: "Add task", exact: true }).click();
  await expect(task).toHaveCount(0);
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Study task saved to your account" }),
  ).toBeVisible();
  const saved = (await cloudWorkspace(page)).workspaces.fresh;
  expect(saved.tasks).toHaveLength(1);
  expect(saved.tasks[0]).toMatchObject({
    category: "Core CS",
    problemId: null,
    completedOn: null,
  });
  expect(saved.events).toEqual(before.events);
  expect(saved.revisions).toEqual(before.revisions);
  await page.goto("/dashboard");
  const checkbox = page.getByRole("checkbox", {
    name: "Complete Personal Core CS review",
    exact: true,
  });
  // Controlled cloud checkbox changes only after the transaction receipt.
  await checkbox.click();
  await expect(checkbox).toBeChecked();
  await expect(page.getByTestId("solved-count")).toHaveText("0 / 370");
  await expect(
    page.getByTestId("weekly-goal-card").locator(".stat-number"),
  ).toHaveText(`0 / ${before.weeklyGoal}`);
  await page.reload();
  await expect(checkbox).toBeChecked();
  const after = (await cloudWorkspace(page)).workspaces.fresh;
  expect(after.events).toHaveLength(1);
  expect(after.events[0]).toMatchObject({
    kind: "task",
    problemId: null,
    label: "Personal Core CS review",
  });
  expect(after.revisions).toEqual(before.revisions);
  expect(after.weeklyGoal).toBe(before.weeklyGoal);
  const device = await browser.newContext({
    baseURL: new URL(page.url()).origin,
  });
  try {
    const second = await device.newPage();
    await login(second);
    await expect(
      second.getByRole("checkbox", {
        name: "Complete Personal Core CS review",
        exact: true,
      }),
    ).toBeChecked();
    await expect(second.getByTestId("solved-count")).toHaveText("0 / 370");
  } finally {
    await device.close();
  }
  const otherDevice = await browser.newContext({
    baseURL: new URL(page.url()).origin,
  });
  try {
    const other = await otherDevice.newPage();
    await login(other, "other@example.test");
    await expect(
      other.getByRole("checkbox", {
        name: "Complete Personal Core CS review",
        exact: true,
      }),
    ).toHaveCount(0);
  } finally {
    await otherDevice.close();
  }
  await page
    .getByRole("button", { name: "Switch workspace", exact: true })
    .last()
    .click();
  await page.getByRole("menuitemradio", { name: /^Demo workspace/ }).click();
  await expect(checkbox).toHaveCount(0);
});

test("a failed/uncertain Core task write keeps the editable draft and never announces success", async ({
  page,
}) => {
  await personal(page);
  await page.route("**/rest/v1/rpc/workspace_save_task", (route) =>
    route.abort("failed"),
  );
  const task = await taskForm(page);
  await task
    .getByLabel("Task name", { exact: true })
    .fill("Keep this task draft");
  await task.getByRole("button", { name: "Add task", exact: true }).click();
  await expect(task.getByRole("alert")).toContainText("could not be confirmed");
  await expect(task.getByLabel("Task name", { exact: true })).toHaveValue(
    "Keep this task draft",
  );
  await expect(
    page.getByText("Study task saved to your account.", { exact: true }),
  ).toHaveCount(0);
  expect((await cloudWorkspace(page)).workspaces.fresh.tasks).toEqual([]);
  await task.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.unroute("**/rest/v1/rpc/workspace_save_task");
  await page
    .getByRole("button", { name: "Refresh workspace tools", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Add study task", exact: true }),
  ).toBeEnabled();
});

test("a real stale Core task form preserves its draft when another browser changes the account", async ({
  page,
  browser,
}) => {
  test.setTimeout(60000);
  await personal(page);
  const task = await taskForm(page);
  await task
    .getByLabel("Task name", { exact: true })
    .fill("Stale Core task draft");
  const device = await browser.newContext({
    baseURL: new URL(page.url()).origin,
  });
  try {
    const other = await device.newPage();
    await login(other);
    await other
      .getByRole("button", { name: "Add your own task", exact: true })
      .click();
    const otherTask = other.getByRole("dialog", {
      name: "One small step for today",
    });
    await otherTask
      .getByLabel("Task name", { exact: true })
      .fill("Newer saved task");
    await otherTask
      .getByRole("button", { name: "Add task", exact: true })
      .click();
    await expect(otherTask).toHaveCount(0);
    await task.getByRole("button", { name: "Add task", exact: true }).click();
    await expect(task.getByRole("alert")).toContainText("changed");
    await expect(task.getByLabel("Task name", { exact: true })).toHaveValue(
      "Stale Core task draft",
    );
    expect(
      (await cloudWorkspace(page)).workspaces.fresh.tasks.map(
        (row) => row.title,
      ),
    ).toEqual(["Newer saved task"]);
  } finally {
    await device.close();
  }
});

test("Core note seeds remain editable general notes, cancel creates nothing, and Demo saving reaches the Focus Reader", async ({
  page,
}) => {
  await page.goto(lesson);
  let editor = await noteForm(page);
  await expect(editor.getByLabel("Note title", { exact: true })).toHaveValue(
    "Process versus thread — Study notes",
  );
  await expect(
    editor.getByLabel("Markdown source", { exact: true }),
  ).toHaveValue(new RegExp(`Source: \\[Core CS lesson\\]`));
  await expect(editor.locator(".note-linked-chips li")).toHaveCount(0);
  await expect(
    editor
      .getByRole("combobox", { name: "Link a problem", exact: true })
      .locator('option[value^="core:"]'),
  ).toHaveCount(0);
  await editor.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.goto("/notes");
  await expect(
    page.getByRole("link", {
      name: "Process versus thread — Study notes",
      exact: true,
    }),
  ).toHaveCount(0);
  await page.goto(lesson);
  editor = await noteForm(page);
  const original =
    "# My own OS explanation\n\nThreads share selected process resources.\n\n## Example\n\nMy own **reasoning**, not the lesson answer.\n";
  await editor
    .getByLabel("Note title", { exact: true })
    .fill("My OS reasoning");
  await editor.getByLabel("Markdown source", { exact: true }).fill(original);
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await expect(editor).toHaveCount(0);
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "saved in this browser’s demo workspace" }),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("link", { name: "Open Notes Library", exact: true })
    .click();
  await page
    .getByRole("link", { name: "My OS reasoning", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "My OS reasoning", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".note-problem-links")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Notes Library", exact: true }),
  ).toHaveAttribute("href", "/notes");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(page.getByLabel("Markdown source", { exact: true })).toHaveValue(
    original,
  );
  expect(await cloudNotes(page)).toEqual([]);
});

test("personal Core notes save original Markdown via the existing RPC and reopen in another browser without Core links", async ({
  page,
  browser,
}) => {
  test.setTimeout(60000);
  await personal(page);
  const before = await cloudWorkspace(page);
  const editor = await noteForm(page);
  const source =
    (await editor.getByLabel("Markdown source", { exact: true }).inputValue()) +
    "\nOriginal personal explanation: नमस्ते.\n";
  await editor
    .getByLabel("Note title", { exact: true })
    .fill("Personal Core notes");
  await editor.getByLabel("Markdown source", { exact: true }).fill(source);
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await expect(editor).toHaveCount(0);
  const notes = await cloudNotes(page);
  expect(notes).toHaveLength(1);
  expect(notes[0]).toMatchObject({
    title: "Personal Core notes",
    markdown: source,
    linkedProblemIds: [],
    workspace: "fresh",
    originalFilename: null,
  });
  expect(await cloudWorkspace(page)).toEqual(before);
  const device = await browser.newContext({
    baseURL: new URL(page.url()).origin,
  });
  try {
    const second = await device.newPage();
    await login(second);
    await second.goto("/notes");
    await second
      .getByRole("link", { name: "Personal Core notes", exact: true })
      .click();
    await expect(
      second.getByRole("link", { name: "Core CS lesson", exact: true }),
    ).toHaveAttribute("href", `${new URL(page.url()).origin}${lesson}`);
    await expect(second.locator(".note-problem-links")).toHaveCount(0);
    await second.getByRole("button", { name: "Edit", exact: true }).click();
    await expect(
      second.getByLabel("Markdown source", { exact: true }),
    ).toHaveValue(source);
  } finally {
    await device.close();
  }
});

test("failed Core note saves preserve the seed and edits until an explicit refreshed retry succeeds", async ({
  page,
}) => {
  await personal(page);
  await page.route("**/rest/v1/rpc/workspace_save_note", (route) =>
    route.abort("failed"),
  );
  const editor = await noteForm(page);
  const source =
    (await editor.getByLabel("Markdown source", { exact: true }).inputValue()) +
    "\nKeep my personal edits.\n";
  await editor.getByLabel("Markdown source", { exact: true }).fill(source);
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await expect(editor.getByRole("alert")).toContainText(
    "could not be confirmed",
  );
  await expect(
    editor.getByLabel("Markdown source", { exact: true }),
  ).toHaveValue(source);
  expect(await cloudNotes(page)).toEqual([]);
  await page.unroute("**/rest/v1/rpc/workspace_save_note");
  await editor
    .getByRole("button", { name: "Refresh and review saved version" })
    .click();
  await expect(
    editor.getByText(/No document with this ID is currently saved/),
  ).toBeVisible();
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await expect(editor).toHaveCount(0);
  expect((await cloudNotes(page))[0].markdown).toBe(source);
});

for (const kind of ["task", "note"] as const) {
  test(`a delayed Core ${kind} save cannot repopulate another account or its Demo workspace`, async ({
    page,
    context,
  }) => {
    test.setTimeout(60000);
    await personal(page);
    let release!: () => void, committed!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const reachedServer = new Promise<void>((resolve) => {
      committed = resolve;
    });
    await page.route(`**/rest/v1/rpc/workspace_save_${kind}`, async (route) => {
      const response = await route.fetch();
      committed();
      await held;
      try {
        await route.fulfill({ response });
      } catch {
        /* Account invalidation aborts A's request. */
      }
    });
    const editor =
      kind === "task" ? await taskForm(page) : await noteForm(page);
    await editor
      .getByLabel(kind === "task" ? "Task name" : "Note title", { exact: true })
      .fill(`Account A delayed Core ${kind}`);
    await editor
      .getByRole("button", {
        name: kind === "task" ? "Add task" : "Save Markdown note",
        exact: true,
      })
      .click();
    await reachedServer;
    const other = await context.newPage();
    try {
      await other.goto("/account");
      await other
        .getByRole("button", { name: "Sign out", exact: true })
        .click();
      await other.waitForURL("**/");
      await login(other, "other@example.test");
      await expect(
        page.getByRole("button", { name: /^Other Student Personal/ }),
      ).toBeVisible();
      release();
      await expect(editor).toHaveCount(0);
      await expect(
        page.getByText(new RegExp(`Account A delayed Core ${kind}`)),
      ).toHaveCount(0);
      expect(
        (await cloudWorkspace(page, "00000000-0000-4000-8000-000000000002"))
          .workspaces.fresh.tasks,
      ).toEqual([]);
      if (kind === "note") {
        const saved = (await cloudNotes(page)).find(
          (note) => note.title === "Account A delayed Core note",
        );
        expect(saved).toBeTruthy();
        await page.goto(`/notes/${saved!.id}`);
        await expect(
          page.getByRole("heading", {
            name: "Note not found in this workspace.",
          }),
        ).toBeVisible();
      } else
        expect(
          (await cloudWorkspace(page)).workspaces.fresh.tasks[0].title,
        ).toBe("Account A delayed Core task");
      await other
        .getByRole("button", { name: "Switch workspace", exact: true })
        .last()
        .click();
      await other
        .getByRole("menuitemradio", { name: /^Demo workspace/ })
        .click();
      await expect(
        other.getByText(new RegExp(`Account A delayed Core ${kind}`)),
      ).toHaveCount(0);
    } finally {
      release();
      await other.close();
    }
  });
}
