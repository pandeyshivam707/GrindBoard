import { mkdir } from "node:fs/promises";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { test, expect, cloudWorkspace, cloudNotes } from "./fixtures";

const guide = "/roadmap/tcs";
const firstTopic = (page: Page) => page.locator(".roadmap-topic").first();
async function switchMode(page: Page, mode: "Fresh" | "Demo") {
  await page
    .getByRole("button", { name: "Switch workspace", exact: true })
    .last()
    .click();
  await page
    .getByRole("menuitemradio", { name: new RegExp(`^${mode} workspace`) })
    .click();
}
async function personal(page: Page) {
  await page.goto(guide);
  await switchMode(page, "Fresh");
  await expect(
    firstTopic(page).getByRole("button", {
      name: "Add study task",
      exact: true,
    }),
  ).toBeEnabled();
}
async function form(page: Page) {
  await firstTopic(page)
    .getByRole("button", { name: "Add study task", exact: true })
    .click();
  return page.getByRole("dialog", {
    name: "One small step for today",
    exact: true,
  });
}
async function login(page: Page, email = "student@example.test") {
  await page.goto("/login");
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Test-password-123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL("**/dashboard");
  await expect(page.getByTestId("solved-count")).toBeVisible();
}

test("all five roadmaps replace only the authorised placeholder and expose scoped sources", async ({
  page,
}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/roadmap");
  await expect(
    page.getByRole("heading", {
      name: "Preparation, with direction.",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator(".roadmap-company-card")).toHaveCount(5);
  await expect(page.locator(".placeholder-panel")).toHaveCount(0);
  for (const [slug, name] of [
    ["tcs", "TCS"],
    ["infosys", "Infosys"],
    ["capgemini", "Capgemini"],
    ["jpmorgan-chase", "JPMorgan Chase"],
    ["oracle", "Oracle"],
  ]) {
    await page.goto(`/roadmap/${slug}`);
    await expect(
      page.getByRole("heading", { name: `${name} preparation`, exact: true }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Main navigation" })
        .getByRole("link", { name: "Roadmap", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(
      breadcrumb.getByRole("link", { name: "Roadmap", exact: true }),
    ).toHaveAttribute("href", "/roadmap");
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(name);
    await expect(page.locator(".roadmap-stage")).toHaveCount(4);
    await expect(
      page.getByRole("heading", {
        name: "Official hiring information",
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.locator(".roadmap-sources")).toContainText("2026-11-04");
    await expect(page.getByText(/\d+%|\d+ rounds|\d+ LPA/)).toHaveCount(0);
    for (const link of await page.locator(".roadmap-sources a").all()) {
      await expect(link).toHaveAttribute("href", /^https:\/\//);
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
  }
  await page.goto("/roadmap/missing");
  await expect(
    page.getByRole("heading", { name: "Roadmap not found", exact: true }),
  ).toBeVisible();
  await page.goto("/analytics");
  await expect(page.locator(".placeholder-panel")).toBeVisible();
  expect(errors).toEqual([]);
});

test("track selection uses deep links and Back/Forward, with honest invalid states", async ({
  page,
}) => {
  await page.goto(guide);
  await page
    .getByLabel("Target track", { exact: true })
    .selectOption("digital-prime");
  await page.getByRole("button", { name: "View track", exact: true }).click();
  await expect(page).toHaveURL(/\/roadmap\/tcs\?track=digital-prime$/);
  await expect(page.getByLabel("Target track", { exact: true })).toHaveValue(
    "digital-prime",
  );
  await expect(page.locator(".roadmap-claims")).toContainText(
    "Advanced Coding",
  );
  await page.goBack();
  await expect(page.getByLabel("Target track", { exact: true })).toHaveValue(
    "nqt-foundation",
  );
  await page.goForward();
  await expect(page.getByLabel("Target track", { exact: true })).toHaveValue(
    "digital-prime",
  );
  await page.goto("/roadmap/infosys?track=specialist");
  await expect(page.getByLabel("Target track", { exact: true })).toHaveValue(
    "specialist",
  );
  await expect(page.locator(".roadmap-claims")).toContainText(
    "hands-on technical interviews",
  );
  for (const path of [
    "/roadmap/tcs?track=missing",
    "/roadmap/tcs?track=digital-prime&track=nqt-foundation",
    "/roadmap/oracle?track=missing",
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", {
        name: "That track isn’t available",
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.locator(".roadmap-stage")).toHaveCount(0);
  }
});

test("reading, opening real resources and cancelling leave all saved data unchanged", async ({
  page,
}) => {
  const before = await cloudWorkspace(page);
  const notes = await cloudNotes(page);
  const demo = await page.evaluate(() =>
    localStorage.getItem("grindboard:public-demo:v1"),
  );
  await page.goto("/roadmap");
  const task = await form(page);
  await task.getByRole("button", { name: "Cancel", exact: true }).click();
  await firstTopic(page)
    .getByRole("link", { name: /Contains Duplicate/ })
    .click();
  await expect(page).toHaveURL(/\/problems\?problem=contains-duplicate$/);
  await page.goto("/roadmap/oracle");
  await page.locator(".roadmap-stage").nth(2).locator("summary").click();
  await page
    .getByRole("link", { name: /Why a database may ignore an index/ })
    .click();
  await expect(page).toHaveURL(/\/core-cs\/dbms\/index-selection$/);
  await page.goto("/roadmap/oracle#oracle-development-technical-databases");
  const technical = page.locator("#oracle-development-technical");
  await expect(technical).toHaveAttribute("open", "");
  await technical.getByRole("link", { name: /SQL manual comparison/ }).click();
  await expect(page).toHaveURL(/\/core-cs\/sql\/practice\/left-join-counts$/);
  await page.goto("/roadmap/oracle");
  await page.locator(".roadmap-stage").nth(2).locator("summary").click();
  await page.getByRole("link", { name: /DBMS recall/ }).click();
  await expect(page).toHaveURL(/\/core-cs\/recall\?subject=dbms$/);
  await page.goto(guide);
  await firstTopic(page)
    .getByRole("link", { name: /Notes Library/ })
    .click();
  await expect(page).toHaveURL(/\/notes$/);
  expect(await cloudWorkspace(page)).toEqual(before);
  expect(await cloudNotes(page)).toEqual(notes);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("grindboard:public-demo:v1"),
    ),
  ).toBe(demo);
});

test("Demo tasks use editable defaults and persist through existing Dashboard editing without cloud changes", async ({
  page,
}) => {
  await page.goto(guide);
  const task = await form(page);
  await expect(task.getByLabel("Task name", { exact: true })).toHaveValue(
    "Trace and test a collection-based function in my main language",
  );
  await expect(task.getByLabel("Category", { exact: true })).toHaveValue("DSA");
  await expect(task.getByLabel("Practice link (optional)")).toHaveValue(
    `${new URL(page.url()).origin}/roadmap/tcs?track=nqt-foundation#tcs-foundation-foundation-programming`,
  );
  await expect(
    task.getByLabel("Link a catalog problem", { exact: false }),
  ).toHaveValue("");
  await task
    .getByLabel("Task name", { exact: true })
    .fill("My deliberate roadmap task");
  await task
    .getByLabel("Category", { exact: true })
    .selectOption("General study");
  await task.getByRole("button", { name: "Add task", exact: true }).click();
  await expect(task).toHaveCount(0);
  await expect(firstTopic(page).getByRole("status")).toContainText(
    "Demo workspace",
  );
  await page.reload();
  await page.goto("/dashboard");
  await expect(
    page.getByRole("checkbox", {
      name: "Complete My deliberate roadmap task",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "My deliberate roadmap task General study",
      exact: true,
    })
    .click();
  await expect(
    page
      .getByRole("dialog", { name: "Edit your task", exact: true })
      .getByLabel("Task name", { exact: true }),
  ).toHaveValue("My deliberate roadmap task");
  expect((await cloudWorkspace(page)).workspaces.fresh.tasks).toEqual([]);
});

test("a Demo storage failure keeps the task draft and never claims a durable save", async ({
  page,
  context,
}) => {
  await context.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === "grindboard:public-demo:v1")
        throw new DOMException("Storage quota reached", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await page.goto(guide);
  const bytes = await page.evaluate(() =>
    localStorage.getItem("grindboard:public-demo:v1"),
  );
  const task = await form(page);
  await task
    .getByLabel("Task name", { exact: true })
    .fill("Keep my Demo roadmap draft");
  await task.getByRole("button", { name: "Add task", exact: true }).click();
  await expect(task.getByRole("alert")).toBeVisible();
  await expect(task.getByLabel("Task name", { exact: true })).toHaveValue(
    "Keep my Demo roadmap draft",
  );
  await expect(firstTopic(page).getByRole("status")).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("grindboard:public-demo:v1"),
    ),
  ).toBe(bytes);
  expect((await cloudWorkspace(page)).workspaces.fresh.tasks).toEqual([]);
});

test("personal task success waits for an actual database receipt, survives another browser, and stays isolated", async ({
  page,
  browser,
}) => {
  test.setTimeout(90000);
  await personal(page);
  const before = (await cloudWorkspace(page)).workspaces.fresh;
  let release!: () => void, reached!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const committed = new Promise<void>((resolve) => {
    reached = resolve;
  });
  await page.route("**/rest/v1/rpc/workspace_save_task", async (route) => {
    const response = await route.fetch();
    reached();
    await held;
    await route.fulfill({ response });
  });
  try {
    const task = await form(page);
    await task
      .getByLabel("Task name", { exact: true })
      .fill("Personal roadmap study");
    await task.getByLabel("Category", { exact: true }).selectOption("Core CS");
    await task.getByRole("button", { name: "Add task", exact: true }).click();
    await committed;
    await expect(task).toBeVisible();
    await expect(
      page.getByText("Study task saved to your account.", { exact: true }),
    ).toHaveCount(0);
    release();
    await expect(task).toHaveCount(0);
    await expect(firstTopic(page).getByRole("status")).toContainText(
      "saved to your account",
    );
    const saved = (await cloudWorkspace(page)).workspaces.fresh;
    expect(saved.tasks).toHaveLength(1);
    expect(saved.tasks[0]).toMatchObject({
      title: "Personal roadmap study",
      category: "Core CS",
      problemId: null,
      completedOn: null,
    });
    expect(saved.events).toEqual(before.events);
    expect(saved.revisions).toEqual(before.revisions);
    const device = await browser.newContext({
      baseURL: new URL(page.url()).origin,
    });
    try {
      const other = await device.newPage();
      await login(other);
      await expect(
        other.getByRole("checkbox", {
          name: "Complete Personal roadmap study",
          exact: true,
        }),
      ).toBeVisible();
      await other
        .getByRole("checkbox", {
          name: "Complete Personal roadmap study",
          exact: true,
        })
        .click();
      await expect(
        other.getByRole("checkbox", {
          name: "Complete Personal roadmap study",
          exact: true,
        }),
      ).toBeChecked();
      const complete = (await cloudWorkspace(other)).workspaces.fresh;
      expect(complete.events).toHaveLength(1);
      expect(complete.events[0]).toMatchObject({
        kind: "task",
        problemId: null,
      });
      expect(complete.revisions).toEqual(before.revisions);
      await other.goto("/account");
      await other
        .getByRole("button", { name: "Sign out", exact: true })
        .click();
      await other.waitForURL("**/");
      await login(other, "other@example.test");
      await expect(
        other.getByRole("checkbox", {
          name: "Complete Personal roadmap study",
          exact: true,
        }),
      ).toHaveCount(0);
      expect(
        (await cloudWorkspace(other, "00000000-0000-4000-8000-000000000002"))
          .workspaces.fresh.tasks,
      ).toEqual([]);
    } finally {
      await device.close();
    }
    await switchMode(page, "Demo");
    await page.goto("/dashboard");
    await expect(
      page.getByRole("checkbox", {
        name: "Complete Personal roadmap study",
        exact: true,
      }),
    ).toHaveCount(0);
  } finally {
    release();
  }
});

test("uncertain writes preserve the draft, block false success and require deliberate recovery", async ({
  page,
}) => {
  await personal(page);
  await page.route("**/rest/v1/rpc/workspace_save_task", (route) =>
    route.abort("failed"),
  );
  const task = await form(page);
  await task
    .getByLabel("Task name", { exact: true })
    .fill("Keep my roadmap draft");
  await task.getByRole("button", { name: "Add task", exact: true }).click();
  await expect(task.getByRole("alert")).toContainText("could not be confirmed");
  await expect(task.getByLabel("Task name", { exact: true })).toHaveValue(
    "Keep my roadmap draft",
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
    firstTopic(page).getByRole("button", {
      name: "Add study task",
      exact: true,
    }),
  ).toBeEnabled();
});

test("a stale roadmap task cannot overwrite a newer task saved in another browser", async ({
  page,
  browser,
}) => {
  test.setTimeout(60000);
  await personal(page);
  const task = await form(page);
  await task
    .getByLabel("Task name", { exact: true })
    .fill("Stale roadmap draft");
  const device = await browser.newContext({
    baseURL: new URL(page.url()).origin,
  });
  try {
    const other = await device.newPage();
    await login(other);
    await other
      .getByRole("button", { name: "Add your own task", exact: true })
      .click();
    const current = other.getByRole("dialog", {
      name: "One small step for today",
      exact: true,
    });
    await current
      .getByLabel("Task name", { exact: true })
      .fill("Newer real task");
    await current
      .getByRole("button", { name: "Add task", exact: true })
      .click();
    await expect(current).toHaveCount(0);
    await task.getByRole("button", { name: "Add task", exact: true }).click();
    await expect(task.getByRole("alert")).toContainText("changed");
    await expect(task.getByLabel("Task name", { exact: true })).toHaveValue(
      "Stale roadmap draft",
    );
    expect(
      (await cloudWorkspace(page)).workspaces.fresh.tasks.map(
        (entry) => entry.title,
      ),
    ).toEqual(["Newer real task"]);
  } finally {
    await device.close();
  }
});

test("a delayed task response cannot cross an account boundary or announce another user's success", async ({
  page,
  context,
}) => {
  test.setTimeout(60000);
  await personal(page);
  let release!: () => void, reached!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const committed = new Promise<void>((resolve) => {
    reached = resolve;
  });
  await page.route("**/rest/v1/rpc/workspace_save_task", async (route) => {
    const response = await route.fetch();
    reached();
    await held;
    try {
      await route.fulfill({ response });
    } catch {
      /* Account change aborts the old request. */
    }
  });
  const other = await context.newPage();
  try {
    const task = await form(page);
    await task
      .getByLabel("Task name", { exact: true })
      .fill("Account A roadmap task");
    await task.getByRole("button", { name: "Add task", exact: true }).click();
    await committed;
    await other.goto("/account");
    await other.getByRole("button", { name: "Sign out", exact: true }).click();
    await other.waitForURL("**/");
    await login(other, "other@example.test");
    await expect(
      page.getByRole("button", { name: /^Other Student Personal/ }),
    ).toBeVisible();
    release();
    await expect(task).toHaveCount(0);
    await expect(
      page.getByText("Study task saved to your account.", { exact: true }),
    ).toHaveCount(0);
    expect(
      (await cloudWorkspace(page, "00000000-0000-4000-8000-000000000002"))
        .workspaces.fresh.tasks,
    ).toEqual([]);
    expect((await cloudWorkspace(page)).workspaces.fresh.tasks[0].title).toBe(
      "Account A roadmap task",
    );
  } finally {
    release();
    await other.close();
  }
});

test("roadmaps fit all requested widths with accessible navigation, disclosure and task controls", async ({
  page,
}) => {
  test.setTimeout(240000);
  await mkdir(".cache/company-roadmaps", { recursive: true });
  for (const width of [320, 390, 768, 1024, 1280, 1440, 1600]) {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 });
    for (const [name, path] of [
      ["overview", "/roadmap"],
      ["company", "/roadmap/infosys?track=specialist"],
    ]) {
      await page.goto(path);
      await expect(page.locator(".roadmap-page h1")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      for (const control of await page
        .locator(
          ".roadmap-page a, .roadmap-page button, .roadmap-page select, .roadmap-page summary",
        )
        .all()) {
        if (!(await control.isVisible())) continue;
        const bounds = await control.boundingBox();
        expect(bounds).not.toBeNull();
        if (bounds) {
          expect(bounds.x).toBeGreaterThanOrEqual(0);
          expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
          expect(
            bounds.height,
            (await control.getAttribute("href")) ??
              (await control.textContent()) ??
              "control",
          ).toBeGreaterThanOrEqual(44);
          expect(bounds.width).toBeGreaterThanOrEqual(44);
        }
      }
      await page.screenshot({
        path: `.cache/company-roadmaps/${name}-${width}.png`,
        fullPage: true,
      });
      await page.screenshot({
        path: `.cache/company-roadmaps/${name}-viewport-${width}.png`,
      });
      if ([390, 1600].includes(width))
        await page.locator(".roadmap-stages").screenshot({
          path: `.cache/company-roadmaps/${name}-study-stages-${width}.png`,
        });
      if ([390, 1600].includes(width))
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual(
          [],
        );
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole("button", { name: "Open navigation", exact: true })
    .click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("link", { name: "Roadmap", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("keyboard and text scaling preserve study navigation and deliberate task cancellation", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/roadmap/tcs?track=digital-prime");
  const practice = page.locator(".roadmap-stage").nth(1);
  await practice.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(practice).toHaveAttribute("open", "");
  const opener = practice
    .getByRole("button", { name: "Add study task", exact: true })
    .first();
  await opener.focus();
  await page.keyboard.press("Enter");
  const task = page.getByRole("dialog", {
    name: "One small step for today",
    exact: true,
  });
  await expect(task.getByLabel("Task name", { exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(task).toHaveCount(0);
  await expect(opener).toBeFocused();
  await page.addStyleTag({ content: "html { font-size: 125%; }" });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: ".cache/company-roadmaps/company-text-scaling-390.png",
    fullPage: true,
  });
  await expect(
    page.getByRole("link", { name: "All company paths", exact: true }).first(),
  ).toBeVisible();
  await page.goto("/roadmap");
  await page.addStyleTag({ content: "html { font-size: 200%; }" });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(
    await page
      .locator(".roadmap-stage-number")
      .first()
      .evaluate(
        (element) =>
          element.getBoundingClientRect().height <=
          Number.parseFloat(getComputedStyle(element).lineHeight) + 1,
      ),
  ).toBe(true);
  await page.screenshot({
    path: ".cache/company-roadmaps/overview-text-scaling-200-390.png",
    fullPage: true,
  });
});
