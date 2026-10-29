import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function fresh(page: Page) {
  await page.goto("/problems");
  await page.getByRole("button", { name: "Switch workspace" }).last().click();
  await page.getByRole("menuitemradio", { name: /^Fresh workspace/ }).click();
}
async function attachNote(page: Page, title: string) {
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
    .fill(`# ${title}\n\nReview this approach.`);
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await expect(editor).toHaveCount(0);
}

test("study-note shortcuts stay rightmost in slot four for single, multiple and unlinked-practice questions", async ({
  page,
}) => {
  await fresh(page);
  await page.getByRole("button", { name: "Two Sum", exact: true }).click();
  await attachNote(page, "Two Sum approach");
  await page.keyboard.press("Escape");
  const row = page.locator(".problem-table tbody tr").filter({
    has: page.getByRole("button", { name: "Two Sum", exact: true }),
  });
  await expect(
    row.locator(".problem-row-actions > :last-child"),
  ).toHaveAttribute("aria-label", "Read study notes for Two Sum");
  await expect(row.locator(".problem-row-actions > *")).toHaveCount(4);
  await expect(row.locator(".problem-read-notes")).toHaveCSS(
    "grid-column-start",
    "4",
  );
  await page
    .getByRole("button", { name: "Notes for Two Sum", exact: true })
    .click();
  await attachNote(page, "Two Sum alternatives");
  await page.keyboard.press("Escape");
  await expect(
    row.locator(".problem-row-actions > :last-child"),
  ).toHaveAttribute("aria-label", "Read study notes for Two Sum");
  await row
    .getByRole("button", { name: "Read study notes for Two Sum", exact: true })
    .click();
  await expect(
    page.getByRole("menuitem", { name: "Two Sum alternatives", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page
    .getByRole("textbox", { name: "Search problems", exact: true })
    .fill("tribonacci");
  await page
    .getByRole("button", { name: "N-th Tribonacci Number", exact: true })
    .click();
  await attachNote(page, "Rolling values");
  await page.keyboard.press("Escape");
  await expect(page.locator(".problem-row-actions > *")).toHaveCount(3);
  await expect(
    page.locator(".problem-row-actions > :last-child"),
  ).toHaveAttribute(
    "aria-label",
    "Read study notes for N-th Tribonacci Number",
  );
  await expect(page.locator(".problem-read-notes")).toHaveCSS(
    "grid-column-start",
    "4",
  );
});

test("description opens the same details, larger type stays scoped, and saving returns to the filtered library", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await fresh(page);
  await page
    .getByRole("textbox", { name: "Search problems", exact: true })
    .fill("tribonacci");
  const title = page.getByRole("button", {
    name: "N-th Tribonacci Number",
    exact: true,
  });
  await expect(title).toHaveCSS("font-size", "15px");
  await expect(title).toHaveAccessibleDescription(
    "Calculate the nth term when each term equals the sum of the previous three.",
  );
  const summary = title.locator("..").locator(".problem-row-summary");
  await expect(summary).toHaveCSS("font-size", "13px");
  // Click the description's far edge, not the title or any other cell.
  const box = (await summary.boundingBox())!;
  await page.mouse.click(box.x + box.width - 8, box.y + box.height / 2);
  const details = page.getByRole("dialog", {
    name: "N-th Tribonacci Number",
    exact: true,
  });
  await expect(details).toBeVisible();
  await details
    .getByLabel("Personal notes", { exact: true })
    .fill("Keep three rolling values.");
  await details.getByRole("button", { name: "Save note", exact: true }).click();
  await expect(details).toHaveCount(0);
  await expect(page.locator(".problem-save-feedback [role=status]")).toHaveText(
    "Personal notes saved for N-th Tribonacci Number.",
  );
  await expect(
    page.getByRole("textbox", { name: "Search problems", exact: true }),
  ).toHaveValue("tribonacci");
  await expect(page.locator(".problem-table tbody tr")).toHaveCount(1);
  await expect(page.locator(".problem-save-feedback")).toHaveCSS(
    "opacity",
    "1",
  );
  await page.screenshot({
    path: ".cache/screenshots/problems-notes-saved-1600.png",
  });
  await page
    .getByRole("button", { name: "Dismiss saved notification", exact: true })
    .click();
  await expect(page.locator(".problem-save-feedback")).toHaveCount(0);
  await page.reload();
  await page
    .getByRole("textbox", { name: "Search problems", exact: true })
    .fill("tribonacci");
  await title.click();
  await expect(
    details.getByLabel("Personal notes", { exact: true }),
  ).toHaveValue("Keep three rolling values.");
  await expect(
    details.getByRole("combobox", { name: "Progress status" }),
  ).toHaveValue("not-started");
});

test("saving from a deep-linked question closes details and respects reduced motion", async ({
  page,
}) => {
  await fresh(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/problems?problem=two-sum");
  const details = page.getByRole("dialog", { name: "Two Sum", exact: true });
  await details
    .getByLabel("Personal notes", { exact: true })
    .fill("Complement lookup.");
  await details.getByRole("button", { name: "Save note", exact: true }).click();
  await expect(page).toHaveURL(/\/problems$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".problem-save-feedback")).toContainText(
    "Personal notes saved for Two Sum",
  );
  await expect(page.locator(".problem-save-feedback")).toHaveCSS(
    "animation-name",
    "none",
  );
  await page
    .getByRole("textbox", { name: "Search problems", exact: true })
    .fill("tribonacci");
  await expect(page.locator(".problem-table tbody tr")).toHaveCount(1);
  await page
    .getByRole("button", { name: "N-th Tribonacci Number", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "N-th Tribonacci Number", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("textbox", { name: "Search problems", exact: true }),
  ).toHaveValue("tribonacci");
});

test("failed note persistence retains the draft instead of closing or claiming a saved note", async ({
  page,
}) => {
  await fresh(page);
  await page.getByRole("button", { name: "Two Sum", exact: true }).click();
  const details = page.getByRole("dialog", { name: "Two Sum", exact: true });
  await details
    .getByLabel("Personal notes", { exact: true })
    .fill("Do not lose this draft.");
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (
        key ===
        "grindboard:account:00000000-0000-4000-8000-000000000001:workspace:v1"
      )
        throw new DOMException("Full", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await details.getByRole("button", { name: "Save note", exact: true }).click();
  await expect(details).toBeVisible();
  await expect(details.getByRole("alert")).toContainText(
    "saving cannot be confirmed",
  );
  await expect(
    details.getByLabel("Personal notes", { exact: true }),
  ).toHaveValue("Do not lose this draft.");
  await expect(page.locator(".problem-save-feedback")).toHaveCount(0);
  const saved = await page.evaluate(() =>
    JSON.parse(
      localStorage.getItem(
        "grindboard:account:00000000-0000-4000-8000-000000000001:workspace:v1",
      )!,
    ),
  );
  expect(
    saved.workspaces.fresh.problemPreferences["two-sum"]?.notes,
  ).toBeUndefined();
});

test("topic picker reopens the full list after selection, supports keyboard and custom topics, and keeps focus rings intact", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await fresh(page);
  await page.getByRole("button", { name: "Add Problem", exact: true }).click();
  const dialog = page.getByRole("dialog", {
    name: "Add personal question",
    exact: true,
  });
  const title = dialog.getByRole("textbox", {
    name: "Problem title",
    exact: true,
  });
  await title.fill("Topic chooser regression");
  await expect(title).toHaveCSS("outline-offset", "-2px");
  const inputBox = (await title.boundingBox())!;
  const scrollBox = (await dialog
    .locator(".custom-problem-fields")
    .boundingBox())!;
  expect(inputBox.x).toBeGreaterThanOrEqual(scrollBox.x);
  const topic = dialog.getByRole("combobox", { name: "Topic", exact: true });
  await dialog
    .getByRole("button", { name: "Show all topics", exact: true })
    .click();
  await expect(
    page.getByRole("listbox", { name: "Topics" }).getByRole("option"),
  ).toHaveCount(22);
  await page.getByRole("option", { name: "Arrays", exact: true }).click();
  await expect(topic).toHaveValue("Arrays");
  await dialog
    .getByRole("button", { name: "Show all topics", exact: true })
    .click();
  await expect(
    page.getByRole("listbox", { name: "Topics" }).getByRole("option"),
  ).toHaveCount(22);
  await page.getByRole("option", { name: "Graph", exact: true }).click();
  await expect(topic).toHaveValue("Graph");
  await topic.fill("Dynamic");
  await expect(
    page.getByRole("listbox", { name: "Topics" }).getByRole("option"),
  ).toHaveCount(1);
  await topic.press("ArrowDown");
  await topic.press("Enter");
  await expect(topic).toHaveValue("Dynamic Programming");
  await topic.press("ArrowDown");
  await topic.press("Escape");
  await expect(dialog).toBeVisible();
  await expect(topic).toHaveAttribute("aria-expanded", "false");
  await topic.fill("My original topic");
  await expect(
    page.getByText("No matching topic. Your own topic is welcome."),
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await topic.press("Tab");
  await dialog
    .getByRole("button", { name: "Show all topics", exact: true })
    .click();
  await expect(
    page.getByRole("listbox", { name: "Topics" }).getByRole("option"),
  ).toHaveCount(22);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({
    path: ".cache/screenshots/custom-topic-picker-1600.png",
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("listbox", { name: "Topics" })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({
    path: ".cache/screenshots/custom-topic-picker-390.png",
  });
  await topic.press("Escape");
  await dialog
    .getByRole("button", { name: "Add question", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Topic chooser regression", exact: true }),
  ).toBeVisible();
  const saved = await page.evaluate(() =>
    JSON.parse(
      localStorage.getItem(
        "grindboard:account:00000000-0000-4000-8000-000000000001:workspace:v1",
      )!,
    ),
  );
  expect(saved.workspaces.fresh.customProblems[0].topic).toBe(
    "My original topic",
  );
});
