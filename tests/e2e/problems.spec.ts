import { test, expect, cloudWorkspace } from "./fixtures";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function fresh(page: Page) {
  await page.goto("/problems");
  await page.getByRole("button", { name: "Switch workspace" }).last().click();
  await page.getByRole("menuitemradio", { name: /^Fresh workspace/ }).click();
}

test("370-entry library supports combined filters, sorting, pagination, and empty results", async ({
  page,
}) => {
  await fresh(page);
  await expect(page.getByRole("status")).toContainText("370 problems match");
  await expect(page.locator(".problem-table tbody tr")).toHaveCount(15);
  await page.getByRole("button", { name: "Next page", exact: true }).click();
  await expect(page.getByText("Page 2 of 25", { exact: true })).toBeVisible();
  await page
    .getByRole("combobox", { name: "Filter by topic" })
    .selectOption("Dynamic Programming");
  await expect(page.getByRole("status")).toContainText("51 problems match");
  await expect(page.getByText("Page 1 of 4", { exact: true })).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search problems", exact: true })
    .fill("previous three");
  await page
    .getByRole("combobox", { name: "Filter by difficulty" })
    .selectOption("Easy");
  await expect(page.locator(".problem-table tbody tr")).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: "N-th Tribonacci Number", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("combobox", { name: "Filter by difficulty" })
    .selectOption("Hard");
  await expect(
    page.getByRole("heading", { name: "No problems found" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Show all problems" }).click();
  await page
    .getByRole("combobox", { name: "Sort problems" })
    .selectOption("title");
  const titles = await page.locator(".problem-row-title").allTextContents();
  expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b)));
});

