import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const SOURCE =
  '# Hash maps, without the guesswork\r\n\r\nA **working explanation**, with *trade-offs* worth revisiting.\r\n\r\n## The core idea\r\n\r\n- Track what you have already seen.\r\n- [x] Write down the invariant.\r\n- [ ] Revisit the edge cases.\r\n\r\n> Make the lookup explicit before writing the loop.\r\n\r\n## A small implementation\r\n\r\n```javascript\r\nconst seen = new Map();\r\nconst answer = 42;\r\n```\r\n\r\n### Complexity\r\n\r\n| Approach | Time | Extra space |\r\n| --- | --- | --- |\r\n| Hash map | O(n) | O(n) |\r\n\r\nExpected work: $O(n)$, with $n \\geq 1$.\r\n\r\n---\r\n\r\n[Reference](https://example.com/reference)\r\n\r\n![standalone image](./missing.png)\r\n\r\n<script>window.markdownExecuted = true</script>\r\n\r\n[Unsafe link](javascript:alert%281%29)\r\n\r\n<img src="https://example.com/tracker" onerror="window.markdownExecuted = true">\r\n';

async function fresh(page: Page) {
  await page.goto("/notes");
  await page.getByRole("button", { name: "Switch workspace" }).last().click();
  await page.getByRole("menuitemradio", { name: /^Fresh workspace/ }).click();
}
async function create(
  page: Page,
  title: string,
  source = "## An idea\n\nKeep the invariant visible.",
) {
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
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await expect(editor).toHaveCount(0);
}
async function pickFile(
  page: Page,
  name = "hash-maps.md",
  source: string | Buffer = SOURCE,
  mimeType = "text/markdown",
) {
  await page
    .getByTestId("markdown-file-input")
    .setInputFiles({ name, mimeType, buffer: Buffer.from(source) });
}

test("import previews can be cancelled; repeated filenames stay separate; original Markdown is preserved without downloads", async ({
  page,
}) => {
  await fresh(page);
  await pickFile(page);
  const editor = page.getByRole("dialog", {
    name: "Import Markdown",
    exact: true,
  });
  await expect(
    editor.getByRole("heading", { name: "The core idea" }),
  ).toBeVisible();
  await expect(editor.getByLabel("Note title", { exact: true })).toHaveValue(
    "Hash maps, without the guesswork",
  );
  await editor.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.locator(".note-list-row")).toHaveCount(0);
  for (let index = 0; index < 2; index++) {
    await pickFile(page);
    await editor
      .getByLabel("Note title", { exact: true })
      .fill(`Hash maps ${index + 1}`);
    await editor
      .getByRole("button", { name: "Import note", exact: true })
      .click();
    await expect(editor).toHaveCount(0);
  }
  await expect(page.locator(".note-list-row")).toHaveCount(2);
  await expect(page.getByRole("button", { name: /Download/i })).toHaveCount(0);
  const sources = await page.evaluate(
    () =>
      new Promise<string[]>((resolve, reject) => {
        const open = indexedDB.open(
          "grindboard:account:00000000-0000-4000-8000-000000000001:markdown-notes",
          1,
        );
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction("documents", "readonly");
          const rows = tx
            .objectStore("documents")
            .index("workspace")
            .getAll("fresh");
          rows.onsuccess = () =>
            resolve(
              rows.result.map((note: { markdown: string }) => note.markdown),
            );
          tx.oncomplete = () => db.close();
          tx.onerror = () => reject(tx.error);
        };
        open.onerror = () => reject(open.error);
      }),
  );
  expect(sources).toEqual([SOURCE, SOURCE]);
  await page.reload();
  await expect(page.locator(".note-list-row")).toHaveCount(2);
});

