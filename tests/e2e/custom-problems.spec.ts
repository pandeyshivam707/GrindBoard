import { test, expect, cloudWorkspace } from "./fixtures";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function fresh(page: Page) {
  await page.goto("/problems");
  await page.getByRole("button", { name: "Switch workspace" }).last().click();
  await page.getByRole("menuitemradio", { name: /^Fresh workspace/ }).click();
}
async function add(
  page: Page,
  title = "Window balance",
  status = "not-started",
) {
  await page.getByRole("button", { name: "Add Problem", exact: true }).click();
  const dialog = page.getByRole("dialog", {
    name: "Add personal question",
    exact: true,
  });
  await dialog
    .getByRole("textbox", { name: "Problem title", exact: true })
    .fill(title);
  await dialog
    .getByRole("combobox", { name: "Topic", exact: true })
    .fill("Sliding Window");
  await dialog
    .getByRole("combobox", { name: "Difficulty", exact: true })
    .selectOption("Medium");
  await dialog
    .getByRole("textbox", { name: /Short description/ })
    .fill("Find the longest window under a personal constraint.");
  await dialog
    .getByRole("combobox", { name: "Initial progress", exact: true })
    .selectOption(status);
  await dialog
    .getByRole("textbox", { name: /Quick personal notes/ })
    .fill("Keep the invariant visible.");
  await dialog
    .getByRole("button", { name: "Add question", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: title, exact: true }),
  ).toBeVisible();
  const personal = (await cloudWorkspace(page)).workspaces.fresh.customProblems.find((p) => p.title === title);
  if (personal) return personal.id;
  return page.evaluate((title) => {
    const demo = JSON.parse(localStorage.getItem("grindboard:public-demo:v1")!);
    return demo.workspaces.demo.customProblems.find((p: { title: string; id: string }) => p.title === title).id as string;
  }, title);
}
async function studyNote(page: Page, title: string, alsoLink?: string) {
  await page
    .getByRole("button", { name: "Create Markdown note", exact: true })
    .click();
  const editor = page.getByRole("dialog", {
    name: "Create Markdown note",
    exact: true,
  });
  await editor.getByLabel("Note title", { exact: true }).fill(title);
  await editor
    .getByRole("textbox", { name: "Markdown source", exact: true })
    .fill(
      `# ${title}\n\n## The invariant\n\nKeep **original Markdown**.\n\n\`\`\`js\nconst seen = new Map();\n\`\`\`\n`,
    );
  if (alsoLink)
    await editor
      .getByRole("combobox", { name: "Link a problem", exact: true })
      .selectOption(alsoLink);
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await expect(editor).toHaveCount(0);
}
async function state(page: Page) {
  return cloudWorkspace(page);
}

