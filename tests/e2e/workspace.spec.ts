import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function switchWorkspace(page: Page, mode: "Fresh" | "Demo") {
  await page.getByRole("button", { name: "Switch workspace" }).last().click();
  await page
    .getByRole("menuitemradio", { name: new RegExp(`^${mode} workspace`) })
    .click();
}

async function openFresh(page: Page) {
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Your prep, in motion." }),
  ).toBeVisible();
  await switchWorkspace(page, "Fresh");
  await expect(page.getByTestId("solved-count")).toHaveText("0 / 370");
}

test("all routes navigate, highlight the active link, and load without browser errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Less planning. More progress." }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Public navigation" })
    .getByRole("link", { name: "Open Workspace" })
    .click();
  const routes = [
    "Roadmap",
    "Revision",
    "Analytics",
    "Core CS",
    "Aptitude",
    "Communication",
    "Friends",
  ];
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const problemsLink = nav.getByRole("link", { name: "Problems", exact: true });
  await problemsLink.click();
  await expect(
    page.getByRole("heading", { name: "Problems worth solving." }),
  ).toBeVisible();
  await expect(problemsLink).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("heading", { name: "Problem library 370" }),
  ).toBeVisible();
  await nav.getByRole("link", { name: "Notes", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your knowledge, organized." }),
  ).toBeVisible();
  await expect(
    nav.getByRole("link", { name: "Notes", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  for (const label of routes) {
    const link = nav.getByRole("link", { name: label, exact: true });
    await link.click();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: label === "Roadmap" ? "Preparation, with direction." : label,
        exact: true,
      }),
    ).toBeVisible();
    await expect(link).toHaveAttribute("aria-current", "page");
    if (label === "Roadmap") {
      await expect(page.locator(".roadmap-company-card")).toHaveCount(5);
      await expect(page.locator(".placeholder-panel")).toHaveCount(0);
      await expect(
        page.getByText("Coming in a future phase", { exact: true }),
      ).toHaveCount(0);
    } else if (label === "Revision") {
      await expect(
        page.getByRole("heading", { name: "Your review queue" }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Start reviewing" }),
      ).toBeVisible();
      await expect(
        page.getByText("Coming in a future phase", { exact: true }),
      ).toHaveCount(0);
    } else if (label === "Core CS") {
      await expect(
        page.getByRole("heading", { name: "Choose a foundation" }),
      ).toBeVisible();
      await expect(page.locator(".core-subject-entry")).toHaveCount(5);
      await expect(
        page.getByText("Coming in a future phase", { exact: true }),
      ).toHaveCount(0);
    } else {
      await expect(
        page.getByText("Coming in a future phase", { exact: true }),
      ).toBeVisible();
    }
  }
  for (const unknown of ["not-in-catalog", "toString"]) {
    await page.goto(`/problems?problem=${encodeURIComponent(unknown)}`);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Problems worth solving.",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Practice on LeetCode" }),
    ).toHaveCount(0);
  }
  await nav.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Save preferences" }),
  ).toBeVisible();
  await nav.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Show up. Repeat." }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("task creation, edit, completion, undo, deletion, and refresh persistence", async ({
  page,
}) => {
  await openFresh(page);
  await page.getByRole("button", { name: "Add your own task" }).click();
  await page.getByLabel("Link a catalog problem").selectOption("two-sum");
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  const checkbox = page.getByRole("checkbox", { name: "Complete Two Sum" });
  await checkbox.click();
  await expect(checkbox).toBeChecked();
  await expect(page.getByTestId("solved-count")).toHaveText("1 / 370");
  await expect(
    page.getByRole("progressbar", { name: "Arrays" }),
  ).toHaveAttribute("aria-valuenow", "1");
  await page.reload();
  await expect(checkbox).toBeChecked();
  await expect(page.getByTestId("solved-count")).toHaveText("1 / 370");
  await checkbox.click();
  await expect(checkbox).not.toBeChecked();
  await expect(page.getByTestId("solved-count")).toHaveText("0 / 370");
  await page.getByRole("button", { name: "Actions for Two Sum" }).click();
  await page.getByRole("menuitem", { name: "Edit task" }).click();
  await page.getByLabel("Task name").fill("Practice Two Sum again");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.locator(".task-title").filter({ hasText: "Practice Two Sum again" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Actions for Practice Two Sum again" })
    .click();
  await page.getByRole("menuitem", { name: "Delete task" }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByText("Your next small step starts here."),
  ).toBeVisible();
});

test("non-DSA tasks count as study, never as solved DSA, and Continue practicing focuses them", async ({
  page,
}) => {
  await openFresh(page);
  await page.getByRole("button", { name: "Continue practicing" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByLabel("Task name").fill("Explain database indexes");
  await page.getByLabel("Category", { exact: true }).selectOption("Core CS");
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  await page.getByRole("button", { name: "Continue practicing" }).click();
  await expect(
    page.locator(".task-title").filter({ hasText: "Explain database indexes" }),
  ).toBeFocused();
  await page
    .getByRole("checkbox", { name: "Complete Explain database indexes" })
    .click();
  await expect(
    page.getByRole("checkbox", { name: "Complete Explain database indexes" }),
  ).toBeChecked();
  await expect(page.getByTestId("solved-count")).toHaveText("0 / 370");
  await expect(
    page.getByTestId("streak-card").locator(".stat-number"),
  ).toHaveText("1 day");
});

test("fresh and demo stay isolated; cloud preferences persist; personal reset is disabled and Demo reset requires confirmation", async ({
  page,
}) => {
  await openFresh(page);
  await page.goto("/settings");
  await page.getByLabel("Display name").fill("Shivam");
  await page.getByLabel("Weekly problem goal").fill("25");
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page.getByRole("status")).toContainText("Preferences applied");
  await page.goto("/dashboard");
  await expect(page.getByText(/, Shivam\. A little progress/)).toBeVisible();
  await expect(
    page.getByTestId("weekly-goal-card").locator(".stat-number"),
  ).toHaveText("0 / 25");
  await switchWorkspace(page, "Demo");
  await expect(page.getByTestId("solved-count")).toHaveText("14 / 370");
  await expect(page.getByText(/, Shivam\. A little progress/)).toHaveCount(0);
  await switchWorkspace(page, "Fresh");
  await page.reload();
  await expect(page.getByText(/, Shivam\. A little progress/)).toBeVisible();
  await page.goto("/settings");
  await expect(
    page.getByRole("button", { name: "Reset fresh workspace", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByText(/Personal cloud reset is unavailable/),
  ).toBeVisible();
  await switchWorkspace(page, "Demo");
  await page.getByLabel("Display name").fill("Demo experiment");
  await page.getByRole("button", { name: "Save preferences" }).click();
  await page
    .getByRole("button", { name: "Reset demo workspace", exact: true })
    .click();
  await page.getByRole("button", { name: "Keep my workspace" }).click();
  await expect(page.getByLabel("Display name")).toHaveValue("Demo experiment");
  await page
    .getByRole("button", { name: "Reset demo workspace", exact: true })
    .click();
  await page.getByRole("button", { name: "Yes, reset demo workspace" }).click();
  await expect(page.getByLabel("Display name")).toHaveValue("");
  await expect(page.getByLabel("Weekly problem goal")).toHaveValue("15");
  await switchWorkspace(page, "Fresh");
  await expect(page.getByLabel("Display name")).toHaveValue("Shivam");
  await expect(page.getByLabel("Weekly problem goal")).toHaveValue("25");
  await switchWorkspace(page, "Demo");
  await page.goto("/dashboard");
  await expect(page.getByTestId("solved-count")).toHaveText("14 / 370");
});

test("search supports keyboard, seeded problems, empty results, sections, and Escape", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Your prep, in motion." }),
  ).toBeVisible();
  await page.keyboard.press("Control+k");
  const input = page.getByRole("combobox");
  await expect(input).toBeFocused();
  await input.fill("not-a-real-query-12345");
  await expect(
    page.getByText("No results found.", { exact: false }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.keyboard.press("Meta+k");
  await input.fill("Number of Islands");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/problems\?problem=number-of-islands/);
  await expect(
    page.getByRole("link", { name: "Practice on LeetCode" }),
  ).toHaveAttribute("href", "https://leetcode.com/problems/number-of-islands/");
  await page.keyboard.press("Control+k");
  await input.fill("Study activity");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/dashboard#activity/);
});

test("due reviews record once and persist their next scheduled date", async ({
  page,
}) => {
  await page.goto("/dashboard");
  const reviewButton = page
    .locator(".revision-panel .review-action:not([disabled])")
    .first();
  await expect(reviewButton).toBeVisible();
  await reviewButton.click();
  const title = await page
    .getByRole("dialog")
    .locator(".revision-session-heading h2")
    .innerText();
  await page.getByRole("button", { name: "I reviewed this" }).click();
  await expect(page.locator(".review-notice")).toContainText("review recorded");
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("grindboard:public-demo:v1")!),
  );
  const revisions = stored.workspaces.demo.revisions as {
    problemId: string;
    lastReviewedOn: string | null;
    nextReviewOn: string;
  }[];
  const recorded = revisions.find(
    (record) =>
      record.lastReviewedOn === new Date().toLocaleDateString("en-CA"),
  );
  expect(recorded, title).toBeTruthy();
  await page.reload();
  const storedAfter = await page.evaluate(() =>
    localStorage.getItem("grindboard:public-demo:v1"),
  );
  expect(JSON.parse(storedAfter!).workspaces.demo.revisions).toEqual(revisions);
});

test("desktop sidebar collapse and expansion persist across reloads", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(page.locator(".desktop-sidebar")).toHaveClass(/is-collapsed/);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Expand sidebar" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Notes", exact: true }).hover();
  await expect(page.getByRole("tooltip", { name: "Notes" })).toBeVisible();
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  await expect(page.locator(".desktop-sidebar")).not.toHaveClass(
    /is-collapsed/,
  );
});