test("problem-linked imports open a safe shell-free reader, refresh, and return without changing quick notes or progress", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 1600, height: 1000 });
  await fresh(page);
  await page.goto("/problems?problem=two-sum");
  const problem = page.getByRole("dialog", { name: "Two Sum", exact: true });
  await problem
    .getByLabel("Personal notes", { exact: true })
    .fill("My existing plain-text approach.");
  await problem.getByRole("button", { name: "Save note", exact: true }).click();
  await expect(problem).toHaveCount(0);
  await expect(page.locator(".problem-save-feedback")).toContainText(
    "Personal notes saved for Two Sum",
  );
  await page
    .getByRole("button", { name: "Notes for Two Sum", exact: true })
    .click();
  await problem
    .getByRole("combobox", { name: "Progress status" })
    .selectOption("solved");
  await expect(problem.getByRole("link", { name: "Source topic" })).toHaveCount(
    0,
  );
  await expect(
    problem.getByRole("link", { name: "Practice on LeetCode" }),
  ).toHaveAttribute("href", "https://leetcode.com/problems/two-sum/");
  const before = await page.evaluate(
    () =>
      JSON.parse(
        localStorage.getItem(
          "grindboard:account:00000000-0000-4000-8000-000000000001:workspace:v1",
        )!,
      ).workspaces.fresh,
  );
  await pickFile(page);
  await page
    .getByRole("dialog", { name: "Import Markdown", exact: true })
    .getByRole("button", { name: "Import note", exact: true })
    .click();
  await expect(
    problem.getByText(/saved in this browser’s fresh workspace/),
  ).toBeVisible();
  await problem.locator(".problem-study-notes").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: ".cache/screenshots/problem-details-study-notes.png",
    fullPage: false,
  });
  await problem.getByRole("link", { name: "Open in Focus Mode" }).click();
  await expect(page).toHaveURL(/\/notes\/[a-f0-9-]+\?from=two-sum$/);
  await expect(page.locator(".app-frame")).toHaveCount(0);
  await expect(
    page.getByRole("navigation", { name: "Main navigation" }),
  ).toHaveCount(0);
  await expect(page.locator(".markdown-body table")).toHaveCount(1);
  await expect(
    page.locator(".markdown-body .hljs-keyword").first(),
  ).toBeVisible();
  await expect(page.locator(".katex").first()).toBeVisible();
  expect(
    await page.evaluate(() => Reflect.get(window, "markdownExecuted")),
  ).toBeUndefined();
  await expect(
    page.locator("article script, article img, article a[href^='javascript:']"),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Copy code", exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "const seen = new Map();\nconst answer = 42;\n",
  );
  await page.locator(".reader-toc summary").click();
  await page
    .getByRole("navigation", { name: "Table of contents" })
    .getByRole("link", { name: "Complexity", exact: true })
    .click();
  await expect(page).toHaveURL(/#note-complexity$/);
  await page.reload();
  await expect(page).toHaveTitle(
    "Hash maps, without the guesswork · Grindboard",
  );
  await expect(page.locator(".markdown-body table")).toHaveCount(1);
  await page
    .getByRole("link", { name: "Back to problem", exact: true })
    .click();
  await expect(problem).toBeVisible();
  await expect(
    problem.getByLabel("Personal notes", { exact: true }),
  ).toHaveValue("My existing plain-text approach.");
  const after = await page.evaluate(
    () =>
      JSON.parse(
        localStorage.getItem(
          "grindboard:account:00000000-0000-4000-8000-000000000001:workspace:v1",
        )!,
      ).workspaces.fresh,
  );
  expect(after).toEqual(before);
  await page.keyboard.press("Escape");
  await page.goto("/dashboard");
  await expect(page.getByTestId("solved-count")).toHaveText("1 / 370");
});

