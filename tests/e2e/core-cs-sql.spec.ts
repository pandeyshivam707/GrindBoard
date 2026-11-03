import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import { SQL_EXERCISES } from "../../src/data/core-cs/sql-exercises";
import { test, expect, cloudWorkspace, cloudNotes } from "./fixtures";

test("SQL Learn/Practice links, five real exercises and explicit answer reveal", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/core-cs/sql");
  await page.getByRole("link", { name: "Practice SQL", exact: true }).click();
  await expect(page).toHaveURL(/\/core-cs\/sql\/practice$/);
  await expect(page.locator(".core-sql-index li")).toHaveCount(5);
  await expect(
    page.getByRole("navigation", { name: "Breadcrumb" }),
  ).toContainText("Practice");
  for (const exercise of SQL_EXERCISES) {
    await page.goto(`/core-cs/sql/${exercise.slug}`);
    await page.getByRole("link", { name: "Practice SQL", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/practice/${exercise.slug}$`));
    await expect(page.getByRole("table")).toHaveCount(2);
    await expect(
      page.getByRole("heading", {
        name: "Reference solution",
        includeHidden: true,
      }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("heading", {
        name: "Expected output",
        includeHidden: true,
      }),
    ).toHaveCount(0);
    await expect(page.locator(".core-cs")).not.toContainText(
      exercise.referenceSql,
    );
    await page.getByRole("button", { name: "Compare with reference" }).click();
    await expect(page.locator(".core-cs").getByRole("alert")).toContainText(
      "Write a query or predict the rows",
    );
    await expect(
      page.getByLabel("Your SQL query", { exact: true }),
    ).toBeFocused();
    // Deliberately not an SQL evaluator: a prediction alone opens the comparison.
    await page
      .getByLabel("Predict the result (optional)")
      .fill(
        "I expect these rows; I will compare the grouping and NULL behavior.",
      );
    await page.getByRole("button", { name: "Compare with reference" }).click();
    await expect(
      page.getByRole("heading", { name: "Reference solution" }),
    ).toBeFocused();
    await expect(page.locator(".core-sql-comparison code")).toHaveText(
      exercise.referenceSql,
    );
    const table = page.getByRole("table", {
      name: "Expected reference output",
    });
    await expect(table.locator("thead th")).toHaveText(exercise.columns);
    await expect(table.locator("tbody tr")).toHaveCount(
      exercise.expectedRows.length,
    );
    await expect(page.locator(".core-sql-comparison")).toContainText(
      "does not judge correctness",
    );
    await page
      .getByRole("button", { name: "Edit attempt", exact: true })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "Reference solution",
        includeHidden: true,
      }),
    ).toHaveCount(0);
    await expect(
      page.getByLabel("Predict the result (optional)"),
    ).not.toHaveValue("");
    await page.getByRole("button", { name: "Reset exercise" }).click();
    await expect(page.getByLabel("Predict the result (optional)")).toHaveValue(
      "",
    );
    await page
      .getByRole("link", { name: "Read the lesson (Learn mode)" })
      .click();
    await expect(page).toHaveURL(new RegExp(`/sql/${exercise.slug}$`));
  }
  await page.goto("/core-cs/sql/practice/missing");
  await expect(
    page.getByRole("heading", { name: "Study material not found" }),
  ).toBeVisible();
});

test("SQL drafts never leave memory, never change activity, and clear at navigation/mode/account boundaries", async ({
  page,
  context,
}) => {
  test.setTimeout(60000);
  const before = await cloudWorkspace(page);
  const notes = await cloudNotes(page);
  const privateText = "PRIVATE_SQL_DRAFT_05A3_SELECT_NOT_FOR_BACKEND";
  const sent: string[] = [];
  page.on("request", (request) => {
    if (`${request.url()} ${request.postData() ?? ""}`.includes(privateText))
      sent.push(request.url());
  });
  await page.goto("/core-cs/sql/practice/left-join-counts");
  const editor = page.getByLabel("Your SQL query", { exact: true });
  await editor.fill(
    `${privateText}\n${"SELECT really_long_identifier, ".repeat(30)}`,
  );
  await page.getByRole("button", { name: "Compare with reference" }).click();
  await expect(
    page.getByRole("heading", { name: "Reference solution" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Edit attempt", exact: true }).click();
  await expect(editor).toHaveValue(new RegExp(privateText));
  expect(
    await page.evaluate(
      (marker) =>
        [...Object.values(localStorage), ...Object.values(sessionStorage)].some(
          (value) => value.includes(marker),
        ),
      privateText,
    ),
  ).toBe(false);
  await page.reload();
  await expect(editor).toHaveValue("");
  await editor.fill(privateText);
  await page.getByRole("link", { name: "Next exercise" }).click();
  await expect(editor).toHaveValue("");
  await page.goBack();
  await expect(editor).toHaveValue("");
  await editor.fill(privateText);
  await page
    .getByRole("button", { name: "Switch workspace", exact: true })
    .last()
    .click();
  await page.getByRole("menuitemradio", { name: /^Fresh workspace/ }).click();
  await expect(editor).toHaveValue("");
  await editor.fill(privateText);
  const account = await context.newPage();
  try {
    await account.goto("/account");
    await account
      .getByRole("button", { name: "Sign out", exact: true })
      .click();
    await account.waitForURL("**/");
    await expect(
      page.getByRole("button", { name: /^Demo visitor/ }),
    ).toBeVisible();
    await expect(editor).toHaveValue("");
  } finally {
    await account.close();
  }
  expect(sent).toEqual([]);
  expect(await cloudWorkspace(page)).toEqual(before);
  expect(await cloudNotes(page)).toEqual(notes);
});

test("Core SQL and lesson actions adapt at nine widths, short viewports, text scaling and keyboard navigation", async ({
  page,
}) => {
  test.setTimeout(240000);
  await mkdir(".cache/core-cs-practice", { recursive: true });
  for (const width of [320, 360, 390, 430, 768, 1024, 1280, 1440, 1600]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/core-cs/sql/practice/left-join-counts");
    if ([390, 1600].includes(width))
      await page.screenshot({
        path: `.cache/core-cs-practice/sql-attempt-${width}.png`,
      });
    await page
      .getByLabel("Your SQL query", { exact: true })
      .fill(`SELECT ${"long_alias, ".repeat(60)}\nFROM departments;`);
    await page.getByRole("button", { name: "Compare with reference" }).click();
    await expect(
      page.getByRole("heading", { name: "Reference solution" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const controls = page.locator(
      ".core-cs a, .core-cs button, .core-cs textarea",
    );
    for (const control of await controls.all()) {
      if (!(await control.isVisible())) continue;
      const bounds = await control.boundingBox();
      expect(bounds?.x).toBeGreaterThanOrEqual(0);
      expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual(
        width + 1,
      );
      expect(bounds?.height).toBeGreaterThanOrEqual(44);
    }
    // A full-page capture from a scrolled focus target otherwise misplaces fixed
    // chrome outside the original viewport in Chromium; restore the page origin.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `.cache/core-cs-practice/sql-${width}.png`,
      fullPage: true,
    });
    if ([390, 1600].includes(width))
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.goto("/core-cs/os/process-thread");
    await page
      .getByRole("button", { name: "Add study task", exact: true })
      .click();
    const task = page.getByRole("dialog", { name: "One small step for today" });
    await expect(task.getByLabel("Task name", { exact: true })).toBeFocused();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `.cache/core-cs-practice/task-${width}.png`,
    });
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "Add study task", exact: true }),
    ).toBeFocused();
    await page
      .getByRole("button", { name: "Create study note", exact: true })
      .click();
    const note = page.getByRole("dialog", { name: "Create Markdown note" });
    await expect(note.getByLabel("Note title", { exact: true })).toBeFocused();
    expect(
      (await note.getByLabel("Markdown source", { exact: true }).boundingBox())
        ?.height,
    ).toBeGreaterThanOrEqual(240);
    expect(
      await note
        .getByLabel("Markdown source", { exact: true })
        .evaluate((element) => parseFloat(getComputedStyle(element).fontSize)),
    ).toBeGreaterThanOrEqual(16);
    await page.screenshot({
      path: `.cache/core-cs-practice/note-${width}.png`,
    });
    if ([390, 1600].includes(width))
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await note.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Create study note", exact: true }),
    ).toBeFocused();
  }
  await page.setViewportSize({ width: 390, height: 430 });
  await page
    .getByRole("button", { name: "Create study note", exact: true })
    .click();
  const note = page.getByRole("dialog", { name: "Create Markdown note" });
  await note
    .getByLabel("Markdown source", { exact: true })
    .fill("# Keyboard-height draft\n\nStill editable.");
  await note
    .getByRole("button", { name: "Save Markdown note" })
    .scrollIntoViewIfNeeded();
  await expect(
    note.getByRole("button", { name: "Save Markdown note" }),
  ).toBeInViewport();
  await page.screenshot({ path: ".cache/core-cs-practice/note-short-390.png" });
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto("/core-cs/sql/practice/left-join-counts");
  // Chromium CSS zoom emulates layout scaling, not a claim about every OS zoom implementation.
  await page.addStyleTag({ content: "html { zoom: 2 }" });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: ".cache/core-cs-practice/sql-200-percent.png",
    fullPage: true,
  });
  await page.reload();
  await page.addStyleTag({
    content:
      ".core-cs { font-size: 20px } .core-cs p, .core-cs li, .core-cs label { font-size: 20px !important }",
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: ".cache/core-cs-practice/sql-text-scaling.png",
    fullPage: true,
  });
  await page.getByLabel("Your SQL query", { exact: true }).focus();
  await page.keyboard.type("SELECT 1;");
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Predict the result (optional)")).toBeFocused();
});

test("a failed public SQL reference load preserves the attempt and permits explicit retry", async ({
  page,
}) => {
  await page.goto("/core-cs/sql/practice/left-join-counts");
  await page.waitForLoadState("networkidle");
  await page.route("**/_next/static/chunks/**", async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (
      body.includes("sql-practice:left-join-counts") &&
      body.includes("referenceSql")
    )
      await route.abort("failed");
    else await route.fulfill({ response, body });
  });
  await page
    .getByLabel("Your SQL query", { exact: true })
    .fill("SELECT my_attempt;");
  await page.getByRole("button", { name: "Compare with reference" }).click();
  await expect(page.locator(".core-cs").getByRole("alert")).toContainText(
    "reference could not load",
  );
  await expect(page.getByLabel("Your SQL query", { exact: true })).toHaveValue(
    "SELECT my_attempt;",
  );
  await expect(
    page.getByRole("heading", {
      name: "Reference solution",
      includeHidden: true,
    }),
  ).toHaveCount(0);
  await page.unroute("**/_next/static/chunks/**");
  await page.getByRole("button", { name: "Compare with reference" }).click();
  await expect(
    page.getByRole("heading", { name: "Reference solution" }),
  ).toBeVisible();
});

test("reset discards a late SQL reference without resurrecting cleared text or answers", async ({
  page,
}) => {
  await page.goto("/core-cs/sql/practice/left-join-counts");
  await page.waitForLoadState("networkidle");
  let release: () => void = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  let intercepted = false,
    delivered = false;
  await page.route("**/_next/static/chunks/**", async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (
      body.includes("sql-practice:left-join-counts") &&
      body.includes("referenceSql")
    ) {
      intercepted = true;
      await held;
    }
    await route.fulfill({ response, body });
    if (intercepted) delivered = true;
  });
  try {
    await page
      .getByLabel("Your SQL query", { exact: true })
      .fill("SELECT temporary_attempt;");
    await page.getByRole("button", { name: "Compare with reference" }).click();
    await expect.poll(() => intercepted).toBe(true);
    await expect(
      page.getByRole("button", { name: "Loading reference…" }),
    ).toBeDisabled();
    await page.getByRole("button", { name: "Reset exercise" }).click();
    release();
    await expect.poll(() => delivered).toBe(true);
    await expect(
      page.getByLabel("Your SQL query", { exact: true }),
    ).toHaveValue("");
    await expect(
      page.getByRole("heading", {
        name: "Reference solution",
        includeHidden: true,
      }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Compare with reference" }),
    ).toBeEnabled();
  } finally {
    release();
  }
});