test("status, notes, bookmarks, and original summary persist and update dashboard and revisions", async ({
  page,
}) => {
  await fresh(page);
  await page
    .getByRole("textbox", { name: "Search problems", exact: true })
    .fill("tribonacci");
  await page
    .getByRole("combobox", { name: "Status for N-th Tribonacci Number" })
    .selectOption("attempted");
  await page
    .getByRole("button", {
      name: "Bookmark N-th Tribonacci Number",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "N-th Tribonacci Number", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText(
      "Calculate the nth term when each term equals the sum of the previous three.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    dialog.getByRole("link", { name: "Practice on LeetCode" }),
  ).toHaveCount(0);
  await expect(dialog.getByRole("link", { name: "Source topic" })).toHaveCount(
    0,
  );
  await dialog
    .getByRole("textbox", { name: "Personal notes" })
    .fill("Use three rolling values. My private notes.");
  await dialog.getByRole("button", { name: "Save note" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(".problem-save-feedback")).toContainText(
    "Personal notes saved",
  );
  await page
    .getByRole("button", {
      name: "Notes for N-th Tribonacci Number",
      exact: true,
    })
    .click();
  const solveReceipt = page.waitForResponse(
    (response) =>
      response.url().includes("/rest/v1/rpc/workspace_save_problem") &&
      response.request().method() === "POST" &&
      response.status() === 200,
  );
  await dialog
    .getByRole("combobox", { name: "Progress status" })
    .selectOption("solved");
  await solveReceipt;
  await expect(
    dialog.getByRole("combobox", { name: "Progress status" }),
  ).toHaveValue("solved");
  await expect(
    dialog.getByRole("combobox", { name: "Progress status" }),
  ).toBeEnabled();
  await page.keyboard.press("Escape");
  await page.reload();
  await page
    .getByRole("textbox", { name: "Search problems", exact: true })
    .fill("tribonacci");
  await expect(
    page.getByRole("combobox", { name: "Status for N-th Tribonacci Number" }),
  ).toHaveValue("solved");
  await expect(
    page.getByRole("button", {
      name: "Remove bookmark for N-th Tribonacci Number",
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Notes for N-th Tribonacci Number" })
    .click();
  await expect(
    dialog.getByRole("textbox", { name: "Personal notes" }),
  ).toHaveValue("Use three rolling values. My private notes.");
  await page.keyboard.press("Escape");
  await page.goto("/dashboard");
  await expect(page.getByTestId("solved-count")).toHaveText("1 / 370");
  await expect(
    page.getByText("N-th Tribonacci Number", { exact: true }),
  ).toBeVisible();
  const saved = await cloudWorkspace(page);
  expect(saved.workspaces.fresh.revisions).toHaveLength(1);
  expect(
    saved.workspaces.fresh.events.filter(
      (event: { kind: string }) => event.kind === "solve",
    ),
  ).toHaveLength(1);
  await page.goto("/problems?problem=n-th-tribonacci-number");
  const retractionReceipt = page.waitForResponse(
    (response) =>
      response.url().includes("/rest/v1/rpc/workspace_save_problem") &&
      response.request().method() === "POST" &&
      response.status() === 200,
  );
  await page
    .getByRole("dialog")
    .getByRole("combobox", { name: "Progress status" })
    .selectOption("not-started");
  await retractionReceipt;
  await expect(
    dialog.getByRole("combobox", { name: "Progress status" }),
  ).toHaveValue("not-started");
  await expect(
    dialog.getByRole("combobox", { name: "Progress status" }),
  ).toBeEnabled();
  await page.keyboard.press("Escape");
  await page.goto("/dashboard");
  await expect(page.getByTestId("solved-count")).toHaveText("0 / 370");
  await page.getByRole("button", { name: "Switch workspace" }).last().click();
  await page.getByRole("menuitemradio", { name: /^Demo workspace/ }).click();
  await page.goto("/problems?problem=n-th-tribonacci-number");
  await expect(
    page.getByRole("dialog").getByRole("textbox", { name: "Personal notes" }),
  ).toHaveValue("");
  await expect(
    page.getByRole("dialog").getByRole("combobox", { name: "Progress status" }),
  ).toHaveValue("not-started");
});

test("old v1 workspaces retain saved events, reviews, settings, and linked tasks", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page.getByTestId("solved-count")).toHaveText("14 / 370");
  const legacy = await page.evaluate(() => {
    const data = JSON.parse(
      localStorage.getItem(
        "grindboard:public-demo:v1",
      )!,
    );
    delete data.workspaces.demo.problemPreferences;
    delete data.workspaces.fresh.problemPreferences;
    data.workspaces.demo.displayName = "Existing student";
    data.workspaces.demo.weeklyGoal = 25;
    localStorage.setItem(
      "grindboard:public-demo:v1",
      JSON.stringify(data),
    );
    return data;
  });
  await page.reload();
  await expect(
    page.getByText(/, Existing student\. A little progress/),
  ).toBeVisible();
  await page.goto("/problems");
  await expect(
    page.getByRole("combobox", { name: "Status for Two Sum", exact: true }),
  ).toHaveValue("solved");
  const loaded = await page.evaluate(() =>
    JSON.parse(
      localStorage.getItem(
        "grindboard:public-demo:v1",
      )!,
    ),
  );
  expect(loaded.workspaces.demo.events).toEqual(legacy.workspaces.demo.events);
  expect(loaded.workspaces.demo.revisions).toEqual(
    legacy.workspaces.demo.revisions,
  );
  expect(loaded.workspaces.demo.tasks).toEqual(legacy.workspaces.demo.tasks);
  expect(loaded.workspaces.demo.weeklyGoal).toBe(25);
});

test("Problems remains accessible and responsive at all five required widths", async ({
  page,
}) => {
  await page.goto("/problems");
  await expect(
    page.getByRole("heading", { name: "Problem library 370" }),
  ).toBeVisible();
  for (const width of [1600, 1440, 1280, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => document.fonts.ready);
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await page.screenshot({
      path: `.cache/screenshots/problems-${width}.png`,
      fullPage: true,
    });
  }
  const violations = async () =>
    (await new AxeBuilder({ page }).analyze()).violations.map((item) => ({
      id: item.id,
      nodes: item.nodes.map((node) => ({
        target: node.target,
        issue: node.failureSummary,
      })),
    }));
  expect(await violations()).toEqual([]);
  await page.setViewportSize({ width: 1600, height: 1000 });
  expect(await violations()).toEqual([]);
  await page.getByRole("button", { name: "Two Sum", exact: true }).click();
  expect(await violations()).toEqual([]);
});
