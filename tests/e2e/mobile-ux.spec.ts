import { test, expect, cloudWorkspace, cloudNotes } from "./fixtures";
import type { Locator, Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const widths = [320, 360, 390, 430, 768, 1024, 1280, 1440, 1600];
const rowFor = (page: Page, title: string) =>
  page
    .locator(".problem-table tbody tr")
    .filter({ has: page.getByRole("button", { name: title, exact: true }) });
async function fresh(page: Page) {
  await page.goto("/problems");
  await page
    .getByRole("button", { name: "Switch workspace", exact: true })
    .last()
    .click();
  await page.getByRole("menuitemradio", { name: /^Fresh workspace/ }).click();
}
async function target(control: Locator) {
  const box = await control.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
}
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
}
async function contrast(control: Locator, background?: Locator) {
  const foreground = await control.evaluate((e) => getComputedStyle(e).color);
  const surface = await (background ?? control).evaluate(
    (e) => getComputedStyle(e).backgroundColor,
  );
  const luminance = (rgb: string) =>
    rgb
      .match(/[\d.]+/g)!
      .slice(0, 3)
      .map(Number)
      .map((v) => {
        const s = v / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      })
      .reduce(
        (sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index],
        0,
      );
  const a = luminance(foreground),
    b = luminance(surface);
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  expect(ratio, `${foreground} on ${surface}`).toBeGreaterThanOrEqual(4.5);
  return ratio;
}

