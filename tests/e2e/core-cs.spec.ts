import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import { test, expect, cloudWorkspace, cloudNotes } from "./fixtures";
import { NOTIFIER_TYPESCRIPT } from "../../src/data/core-cs/examples";

const entries = [
  ["os", "process-thread", "Process versus thread"],
  ["dbms", "index-selection", "Why a database may ignore an index"],
  ["cn", "https-request", "What happens during an HTTPS request"],
  ["oop", "composition-injection", "Composition and dependency injection"],
  ["sql", "left-join-counts", "Count employees with a LEFT JOIN"],
] as const;

test("overview, five subject browsers and article deep links use real published content", async ({
  page,
}) => {
  await page.goto("/core-cs");
  await expect(
    page.getByRole("heading", { name: "Core CS", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".core-subject-entry")).toHaveCount(5);
  await expect(page.locator(".core-subject-count")).toHaveText(
    Array(5).fill("5 study items"),
  );
  for (const [subject, slug, title] of entries) {
    await page.goto(`/core-cs/${subject}`);
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: "5 of 5 published study items" }),
    ).toBeVisible();
    await page.getByRole("link", { name: new RegExp(title) }).click();
    await expect(page).toHaveURL(new RegExp(`/core-cs/${subject}/${slug}$`));
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    for (const section of [
      "Interview answer",
      "Understand the idea",
      "Worked examples",
      "Common misconceptions",
      "Recall checklist",
      "Follow-up questions",
      "Sources & editorial status",
    ])
      await expect(
        page.getByRole("heading", { name: section, exact: true }),
      ).toBeVisible();
    await expect(page.locator(".core-article-head")).toContainText(
      "Independent technical review pending",
    );
    await expect(
      page
        .getByRole("navigation", { name: "Main navigation" })
        .getByRole("link", { name: "Core CS" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      page.getByRole("navigation", { name: "Breadcrumb" }),
    ).toContainText("Core CS");
    await page.reload();
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
  }
});

test("GET filters preserve search and selection through Back/Forward without fake progress", async ({
  page,
}) => {
  await page.goto("/core-cs/os");
  await page
    .getByRole("searchbox", { name: "Search this subject" })
    .fill("unavailable");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/q=unavailable/);
  await expect(
    page.getByRole("heading", { name: "No matching study items" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page.locator(".core-study-row")).toHaveCount(5);
  await page.goBack();
  await expect(page.getByRole("searchbox")).toHaveValue("unavailable");
  await page.goForward();
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await page.getByText("Topics and filters", { exact: true }).click();
  await page.getByLabel("Learning level").selectOption("Applied");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.locator(".core-study-row")).toHaveCount(1);
  await expect(page.locator(".core-study-row")).toContainText(
    "Deadlock versus starvation",
  );
  await page.goto(
    "/core-cs/os?topic=processes&level=Foundation&kind=Compare&q=THREAD",
  );
  await expect(page.locator(".core-study-row")).toHaveCount(1);
  await expect(
    page.getByRole("combobox", { name: "Topic", exact: true }),
  ).toHaveValue("processes");
  await expect(page.getByLabel("Question type")).toHaveValue("Compare");
  await expect(
    page
      .locator(".core-cs")
      .getByRole("button", { name: /review|run/i }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Save concept: Process versus thread", exact: true })).toHaveAttribute("aria-pressed", "false");
});

test("unknown subjects/items do not resolve and other placeholders remain", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const path of [
    "/core-cs/no-subject",
    "/core-cs/os/missing",
    "/core-cs/sql/process-thread",
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: "Study material not found" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Browse Core CS" }),
    ).toBeVisible();
  }
  expect(errors).toEqual([]);
  for (const path of [
    "/roadmap",
    "/analytics",
    "/aptitude",
    "/communication",
    "/friends",
  ]) {
    await page.goto(path);
    await expect(page.locator(".placeholder-panel")).toBeVisible();
    await expect(
      page.getByText("Coming in a future phase", { exact: true }),
    ).toBeVisible();
  }
});