test("a personal question is a valid Notes Library link, direct reader origin, search result and persistent progress record", async ({
  page,
}) => {
  await fresh(page);
  const id = await add(page, "Window balance", "solved");
  const original = (await state(page)).workspaces.fresh.customProblems[0];
  let details = page.getByRole("dialog", {
    name: "Window balance",
    exact: true,
  });
  await expect(
    details.getByLabel("Personal notes", { exact: true }),
  ).toHaveValue("Keep the invariant visible.");
  expect(
    await details.evaluate(
      (node) =>
        !!(
          node
            .querySelector(".problem-study-notes")!
            .compareDocumentPosition(
              node.querySelector(".problem-notes-form")!,
            ) & Node.DOCUMENT_POSITION_FOLLOWING
        ),
    ),
  ).toBe(true);
  await expect(details.getByRole("button", { name: /Download/i })).toHaveCount(
    0,
  );
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("heading", { name: "Problem library 371" }),
  ).toBeVisible();
  await page.goto("/notes");
  await page.getByRole("button", { name: "Create Note", exact: true }).click();
  const editor = page.getByRole("dialog", {
    name: "Create Markdown note",
    exact: true,
  });
  await editor
    .getByLabel("Note title", { exact: true })
    .fill("Window technique");
  const markdown =
    "# Window technique\n\nPreserve the original **approach**.\n";
  await editor
    .getByRole("textbox", { name: "Markdown source", exact: true })
    .fill(markdown);
  await editor
    .getByRole("combobox", { name: "Link a problem", exact: true })
    .selectOption(id);
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await expect(editor).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Window balance", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("link", { name: "Window balance", exact: true }),
  ).toBeVisible();
  await page.goto("/problems");
  await page
    .getByRole("textbox", { name: "Search problems", exact: true })
    .fill("Window balance");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("link", {
      name: "Read study notes for Window balance",
      exact: true,
    })
    .click();
  await expect(page.locator(".app-frame")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Window technique", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Download/i })).toHaveCount(0);
  await page.reload();
  await page
    .getByRole("link", { name: "Back to problem", exact: true })
    .click();
  details = page.getByRole("dialog", { name: "Window balance", exact: true });
  await expect(details).toBeVisible();
  await details
    .getByRole("button", { name: "Edit question", exact: true })
    .click();
  const edit = page.getByRole("dialog", {
    name: "Edit personal question",
    exact: true,
  });
  await edit
    .getByRole("textbox", { name: "Problem title", exact: true })
    .fill("Balanced window, revisited");
  await edit
    .getByRole("textbox", { name: /External practice URL/ })
    .fill("https://example.com/my-practice");
  await edit
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", {
      name: "Balanced window, revisited",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open practice problem", exact: true }),
  ).toHaveAttribute("href", "https://example.com/my-practice");
  const saved = (await state(page)).workspaces.fresh.customProblems[0];
  expect(saved.id).toBe(id);
  expect(saved.createdAt).toBe(original.createdAt);
  await page.keyboard.press("Escape");
  await page.goto("/notes");
  await page
    .getByRole("textbox", { name: "Search notes", exact: true })
    .fill("Balanced window, revisited");
  await expect(page.locator(".note-list-row")).toHaveCount(1);
  await expect(
    page.getByRole("link", { name: "Balanced window, revisited", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Control+k");
  await page
    .getByRole("combobox", { name: "Global search", exact: true })
    .fill("Balanced window, revisited");
  await page
    .getByRole("option", { name: /Balanced window, revisited/ })
    .click();
  await expect(
    page.getByRole("dialog", {
      name: "Balanced window, revisited",
      exact: true,
    }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.goto("/dashboard");
  await expect(page.getByTestId("solved-count")).toHaveText("1 / 371");
  await expect(
    page.getByText("Curated 0 / 370 · Personal 1 / 1", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("solved-count")).toHaveText("1 / 371");
});

test("single and multiple study-note shortcuts stay synchronized through linking, deletion and keyboard selection", async ({
  page,
}) => {
  await fresh(page);
  const id = await add(page, "My graph variant");
  await studyNote(page, "Approach one");
  await studyNote(page, "Approach two");
  await page.keyboard.press("Escape");
  await page
    .getByRole("textbox", { name: "Search problems", exact: true })
    .fill("My graph variant");
  const reader = page.getByRole("button", {
    name: "Read study notes for My graph variant",
    exact: true,
  });
  await reader.focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("menu", {
    name: "Read study notes for My graph variant",
    exact: true,
  });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem")).toHaveCount(2);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator(".app-frame")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    /Approach (one|two)/,
  );
  await page
    .getByRole("link", { name: "Back to problem", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Unlink Approach one", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Unlink study note?", exact: true })
    .getByRole("button", { name: "Unlink note", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Unlink study note?", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator(".attached-notes li")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("textbox", { name: "Search problems", exact: true })
    .fill("My graph variant");
  await expect(
    page.getByRole("link", {
      name: "Read study notes for My graph variant",
      exact: true,
    }),
  ).toBeVisible();
  await page.goto("/notes");
  await page
    .getByRole("button", { name: "Delete Approach two", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Delete Markdown note?", exact: true })
    .getByRole("button", { name: "Delete note", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Delete Markdown note?", exact: true }),
  ).toHaveCount(0);
  await page.goto("/problems");
  await page
    .getByRole("textbox", { name: "Search problems", exact: true })
    .fill("My graph variant");
  await expect(
    page.getByRole("link", { name: /Read study notes/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /Read study notes/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: "Notes for My graph variant",
      exact: true,
    }),
  ).toBeVisible();
  await page.goto(`/problems?problem=${encodeURIComponent(id)}`);
  await expect(page.getByLabel("Personal notes", { exact: true })).toHaveValue(
    "Keep the invariant visible.",
  );
});

test("custom questions, note indicators and direct note URLs stay isolated between Fresh and Demo", async ({
  page,
}) => {
  await fresh(page);
  await add(page, "Only in Fresh");
  await studyNote(page, "Only Fresh document");
  const noteURL = await page
    .getByRole("link", { name: "Open in Focus Mode" })
    .getAttribute("href");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Switch workspace" }).last().click();
  await page.getByRole("menuitemradio", { name: /^Demo workspace/ }).click();
  await expect(
    page.getByRole("button", { name: "My Questions 0", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Read study notes/ }),
  ).toHaveCount(0);
  await page.goto(noteURL!);
  await expect(
    page.getByRole("heading", { name: "Note not found in this workspace." }),
  ).toBeVisible();
  await page.goto("/notes");
  await expect(page.locator(".note-list-row")).toHaveCount(0);
  await page.getByRole("button", { name: "Switch workspace" }).last().click();
  await page.getByRole("menuitemradio", { name: /^Fresh workspace/ }).click();
  await expect(page.locator(".note-list-row")).toHaveCount(1);
});

test("custom task undo, archiving and due reviews preserve history and honest denominators", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-10-29T09:00:00Z") });
  await fresh(page);
  const id = await add(page, "Archived interval practice");
  await studyNote(page, "Interval explanation");
  await page.keyboard.press("Escape");
  await page.goto("/dashboard");
  await page
    .getByRole("button", { name: "Add your own task", exact: true })
    .click();
  const task = page.getByRole("dialog", {
    name: "One small step for today",
    exact: true,
  });
  await task.getByLabel(/Link a catalog problem/).selectOption(id);
  await task.getByRole("button", { name: "Add task", exact: true }).click();
  await page
    .getByRole("checkbox", {
      name: "Complete Archived interval practice",
      exact: true,
    })
    .click();
  await expect(page.getByTestId("solved-count")).toHaveText("1 / 371");
  await page
    .getByRole("checkbox", {
      name: "Complete Archived interval practice",
      exact: true,
    })
    .click();
  await expect(page.getByTestId("solved-count")).toHaveText("0 / 371");
  await page
    .getByRole("checkbox", {
      name: "Complete Archived interval practice",
      exact: true,
    })
    .click();
  await expect(page.getByTestId("solved-count")).toHaveText("1 / 371");
  const before = (await state(page)).workspaces.fresh;
  await page.goto(`/problems?problem=${encodeURIComponent(id)}`);
  await page
    .getByRole("button", { name: "Archive question", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Archive personal question?", exact: true })
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  expect((await state(page)).workspaces.fresh.customProblems[0].archived).toBe(
    false,
  );
  await page
    .getByRole("button", { name: "Archive question", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Archive personal question?", exact: true })
    .getByRole("button", { name: "Archive question", exact: true })
    .click();
  const after = (await state(page)).workspaces.fresh;
  expect(after.events).toEqual(before.events);
  expect(after.tasks).toEqual(before.tasks);
  expect(after.revisions).toEqual(before.revisions);
  expect(after.problemPreferences).toEqual(before.problemPreferences);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Archived 1", exact: true }).click();
  await expect(page.locator(".problem-table tbody tr")).toHaveCount(1);
  await page.goto("/notes");
  await expect(
    page.getByRole("link", {
      name: "Archived interval practice (archived)",
      exact: true,
    }),
  ).toBeVisible();
  await page.clock.setSystemTime(new Date("2026-10-30T09:00:00Z"));
  await page.goto("/dashboard");
  await page.reload();
  await expect(page.getByTestId("solved-count")).toHaveText("1 / 371");
  await page
    .getByRole("button", {
      name: "Review Archived interval practice",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "I reviewed this", exact: true })
    .click();
  await expect(page.locator(".review-notice")).toContainText("review recorded");
  expect((await state(page)).workspaces.fresh.revisions[0].nextReviewOn).toBe(
    "2026-11-02",
  );
  await page.goto(`/problems?problem=${encodeURIComponent(id)}`);
  await page
    .getByRole("button", { name: "Restore question", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Restore personal question?", exact: true })
    .getByRole("button", { name: "Restore question", exact: true })
    .click();
  await expect(page.getByRole("dialog", { name: "Restore personal question?", exact: true })).toHaveCount(0);
  expect((await state(page)).workspaces.fresh.customProblems[0]).toMatchObject({
    id,
    archived: false,
  });
});

test("custom form rejects unsafe URLs and keeps the curated catalog read-only", async ({
  page,
}) => {
  await fresh(page);
  await page.getByRole("button", { name: "Add Problem", exact: true }).click();
  const dialog = page.getByRole("dialog", {
    name: "Add personal question",
    exact: true,
  });
  await dialog
    .getByRole("textbox", { name: "Problem title", exact: true })
    .fill("Unsafe URL test");
  await dialog
    .getByRole("combobox", { name: "Topic", exact: true })
    .fill("A custom topic");
  await dialog
    .getByRole("textbox", { name: /External practice URL/ })
    .fill("javascript:alert(1)");
  await dialog
    .getByRole("button", { name: "Add question", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText("http:// or https://");
  expect((await state(page)).workspaces.fresh.customProblems).toHaveLength(0);
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.goto("/problems?problem=two-sum");
  await expect(
    page.getByRole("button", { name: "Edit question", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Archive question", exact: true }),
  ).toHaveCount(0);
});

test("mobile card actions reach Focus Mode without horizontal scrolling or opening details", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fresh(page);
  await add(page, "Mobile window practice");
  await studyNote(page, "Mobile study note");
  await page.keyboard.press("Escape");
  // Phase 04.1 removes the wide-table swipe requirement. Assert the stronger
  // behavior, not the obsolete hint, while retaining the actual reader journey.
  const results = page.getByRole("region", { name: "Problem results", exact: true });
  expect(await results.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  const shortcut = page.getByRole("link", {
    name: "Read study notes for Mobile window practice",
    exact: true,
  });
  await shortcut.scrollIntoViewIfNeeded();
  await expect(shortcut).toBeVisible();
  const actionBounds = (await shortcut.boundingBox())!;
  expect(actionBounds.x).toBeGreaterThanOrEqual(0);
  expect(actionBounds.x + actionBounds.width).toBeLessThanOrEqual(390);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await shortcut.click();
  await expect(page.locator(".app-frame")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Mobile study note", exact: true }),
  ).toBeVisible();
});

test("updated banner, direct readers, personal views and dialogs are responsive and accessible", async ({
  page,
}) => {
  await page.goto("/problems");
  await add(page, "Window constraints lab");
  await studyNote(page, "Window pattern notes", "two-sum");
  await page.keyboard.press("Escape");
  await add(page, "Coin change with limits");
  await page.keyboard.press("Escape");
  const axe = async () =>
    (await new AxeBuilder({ page }).analyze()).violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => ({
        target: n.target,
        issue: n.failureSummary,
      })),
    }));
  await page
    .getByRole("button", { name: "Reset filters", exact: true })
    .click();
  for (const width of [1600, 1440, 1280, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `.cache/screenshots/problems-refined-${width}.png`,
      fullPage: true,
    });
  }
  expect(await axe()).toEqual([]);
  await page.setViewportSize({ width: 1600, height: 1000 });
  expect(await axe()).toEqual([]);
  expect(
    await page
      .locator(".problems-banner")
      .evaluate((node) => node.getBoundingClientRect().height),
  ).toBeLessThan(185);
  await expect(
    page.getByRole("link", {
      name: "Read study notes for Two Sum",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "My Questions 2", exact: true })
    .click();
  await page.screenshot({
    path: ".cache/screenshots/my-questions-1600.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Add Problem", exact: true }).click();
  expect(await axe()).toEqual([]);
  await page.screenshot({
    path: ".cache/screenshots/custom-problem-form-1600.png",
  });
  await page.setViewportSize({ width: 390, height: 1000 });
  await expect(
    page
      .getByRole("dialog", { name: "Add personal question", exact: true })
      .getByRole("button", { name: "Add question", exact: true }),
  ).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(await axe()).toEqual([]);
  await page.screenshot({
    path: ".cache/screenshots/custom-problem-form-390.png",
  });
  await page
    .getByRole("dialog", { name: "Add personal question", exact: true })
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/problems?problem=two-sum");
  await page
    .getByRole("heading", { name: "Study notes", exact: true })
    .scrollIntoViewIfNeeded();
  expect(await axe()).toEqual([]);
  await page.screenshot({
    path: ".cache/screenshots/problem-notes-order-1600.png",
  });
});