test("mobile drawer supports navigation, focus trapping, and Escape", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Open navigation" }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  for (let step = 0; step < 16; step++) {
    await page.keyboard.press("Tab");
    expect(
      await drawer.evaluate((element) =>
        element.contains(document.activeElement),
      ),
    ).toBe(true);
  }
  await drawer.getByRole("link", { name: "Notes", exact: true }).click();
  await expect(page).toHaveURL(/\/notes$/);
  await expect(drawer).toHaveCount(0);
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(
    drawer.getByRole("link", { name: "Notes", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Open navigation" }),
  ).toBeFocused();
});

test("dashboard has no page overflow at all requested widths and matches the desktop composition", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Where you stand" }),
  ).toBeVisible();
  for (const width of [1600, 1440, 1280, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => document.fonts.ready);
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);
    await page.screenshot({
      path: `.cache/screenshots/dashboard-${width}.png`,
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 1600, height: 1000 });
  expect(
    await page
      .locator(".desktop-sidebar")
      .evaluate((element) => element.getBoundingClientRect().width),
  ).toBe(250);
  expect(
    await page
      .locator(".topbar")
      .evaluate((element) => element.getBoundingClientRect().height),
  ).toBe(78);
  await page.screenshot({ path: ".cache/screenshots/dashboard-1600x1000.png" });
});

test("dashboard, search, and task dialog pass automated accessibility checks", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Your prep, in motion." }),
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "Add your own task" }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+k");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