test("reading and ordinary Notes navigation leave personal data and Demo activity unchanged", async ({
  page,
}) => {
  const before = await cloudWorkspace(page);
  const notesBefore = await cloudNotes(page);
  const demoBefore = await page.evaluate(() =>
    localStorage.getItem("grindboard:public-demo:v1"),
  );
  await page.goto("/core-cs/oop/composition-injection");
  await page
    .getByRole("link", { name: "Open Notes Library", exact: true })
    .click();
  await expect(page).toHaveURL(/\/notes$/);
  await page.goto("/core-cs/sql/left-join-counts");
  await expect(page.locator(".core-article")).toContainText("Research");
  expect(await cloudWorkspace(page)).toEqual(before);
  expect(await cloudNotes(page)).toEqual(notesBefore);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("grindboard:public-demo:v1"),
    ),
  ).toBe(demoBefore);
});

test("Core CS reading, filters, mobile navigation and accessibility at responsive boundaries", async ({
  page,
}) => {
  test.setTimeout(240_000);
  await mkdir(".cache/core-cs", { recursive: true });
  for (const width of [320, 390, 430, 768, 1024, 1100, 1280, 1440, 1600]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const [name, route] of [
      ["overview", "/core-cs"],
      ["subject", "/core-cs/os"],
      ["reader", "/core-cs/os/process-thread"],
    ]) {
      await page.goto(route);
      await expect(page.locator(".core-cs h1")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      for (const control of await page
        .locator(
          ".core-cs a, .core-cs button, .core-cs select, .core-cs input, .core-cs summary",
        )
        .all()) {
        if (!(await control.isVisible())) continue;
        const bounds = await control.boundingBox();
        expect(
          bounds,
          `${name} ${width} control must have bounds`,
        ).not.toBeNull();
        if (bounds) {
          expect(bounds.x, `${width} left bound`).toBeGreaterThanOrEqual(0);
          expect(
            bounds.x + bounds.width,
            `${width} right bound`,
          ).toBeLessThanOrEqual(width + 1);
          expect(bounds.height, `${width} touch target`).toBeGreaterThanOrEqual(
            44,
          );
          expect(
            bounds.width,
            `${width} touch target width`,
          ).toBeGreaterThanOrEqual(44);
        }
      }
      await page.screenshot({
        path: `.cache/core-cs/${name}-${width}.png`,
        fullPage: true,
      });
      if ([390, 1600].includes(width)) {
        const scan = await new AxeBuilder({ page }).analyze();
        expect(scan.violations).toEqual([]);
      }
      if (name === "reader")
        await page.screenshot({
          path: `.cache/core-cs/reader-viewport-${width}.png`,
        });
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(
    page.getByRole("dialog").getByRole("link", { name: "Core CS" }),
  ).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("SQL tables and TypeScript code remain readable on phones and copy actual source", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await mkdir(".cache/core-cs", { recursive: true });
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/core-cs/sql/left-join-counts");
    await expect(
      page.getByRole("table").getByRole("row", { name: "30 Research 0" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /^Run/ })).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `.cache/core-cs/sql-reader-${width}.png`,
      fullPage: true,
    });
    await page.goto("/core-cs/oop/composition-injection");
    await expect(page.getByLabel("ts code")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.getByRole("button", { name: "Copy code", exact: true }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Copied" }),
    ).toBeVisible();
    expect(
      (await page.evaluate(() => navigator.clipboard.readText())).trimEnd(),
    ).toBe(NOTIFIER_TYPESCRIPT.trimEnd());
    await page.screenshot({
      path: `.cache/core-cs/oop-reader-${width}.png`,
      fullPage: true,
    });
    if (width === 390)
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
});

test("keyboard filters and article outline remain usable with reduced motion and text scaling", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/core-cs/os");
  await page.getByRole("searchbox").focus();
  await page.keyboard.type("thread");
  await page.keyboard.press("Enter");
  await expect(page.locator(".core-study-row")).toHaveCount(2);
  await expect(page.locator(".core-study-row").first()).toContainText(
    "Process versus thread",
  );
  await expect(page.locator(".core-study-row").last()).toContainText(
    "Context switching and scheduling",
  );
  await page.goto("/core-cs/os/process-thread");
  await page.locator(".core-mobile-outline summary").focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("navigation", { name: "Article sections" }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Article sections" })
    .getByRole("link", { name: "Recall checklist" })
    .click();
  await expect(page).toHaveURL(/#core-os-process-thread-recall$/);
  await page.addStyleTag({
    content:
      ".core-cs { font-size: 125%; } .core-cs p, .core-cs li, .core-cs strong { font-size: 1.25em; }",
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: ".cache/core-cs/reader-text-scaling-390.png",
    fullPage: true,
  });
});