test("one responsive problem representation preserves confirmed status, icons, contrast and desktop columns at nine widths", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await fresh(page);
  await page
    .getByRole("combobox", { name: "Status for Two Sum", exact: true })
    .selectOption("solved");
  await expect(rowFor(page, "Two Sum")).toHaveClass("problem-state--solved");
  await page
    .getByRole("combobox", {
      name: "Status for Contains Duplicate",
      exact: true,
    })
    .selectOption("attempted");
  await expect(rowFor(page, "Contains Duplicate")).toHaveClass(
    "problem-state--attempted",
  );
  await page.reload();
  const colors = {
    solved: "rgb(243, 249, 239)",
    attempted: "rgb(255, 251, 242)",
    "not-started": "rgb(255, 255, 255)",
  };
  const cases = [
    ["Two Sum", "solved"],
    ["Contains Duplicate", "attempted"],
    ["Best Time to Buy and Sell Stock", "not-started"],
  ] as const;
  for (const width of widths) {
    await page.setViewportSize({ width, height: 1000 });
    await expect(page.getByRole("table")).toHaveCount(1);
    await expect(page.getByRole("row")).toHaveCount(16);
    await expect(page.locator(".problem-table")).toHaveCSS(
      "display",
      width <= 1100 ? "block" : "table",
    );
    for (const [title, status] of cases) {
      const row = rowFor(page, title);
      const control = page.getByRole("combobox", {
        name: `Status for ${title}`,
        exact: true,
      });
      await expect(control).toHaveCount(1);
      await expect(control).toHaveValue(status);
      await expect(row).toHaveCSS("background-color", colors[status]);
      await expect(row.locator(".problem-state-icon")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      const ratios = [
        await contrast(control),
        await contrast(row.locator(".problem-topic-cell"), row),
      ];
      test.info().annotations.push({
        type: "computed-contrast",
        description: `${width}px ${status}: control ${ratios[0].toFixed(2)}:1; topic ${ratios[1].toFixed(2)}:1`,
      });
      if (width <= 1100) {
        await target(control);
        for (const action of await row
          .locator(".problem-row-actions > *")
          .all())
          await target(action);
        const bounds = (await row.boundingBox())!;
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
      }
    }
    await noOverflow(page);
    if (width >= 1280)
      await expect(page.getByRole("columnheader")).toHaveText([
        "#",
        "Problem",
        "Topic",
        "Level",
        "Progress",
        "Actions",
      ]);
    await page.screenshot({
      path: `.cache/mobile-ux/after/problems-${width}.png`,
      fullPage: true,
    });
    if ([320, 390, 768, 1600].includes(width))
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
});

test("mobile filters, sort, pagination, bookmarks, quick notes, multiple Markdown notes and archive/restore retain their real handlers", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await fresh(page);
  await expect(
    page.getByRole("combobox", { name: "Filter by topic" }),
  ).toBeHidden();
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Filter by topic" })
    .selectOption("Dynamic Programming");
  await expect(page.getByRole("status")).toContainText("51 problems match");
  await page
    .getByRole("combobox", { name: "Filter by difficulty" })
    .selectOption("Easy");
  await page
    .getByRole("textbox", { name: "Search problems", exact: true })
    .fill("tribonacci");
  await expect(page.locator(".problem-table tbody tr")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Reset filters", exact: true })
    .click();
  await page.getByRole("button", { name: "Next page", exact: true }).click();
  await expect(page.getByText("Page 2 of 25", { exact: true })).toBeVisible();
  await page
    .getByRole("combobox", { name: "Sort problems", exact: true })
    .selectOption("title");
  const titles = await page.locator(".problem-row-title").allTextContents();
  expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b)));
  await page
    .getByRole("textbox", { name: "Search problems", exact: true })
    .fill("two sum");
  await page
    .getByRole("button", { name: "Bookmark Two Sum", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Remove bookmark for Two Sum",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Notes for Two Sum", exact: true })
    .click();
  let details = page.getByRole("dialog", { name: "Two Sum", exact: true });
  await details
    .getByLabel("Personal notes", { exact: true })
    .fill("A private mobile reminder.");
  await details.getByRole("button", { name: "Save note", exact: true }).click();
  await expect(details).toHaveCount(0);
  await page
    .getByRole("button", { name: "Notes for Two Sum", exact: true })
    .click();
  await expect(
    details.getByLabel("Personal notes", { exact: true }),
  ).toHaveValue("A private mobile reminder.");
  for (const title of ["Mobile recall", "Mobile alternative"]) {
    await details
      .getByRole("button", { name: "Create Markdown note", exact: true })
      .click();
    const editor = page.getByRole("dialog", {
      name: "Create Markdown note",
      exact: true,
    });
    await editor.getByLabel("Note title", { exact: true }).fill(title);
    await editor
      .getByRole("textbox", { name: "Markdown source", exact: true })
      .fill(`# ${title}\n\nOriginal source.`);
    await editor
      .getByRole("button", { name: "Save Markdown note", exact: true })
      .click();
    await expect(editor).toHaveCount(0);
  }
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Read study notes for Two Sum", exact: true })
    .click();
  await expect(
    page.getByRole("menuitem", { name: "Mobile alternative", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("menuitem", { name: "Mobile recall", exact: true })
    .click();
  await expect(page).toHaveURL(/\/notes\/.+\?from=two-sum/);
  await expect(
    page.getByRole("heading", { name: "Mobile recall", exact: true }).first(),
  ).toBeVisible();
  expect(await cloudNotes(page)).toHaveLength(2);
  await page.goto("/problems");
  await page.getByRole("button", { name: "Add Problem", exact: true }).click();
  const add = page.getByRole("dialog", {
    name: "Add personal question",
    exact: true,
  });
  const longTitle =
    "Personal question with a deliberately long title to verify wrapping without hiding its actions on a narrow screen";
  await add.getByLabel("Problem title", { exact: true }).fill(longTitle);
  await add
    .getByRole("combobox", { name: "Topic", exact: true })
    .fill("Personal mobile practice with long metadata");
  await add
    .getByRole("combobox", { name: "Initial progress", exact: true })
    .selectOption("attempted");
  await add.getByRole("button", { name: "Add question", exact: true }).click();
  details = page.getByRole("dialog", { name: longTitle, exact: true });
  await expect(details).toBeVisible();
  await details
    .getByRole("button", { name: "Archive question", exact: true })
    .click();
  const archive = page.getByRole("dialog", {
    name: "Archive personal question?",
    exact: true,
  });
  await archive
    .getByRole("button", { name: "Archive question", exact: true })
    .click();
  await expect(archive).toHaveCount(0);
  await details
    .getByRole("button", { name: "Close dialog", exact: true })
    .click();
  await expect(details).toHaveCount(0);
  await page.getByRole("button", { name: /^Archived / }).click();
  await expect(rowFor(page, longTitle)).toHaveClass("problem-state--attempted");
  await page.getByRole("button", { name: longTitle, exact: true }).click();
  await page
    .getByRole("button", { name: "Restore question", exact: true })
    .click();
  const restore = page.getByRole("dialog", {
    name: "Restore personal question?",
    exact: true,
  });
  await restore
    .getByRole("button", { name: "Restore question", exact: true })
    .click();
  await expect(restore).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Archive question", exact: true }),
  ).toBeVisible();
  const saved = (await cloudWorkspace(page)).workspaces.fresh;
  expect(saved.customProblems[0].archived).toBe(false);
  expect(saved.problemPreferences["two-sum"].notes).toBe(
    "A private mobile reminder.",
  );
  await noOverflow(page);
});