test("create, edit, search, sorting, shared problem links, confirmed unlink and delete work", async ({
  page,
}) => {
  await fresh(page);
  await create(page, "Z — General idea");
  await create(page, "A — Map pattern");
  await page
    .getByRole("button", { name: "Edit A — Map pattern", exact: true })
    .click();
  const editor = page.getByRole("dialog", {
    name: "Edit Markdown note",
    exact: true,
  });
  await editor
    .getByRole("combobox", { name: "Link a problem", exact: true })
    .selectOption("two-sum");
  await editor
    .getByRole("combobox", { name: "Link a problem", exact: true })
    .selectOption("contains-duplicate");
  await editor
    .getByRole("textbox", { name: "Markdown source", exact: true })
    .fill("# My pattern\n\n**Look up** before you insert.");
  await editor.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(
    editor.getByRole("heading", { name: "My pattern", exact: true }),
  ).toBeVisible();
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Sort notes", exact: true })
    .selectOption("title");
  await expect(page.locator(".note-row-copy h3").first()).toHaveText(
    "A — Map pattern",
  );
  await page
    .getByRole("textbox", { name: "Search notes", exact: true })
    .fill("contains duplicate");
  await expect(page.locator(".note-list-row")).toHaveCount(1);
  await page
    .getByRole("link", {
      name: "Open A — Map pattern in Focus Mode",
      exact: true,
    })
    .click();
  await expect(page.locator(".markdown-body strong")).toHaveText("Look up");
  const readerURL = page.url();
  await page.goBack();
  await expect(page).toHaveURL(/\/notes$/);
  await page.goForward();
  await expect(page).toHaveURL(readerURL);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await editor
    .getByLabel("Note title", { exact: true })
    .fill("Updated map pattern");
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await expect(page).toHaveTitle("Updated map pattern · Grindboard");
  await page.getByRole("link", { name: "Notes Library", exact: true }).click();
  await page.goto("/problems?problem=two-sum");
  await page
    .getByRole("button", { name: "Unlink Updated map pattern", exact: true })
    .click();
  const unlink = page.getByRole("dialog", {
    name: "Unlink study note?",
    exact: true,
  });
  await unlink.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.locator(".attached-notes li")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Unlink Updated map pattern", exact: true })
    .click();
  await unlink
    .getByRole("button", { name: "Unlink note", exact: true })
    .click();
  await expect(page.locator(".attached-notes li")).toHaveCount(0);
  await page.goto("/problems?problem=contains-duplicate");
  await expect(page.locator(".attached-notes li")).toHaveCount(1);
  await page.goto("/notes");
  await expect(page.locator(".note-list-row")).toHaveCount(2);
  await page
    .getByRole("button", { name: "Delete Updated map pattern", exact: true })
    .click();
  const deleting = page.getByRole("dialog", {
    name: "Delete Markdown note?",
    exact: true,
  });
  await deleting.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.locator(".note-list-row")).toHaveCount(2);
  await page
    .getByRole("button", { name: "Delete Updated map pattern", exact: true })
    .click();
  await deleting
    .getByRole("button", { name: "Delete note", exact: true })
    .click();
  await expect(page.locator(".note-list-row")).toHaveCount(1);
  await page.goto(readerURL);
  await expect(
    page.getByRole("heading", { name: "Note not found in this workspace." }),
  ).toBeVisible();
});

test("invalid imports and quota failures keep drafts without reporting a successful save", async ({
  page,
}) => {
  await fresh(page);
  for (const [filename, content, mime] of [
    ["wrong.txt", "text", "text/plain"],
    ["empty.md", "", "text/markdown"],
    ["large.md", "a".repeat(512 * 1024 + 1), "text/markdown"],
    ["binary.md", Buffer.from([0, 1, 2]), "text/markdown"],
  ] as const) {
    await pickFile(page, filename, content, mime);
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    Object.defineProperty(window, "restoreNotesPut", {
      value: () => {
        IDBObjectStore.prototype.put = original;
      },
    });
    IDBObjectStore.prototype.put = function () {
      throw new DOMException("Quota full", "QuotaExceededError");
    };
  });
  await page.getByRole("button", { name: "Create Note", exact: true }).click();
  const editor = page.getByRole("dialog", {
    name: "Create Markdown note",
    exact: true,
  });
  await editor.getByLabel("Note title", { exact: true }).fill("Keep my draft");
  await editor
    .getByRole("textbox", { name: "Markdown source", exact: true })
    .fill("My original Markdown is still here.");
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await expect(editor.getByRole("alert")).toContainText("not saved");
  await expect(
    editor.getByRole("textbox", { name: "Markdown source", exact: true }),
  ).toHaveValue("My original Markdown is still here.");
  await expect(page.locator(".note-list-row")).toHaveCount(0);
  await page.evaluate(() => {
    const restore = Reflect.get(window, "restoreNotesPut");
    if (typeof restore === "function") restore();
  });
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await expect(editor).toHaveCount(0);
  await expect(page.locator(".note-list-row")).toHaveCount(1);
});