test("pending and uncertain cloud status writes never paint an unconfirmed solved row on mobile or desktop", async ({
  page,
}) => {
  await fresh(page);
  for (const width of [390, 1600]) {
    await page.setViewportSize({ width, height: 1000 });
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/rest/v1/rpc/workspace_save_problem", async (route) => {
      await gate;
      await route.abort("connectionfailed");
    });
    try {
      await page
        .getByRole("combobox", { name: "Status for Two Sum", exact: true })
        .selectOption("solved");
      await expect(
        page.getByRole("combobox", { name: "Status for Two Sum", exact: true }),
      ).toBeDisabled();
      await expect(rowFor(page, "Two Sum")).toHaveClass(
        "problem-state--not-started",
      );
    } finally {
      release();
    }
    await expect(
      page.getByRole("alert").filter({ hasText: "could not be confirmed" }),
    ).toBeVisible();
    await expect(rowFor(page, "Two Sum")).toHaveClass(
      "problem-state--not-started",
    );
    expect((await cloudWorkspace(page)).workspaces.fresh.events).toHaveLength(
      0,
    );
    await page.unroute("**/rest/v1/rpc/workspace_save_problem");
    await page.reload();
  }
});

test("dashboard mobile type and nonoverlapping 44px controls preserve tasks, statistics and activity", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto("/dashboard");
  for (const width of widths) {
    await page.setViewportSize({ width, height: 1000 });
    await noOverflow(page);
    await expect(page.getByTestId("solved-count")).toHaveText("14 / 370");
    if (width <= 768) {
      await expect(page.locator(".task-title b").first()).toHaveCSS(
        "font-size",
        "14px",
      );
      await expect(page.locator(".task-title small").first()).toHaveCSS(
        "font-size",
        "12px",
      );
      const row = page.locator(".task-row").first();
      const selectors = [
        ".task-check-target",
        ".task-title",
        ".task-external",
        ".task-menu",
      ];
      const boxes = [];
      for (const selector of selectors) {
        await target(row.locator(selector));
        boxes.push((await row.locator(selector).boundingBox())!);
      }
      for (let a = 0; a < boxes.length; a++)
        for (let b = a + 1; b < boxes.length; b++) {
          const x = boxes[a],
            y = boxes[b];
          expect(
            x.x >= y.x + y.width ||
              y.x >= x.x + x.width ||
              x.y >= y.y + y.height ||
              y.y >= x.y + x.height,
          ).toBe(true);
        }
      await target(page.locator(".review-action").first());
      const topics = page.getByRole("region", {
        name: "Topic progress",
        exact: true,
      });
      expect(
        await topics.evaluate((e) => e.scrollHeight > e.clientHeight),
      ).toBe(true);
      await topics.evaluate((e) => (e.scrollTop = e.scrollHeight));
      expect(await topics.evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
      await topics.evaluate((e) => {
        e.scrollTop = 0;
      });
    }
    await page.screenshot({
      path: `.cache/mobile-ux/after/dashboard-${width}.png`,
      fullPage: true,
    });
    if ([320, 390, 1600].includes(width))
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .locator(".task-check-target")
    .first()
    .click({ position: { x: 2, y: 2 } });
  await expect(
    page.getByRole("checkbox", { name: "Complete Two Sum", exact: true }),
  ).not.toBeChecked();
  await page
    .getByRole("button", { name: "Actions for Two Sum", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Edit task", exact: true }).click();
  await page
    .getByLabel("Task name", { exact: true })
    .fill(
      "A deliberately long task title that must wrap naturally while keeping the completion and action targets separate",
    );
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.locator(".task-title b").first()).toHaveCSS(
    "white-space",
    "normal",
  );
  await noOverflow(page);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.addStyleTag({
    content:
      ".task-title b { font-size: 17.5px !important; } .task-title small { font-size: 15px !important; }",
  });
  await noOverflow(page);
  await page.screenshot({
    path: ".cache/mobile-ux/after/dashboard-long-text-125pct-320.png",
    fullPage: true,
  });
  await page.locator(".heat-cell:not(.future)").last().click();
  await page
    .locator(".revision-panel .review-action:not([disabled])")
    .first()
    .click();
  await expect(
    page.getByRole("dialog", { name: "Revision session", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
});

test("revision footer remains inside short mobile viewports, scroll content is unobscured, skip is nonmutating and keyboard focus is trapped", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto("/revision");
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of widths) {
    await page.setViewportSize({
      width,
      height: width === 320 ? 568 : width <= 768 ? 700 : 1000,
    });
    await noOverflow(page);
    await page.screenshot({
      path: `.cache/mobile-ux/after/revision-${width}.png`,
      fullPage: true,
    });
    if ([320, 1024].includes(width))
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    if (width > 768) continue;
    await page
      .getByRole("button", { name: "Start reviewing", exact: true })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "Revision session",
      exact: true,
    });
    const footer = dialog.locator(".revision-session-footer");
    const before = (await footer.boundingBox())!;
    for (const name of [
      "Not yet",
      "I reviewed this",
      "Close session",
      "Close dialog",
    ]) {
      const button = dialog.getByRole("button", { name, exact: true });
      await target(button);
      const box = (await button.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(width === 320 ? 568 : 700);
    }
    const body = dialog.locator(".revision-session-body");
    expect(await body.evaluate((e) => e.scrollHeight > e.clientHeight)).toBe(
      true,
    );
    await body.evaluate((e) => (e.scrollTop = e.scrollHeight));
    const last = (await body
      .locator(".revision-confirmation p")
      .boundingBox())!;
    expect(last.y + last.height).toBeLessThanOrEqual(before.y + 1);
    expect((await footer.boundingBox())!.y).toBeCloseTo(before.y, 0);
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      expect(
        await dialog.evaluate((e) => e.contains(document.activeElement)),
      ).toBe(true);
    }
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({
      path: `.cache/mobile-ux/after/session-${width}.png`,
    });
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "Start reviewing", exact: true }),
    ).toBeFocused();
  }
  await page.setViewportSize({ width: 390, height: 700 });
  await page
    .getByRole("button", { name: "Start reviewing", exact: true })
    .click();
  const before = await page.evaluate(() =>
    localStorage.getItem("grindboard:public-demo:v1"),
  );
  await page.locator(".revision-session-body").evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await page.getByRole("button", { name: "Not yet", exact: true }).click();
  await expect
    .poll(() =>
      page
        .locator(".revision-session-body")
        .evaluate((element) => element.scrollTop),
    )
    .toBe(0);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("grindboard:public-demo:v1"),
    ),
  ).toBe(before);
  await page
    .getByRole("button", { name: "Close session", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("mobile review footer preserves actual cloud confirmation and failed-write recovery", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const now = new Date(),
    yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  await page.clock.setFixedTime(yesterday);
  await page.setViewportSize({ width: 390, height: 700 });
  await fresh(page);
  await page
    .getByRole("combobox", { name: "Status for Two Sum", exact: true })
    .selectOption("solved");
  await expect(rowFor(page, "Two Sum")).toHaveClass("problem-state--solved");
  await page.clock.setFixedTime(now);
  await page.goto("/revision");
  await page
    .getByRole("button", { name: "Start reviewing", exact: true })
    .click();
  await page.route("**/rest/v1/rpc/workspace_complete_review", (route) =>
    route.abort("connectionfailed"),
  );
  await page
    .getByRole("button", { name: "I reviewed this", exact: true })
    .click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "could not be confirmed",
  );
  expect(
    (await cloudWorkspace(page)).workspaces.fresh.events.filter(
      (e) => e.kind === "revision",
    ),
  ).toHaveLength(0);
  await page.unroute("**/rest/v1/rpc/workspace_complete_review");
  await page
    .getByRole("button", { name: "Refresh review queue", exact: true })
    .click();
  await page
    .getByRole("button", { name: "I reviewed this", exact: true })
    .click();
  await expect(
    page.getByRole("dialog").getByText("1 of 1 completed", { exact: true }),
  ).toBeVisible();
  const saved = (await cloudWorkspace(page)).workspaces.fresh;
  expect(saved.events.filter((e) => e.kind === "revision")).toHaveLength(1);
  await page
    .getByRole("button", { name: "Close session", exact: true })
    .click();
  await page.reload();
  await expect(page.getByTestId("revision-completed-today")).toHaveText("1");
  await expect(page.getByTestId("revision-upcoming")).toHaveText("1");
  expect((await cloudWorkspace(page)).workspaces.fresh.revisions).toEqual(
    saved.revisions,
  );
});