test("workspace isolation and confirmed reset include only the selected workspace’s documents", async ({
  page,
}) => {
  await fresh(page);
  await create(page, "Fresh document");
  await page.getByRole("button", { name: "Switch workspace" }).last().click();
  await page.getByRole("menuitemradio", { name: /^Demo workspace/ }).click();
  await expect(page.locator(".note-list-row")).toHaveCount(0);
  await create(page, "Demo document");
  await page.goto("/settings");
  await page
    .getByRole("button", { name: "Reset demo workspace", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Keep my workspace", exact: true })
    .click();
  await page.goto("/notes");
  await expect(page.locator(".note-list-row")).toHaveCount(1);
  await page.goto("/settings");
  await page
    .getByRole("button", { name: "Reset demo workspace", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Yes, reset demo workspace", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/notes");
  await expect(page.locator(".note-list-row")).toHaveCount(0);
  await page.getByRole("button", { name: "Switch workspace" }).last().click();
  await page.getByRole("menuitemradio", { name: /^Fresh workspace/ }).click();
  await expect(page.locator(".note-list-row")).toHaveCount(1);
  await expect(
    page.getByRole("link", { name: "Fresh document", exact: true }),
  ).toBeVisible();
});

test("unavailable IndexedDB is explicit and never clears existing progress", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "indexedDB", {
      get() {
        throw new DOMException("Denied", "SecurityError");
      },
    }),
  );
  await fresh(page);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "unavailable",
  );
  await page.getByRole("button", { name: "Create Note", exact: true }).click();
  const editor = page.getByRole("dialog", {
    name: "Create Markdown note",
    exact: true,
  });
  await editor.getByLabel("Note title", { exact: true }).fill("Not persisted");
  await editor
    .getByRole("textbox", { name: "Markdown source", exact: true })
    .fill("Keep my unsaved source.");
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  // The editor must remain open with the draft, rather than claiming success.
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "unavailable",
  );
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  await page.goto("/settings");
  await page.getByLabel("Display name").fill("Keep this setting");
  await page
    .getByRole("button", { name: "Save preferences", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Reset fresh workspace", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Yes, reset fresh workspace", exact: true })
    .click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "Workspace was not reset",
  );
  await page
    .getByRole("button", { name: "Keep my workspace", exact: true })
    .click();
  await expect(page.getByLabel("Display name")).toHaveValue(
    "Keep this setting",
  );
  await page.goto("/dashboard");
  await expect(page.getByTestId("solved-count")).toHaveText("0 / 370");
});

test("notes and Focus Mode are accessible, responsive and quiet at every requested width", async ({
  page,
}) => {
  await page.goto("/notes");
  const wide =
    SOURCE +
    "\n\n## Longer lines\n\n```python\nmessage = '" +
    "readable-".repeat(40) +
    "'\n```\n\n## A wider table\n\n| One | Two | Three | Four | Five | Six | Seven | Eight |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n| Pattern | Invariant | Example | Bound | Trade-off | Input | Output | Edge case |\n";
  await pickFile(page, "hash-maps.md", wide);
  await page
    .getByRole("dialog", { name: "Import Markdown", exact: true })
    .getByRole("button", { name: "Import note", exact: true })
    .click();
  await create(
    page,
    "Binary search: keep the boundary honest",
    "# Boundary notes\n\nA checklist for choosing inclusive and exclusive bounds.",
  );
  const axe = async () =>
    (await new AxeBuilder({ page }).analyze()).violations.map((v) => ({
      id: v.id,
      targets: v.nodes.map((n) => n.target),
    }));
  for (const width of [1600, 1440, 1280, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `.cache/screenshots/notes-library-${width}.png`,
      fullPage: true,
    });
  }
  expect(await axe()).toEqual([]);
  await page.setViewportSize({ width: 1600, height: 1000 });
  expect(await axe()).toEqual([]);
  await page
    .getByRole("link", {
      name: "Open Hash maps, without the guesswork in Focus Mode",
      exact: true,
    })
    .click();
  for (const width of [1600, 1440, 1280, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `.cache/screenshots/focus-reader-${width}.png`,
      fullPage: true,
    });
  }
  expect(await axe()).toEqual([]);
  await expect(page.locator(".reader-toc")).not.toHaveAttribute("open", "");
  await page.setViewportSize({ width: 1600, height: 1000 });
  expect(await axe()).toEqual([]);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  expect(await axe()).toEqual([]);
  await page.screenshot({
    path: ".cache/screenshots/note-editor-1600.png",
    fullPage: false,
  });
  await page.setViewportSize({ width: 390, height: 1000 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(await axe()).toEqual([]);
  await page.screenshot({
    path: ".cache/screenshots/note-editor-390.png",
    fullPage: false,
  });
});

test("catalog attribution is subtle and direct practice links remain while source navigation is gone", async ({
  page,
}) => {
  await page.goto("/problems");
  await page.setViewportSize({ width: 1600, height: 1000 });
  await expect(page.locator('a[href*="dsatracker.tech"]')).toHaveCount(0);
  await page.locator(".problem-attribution summary").click();
  await expect(page.locator(".problem-attribution")).toContainText(
    "Striver A2Z, Love Babbar 450",
  );
  await expect(page.locator(".problem-attribution")).toContainText(
    "not newly verified",
  );
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
    window.scrollTo(0, 0);
  });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.screenshot({
    path: ".cache/screenshots/problems-phase-02-2.png",
    fullPage: true,
  });
  await page.goto("/problems?problem=two-sum");
  await expect(page.getByRole("link", { name: "Source topic" })).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Practice on LeetCode" }),
  ).toHaveAttribute("href", "https://leetcode.com/problems/two-sum/");
});
