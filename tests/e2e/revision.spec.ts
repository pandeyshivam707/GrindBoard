import { test, expect, cloudWorkspace } from "./fixtures";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function switchMode(page: Page, mode: "Fresh" | "Demo") {
  await page
    .getByRole("button", { name: "Switch workspace", exact: true })
    .last()
    .click();
  await page
    .getByRole("menuitemradio", { name: new RegExp(`^${mode} workspace`) })
    .click();
}
async function prepareDue(page: Page) {
  // Exercise normal problem mutations, not seeded rows or mocked review success.
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  await page.clock.setFixedTime(yesterday);
  await page.goto("/problems");
  await switchMode(page, "Fresh");
  for (const title of ["Two Sum", "Contains Duplicate"]) {
    await page
      .getByRole("combobox", { name: `Status for ${title}`, exact: true })
      .selectOption("solved");
    await expect(
      page.getByRole("combobox", { name: `Status for ${title}`, exact: true }),
    ).toHaveValue("solved");
  }
  await page.clock.setFixedTime(now);
  await page.goto("/revision");
  await expect(page.getByTestId("revision-due-today")).toHaveText("2");
}

test("personal review journey: solve, schedule, filter, skip, confirm once, refresh and retrieve in another browser", async ({
  page,
  browser,
}) => {
  test.setTimeout(60_000);
  await prepareDue(page);
  await page
    .getByRole("searchbox", { name: "Search review titles" })
    .fill("not-a-question");
  await expect(
    page.getByRole("heading", { name: "No matching problems" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByRole("button", { name: "Start reviewing" }).click();
  const session = page.getByRole("dialog", { name: "Revision session" });
  await expect(
    session.getByRole("heading", { name: "Contains Duplicate", exact: true }),
  ).toBeVisible();
  const before = (await cloudWorkspace(page)).workspaces.fresh;
  await session.getByRole("button", { name: "Not yet", exact: true }).click();
  await expect(
    session.getByRole("heading", { name: "Two Sum", exact: true }),
  ).toBeVisible();
  expect((await cloudWorkspace(page)).workspaces.fresh).toEqual(before);
  const popup = page.waitForEvent("popup");
  await session
    .getByRole("link", { name: "Open problem", exact: false })
    .click();
  const details = await popup;
  await expect(
    details.getByRole("dialog", { name: "Two Sum", exact: true }),
  ).toBeVisible();
  await details.close();
  await session
    .getByRole("button", { name: "I reviewed this", exact: true })
    .dblclick();
  await expect(
    session.getByRole("status").filter({ hasText: "review recorded" }),
  ).toContainText("Next review:");
  await expect(
    session.getByText("1 of 2 completed", { exact: true }),
  ).toBeVisible();
  await session
    .getByRole("button", { name: "Close session", exact: true })
    .click();
  await expect(page.getByTestId("revision-completed-today")).toHaveText("1");
  await expect(page.getByTestId("revision-due-today")).toHaveText("1");
  await page.reload();
  await expect(page.getByTestId("revision-upcoming")).toHaveText("1");
  const stored = (await cloudWorkspace(page)).workspaces.fresh;
  expect(
    stored.events.filter((event) => event.kind === "revision"),
  ).toHaveLength(1);
  const device = await browser.newContext({
    baseURL: new URL(page.url()).origin,
  });
  try {
    const second = await device.newPage();
    await second.goto("/login");
    await second
      .getByLabel("Email address", { exact: true })
      .fill("student@example.test");
    await second
      .getByLabel("Password", { exact: true })
      .fill("Test-password-123");
    await second.getByRole("button", { name: "Sign in", exact: true }).click();
    await second.waitForURL("**/dashboard");
    await second.goto("/revision");
    await expect(second.getByTestId("revision-completed-today")).toHaveText(
      "1",
    );
    await expect(second.getByTestId("revision-due-today")).toHaveText("1");
    await second.goto("/account");
    await second.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(second).toHaveURL(/\/$/);
    await second.goto("/login");
    await second
      .getByLabel("Email address", { exact: true })
      .fill("other@example.test");
    await second
      .getByLabel("Password", { exact: true })
      .fill("Test-password-123");
    await second.getByRole("button", { name: "Sign in", exact: true }).click();
    await second.waitForURL("**/dashboard");
    await second.goto("/revision");
    await expect(second.getByTestId("revision-completed-today")).toHaveText(
      "0",
    );
    await expect(second.getByTestId("revision-due-today")).toHaveText("0");
    await expect(
      second.getByRole("heading", {
        name: "Start with a problem worth remembering.",
      }),
    ).toBeVisible();
  } finally {
    await device.close();
  }
});

test("uncertain network writes require reconciliation and never claim success", async ({
  page,
}) => {
  await prepareDue(page);
  await page.getByRole("button", { name: "Start reviewing" }).click();
  await page.route("**/rest/v1/rpc/workspace_complete_review", (route) =>
    route.abort("connectionfailed"),
  );
  const session = page.getByRole("dialog");
  await session
    .getByRole("button", { name: "I reviewed this", exact: true })
    .click();
  await expect(session.getByRole("alert")).toContainText(
    "could not be confirmed",
  );
  await expect(
    session.getByRole("button", { name: "I reviewed this", exact: true }),
  ).toBeDisabled();
  expect(
    (await cloudWorkspace(page)).workspaces.fresh.events.filter(
      (event) => event.kind === "revision",
    ),
  ).toHaveLength(0);
  await page.unroute("**/rest/v1/rpc/workspace_complete_review");
  await session.getByRole("button", { name: "Refresh review queue" }).click();
  await expect(
    session.getByRole("button", { name: "I reviewed this", exact: true }),
  ).toBeEnabled();
  await session
    .getByRole("button", { name: "I reviewed this", exact: true })
    .click();
  await expect(
    session.getByRole("status").filter({ hasText: "review recorded" }),
  ).toBeVisible();
});

test("offline confirmation is honest and never advances the due schedule", async ({
  page,
  context,
}) => {
  test.setTimeout(45_000);
  await prepareDue(page);
  await page.getByRole("button", { name: "Start reviewing" }).click();
  await context.setOffline(true);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "I reviewed this", exact: true })
    .click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "offline",
    { timeout: 20_000 },
  );
  await expect(
    page.getByRole("dialog").getByText("0 of 2 completed", { exact: true }),
  ).toBeVisible();
  await context.setOffline(false);
  expect(
    (await cloudWorkspace(page)).workspaces.fresh.events.filter(
      (event) => event.kind === "revision",
    ),
  ).toHaveLength(0);
  await page.getByRole("button", { name: "Refresh review queue" }).click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("button", { name: "I reviewed this", exact: true }),
  ).toBeEnabled();
});

test("a committed review with a lost response is reconciled without retry or false session credit", async ({
  page,
}) => {
  await prepareDue(page);
  let writes = 0;
  await page.route(
    "**/rest/v1/rpc/workspace_complete_review",
    async (route) => {
      writes++;
      const response = await route.fetch();
      expect(response.ok()).toBe(true);
      await route.abort("connectionfailed");
    },
  );
  await page.getByRole("button", { name: "Start reviewing" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "I reviewed this", exact: true })
    .click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "could not be confirmed",
  );
  await expect(
    page.getByRole("dialog").getByText("0 of 2 completed", { exact: true }),
  ).toBeVisible();
  expect(
    (await cloudWorkspace(page)).workspaces.fresh.events.filter(
      (event) => event.kind === "revision",
    ),
  ).toHaveLength(1);
  await page.unroute("**/rest/v1/rpc/workspace_complete_review");
  await page.getByRole("button", { name: "Refresh review queue" }).click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("heading", { name: "Two Sum", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("dialog").getByText("0 of 2 completed", { exact: true }),
  ).toBeVisible();
  expect(writes).toBe(1);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("revision-completed-today")).toHaveText("1");
});

test("account/workspace changes close stale sessions; Demo changes never enter personal history", async ({
  page,
}) => {
  await prepareDue(page);
  await page.getByRole("button", { name: "Start reviewing" }).click();
  await page.keyboard.press("Escape");
  await switchMode(page, "Demo");
  await page.getByRole("button", { name: "Start reviewing" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "I reviewed this", exact: true })
    .click();
  await expect(
    page.getByRole("dialog").getByText(/review recorded/),
  ).toBeVisible();
  expect(
    (await cloudWorkspace(page)).workspaces.fresh.events.filter(
      (event) => event.kind === "revision",
    ),
  ).toHaveLength(0);
  await page.keyboard.press("Escape");
  await switchMode(page, "Fresh");
  await expect(page.getByTestId("revision-completed-today")).toHaveText("0");
  await page.getByRole("button", { name: "Start reviewing" }).click();
  // Sign-out from another tab uses the existing auth broadcast/account guard.
  const other = await page.context().newPage();
  await other.goto("/settings");
  await other.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Revision session" }),
  ).toHaveCount(0);
  await other.close();
});

test("new-account empty state and future reviews cannot be completed early", async ({
  page,
}) => {
  await page.goto("/revision");
  await switchMode(page, "Fresh");
  await expect(
    page.getByRole("heading", {
      name: "Start with a problem worth remembering.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Start reviewing" }),
  ).toBeDisabled();
  await page.goto("/problems");
  await page
    .getByRole("combobox", { name: "Status for Two Sum", exact: true })
    .selectOption("solved");
  await expect(
    page.getByRole("combobox", { name: "Status for Two Sum", exact: true }),
  ).toHaveValue("solved");
  await page.goto("/revision");
  await expect(page.getByTestId("revision-upcoming")).toHaveText("1");
  await expect(
    page.getByRole("button", { name: "Start reviewing" }),
  ).toBeDisabled();
});

test("linked Markdown chooser opens the existing Focus Reader without recording a review", async ({
  page,
}) => {
  await prepareDue(page);
  await page.goto("/notes");
  for (const title of ["Recall source one", "Recall source two"]) {
    await page
      .getByRole("button", { name: "Create Note", exact: true })
      .click();
    const editor = page.getByRole("dialog", {
      name: "Create Markdown note",
      exact: true,
    });
    await editor.getByLabel("Note title", { exact: true }).fill(title);
    await editor
      .getByRole("textbox", { name: "Markdown source", exact: true })
      .fill(`# ${title}\n\nOriginal **source**.`);
    await editor
      .getByRole("combobox", { name: "Link a problem", exact: true })
      .selectOption("two-sum");
    await editor
      .getByRole("button", { name: "Save Markdown note", exact: true })
      .click();
    await expect(editor).toHaveCount(0);
  }
  await page.goto("/revision");
  await expect(page.getByText("2 linked notes", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Review Two Sum", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Read study notes for Two Sum", exact: true })
    .click();
  const popup = page.waitForEvent("popup");
  await page
    .getByRole("menuitem", { name: "Recall source one", exact: true })
    .click();
  const reader = await popup;
  await expect(
    reader
      .getByRole("heading", { name: "Recall source one", exact: true })
      .first(),
  ).toBeVisible();
  await expect(reader).toHaveURL(/\/notes\/.+\?from=two-sum/);
  await reader.close();
  expect(
    (await cloudWorkspace(page)).workspaces.fresh.events.filter(
      (event) => event.kind === "revision",
    ),
  ).toHaveLength(0);
  await expect(
    page.getByRole("dialog", { name: "Revision session" }),
  ).toBeVisible();
});

test("an open session reconciles solve retraction and does not count another browser's review as its own", async ({
  page,
  browser,
}) => {
  await prepareDue(page);
  const device = await browser.newContext({
    baseURL: new URL(page.url()).origin,
  });
  try {
    const second = await device.newPage();
    await second.goto("/login");
    await second
      .getByLabel("Email address", { exact: true })
      .fill("student@example.test");
    await second
      .getByLabel("Password", { exact: true })
      .fill("Test-password-123");
    await second.getByRole("button", { name: "Sign in", exact: true }).click();
    await second.waitForURL("**/dashboard");
    await page.getByRole("button", { name: "Start reviewing" }).click();
    await second.goto("/revision");
    await second
      .getByRole("button", { name: "Review Contains Duplicate", exact: true })
      .click();
    await second
      .getByRole("dialog")
      .getByRole("button", { name: "I reviewed this", exact: true })
      .click();
    await expect(
      second.getByRole("dialog").getByText(/review recorded/),
    ).toBeVisible();
    // Explicit refresh reconciles the still-open first session using actual SQL data.
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "I reviewed this", exact: true })
      .click();
    await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
      "changed elsewhere",
    );
    await page.getByRole("button", { name: "Refresh review queue" }).click();
    await expect(
      page
        .getByRole("dialog")
        .getByRole("heading", { name: "Two Sum", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("dialog").getByText("0 of 2 completed", { exact: true }),
    ).toBeVisible();
    await second.keyboard.press("Escape");
    await second.goto("/problems");
    await second
      .getByRole("combobox", { name: "Status for Two Sum", exact: true })
      .selectOption("not-started");
    await expect(
      second.getByRole("combobox", { name: "Status for Two Sum", exact: true }),
    ).toHaveValue("not-started");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "I reviewed this", exact: true })
      .click();
    await page.getByRole("button", { name: "Refresh review queue" }).click();
    await expect(
      page.getByRole("dialog").getByText("0 of 2 completed", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("dialog").getByText(/no longer due or eligible/),
    ).toBeVisible();
    expect(
      (await cloudWorkspace(page)).workspaces.fresh.events.filter(
        (event) => event.kind === "revision",
      ),
    ).toHaveLength(1);
  } finally {
    await device.close();
  }
});

test("midnight rollover invalidates an old session without writing reviews", async ({
  page,
}) => {
  await page.goto("/revision");
  await page.getByRole("button", { name: "Start reviewing" }).click();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  await page.clock.setFixedTime(tomorrow);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(
    page.getByRole("dialog").getByText(/A new calendar day has started/),
  ).toBeVisible();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("button", { name: "I reviewed this", exact: true }),
  ).toHaveCount(0);
});

test("archived personal problems retain notes, history and review eligibility", async ({
  page,
}) => {
  const now = new Date();
  const past = new Date(now);
  past.setDate(past.getDate() - 3);
  await page.clock.setFixedTime(past);
  await page.goto("/problems");
  await switchMode(page, "Fresh");
  await page.getByRole("button", { name: "Add Problem", exact: true }).click();
  const add = page.getByRole("dialog", {
    name: "Add personal question",
    exact: true,
  });
  await add
    .getByLabel("Problem title", { exact: true })
    .fill("Personal recall with retained archived history");
  await add
    .getByRole("combobox", { name: "Topic", exact: true })
    .fill("Personal practice");
  await add
    .getByRole("combobox", { name: "Initial progress", exact: true })
    .selectOption("solved");
  await add
    .getByRole("textbox", { name: /Quick personal notes/ })
    .fill("Do not reveal before recall.");
  await add.getByRole("button", { name: "Add question", exact: true }).click();
  const details = page.getByRole("dialog", {
    name: "Personal recall with retained archived history",
    exact: true,
  });
  await expect(details).toBeVisible();
  await details
    .getByRole("button", { name: "Archive question", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", {
      name: "Archive personal question?",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("dialog", { name: "Archive personal question?", exact: true })
    .getByRole("button", { name: "Archive question", exact: true })
    .click();
  await page.clock.setFixedTime(now);
  await page.goto("/revision");
  await expect(page.getByTestId("revision-overdue")).toHaveText("1");
  await expect(
    page.locator(".revision-queue-list").getByText("Archived", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Start reviewing" }).click();
  await expect(
    page.getByRole("dialog").getByRole("link", { name: /Open personal notes/ }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("dialog")
      .getByText("Do not reveal before recall.", { exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "I reviewed this", exact: true })
    .click();
  await expect(
    page.getByRole("dialog").getByText("1 of 1 completed", { exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("heading", { name: "A little more remembered.", exact: true }),
  ).toBeVisible();
  const saved = (await cloudWorkspace(page)).workspaces.fresh;
  expect(saved.customProblems[0].archived).toBe(true);
  expect(saved.events.filter((event) => event.kind === "solve")).toHaveLength(
    1,
  );
  expect(
    saved.events.filter((event) => event.kind === "revision"),
  ).toHaveLength(1);
});

test("revision and focus session are responsive and accessible at all target widths", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto("/revision");
  for (const width of [1600, 1440, 1280, 768, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    await expect(
      page.getByRole("heading", { name: "Revision", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `.cache/screenshots/revision-${width}.png`,
      fullPage: true,
    });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.getByRole("button", { name: "Start reviewing" }).click();
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("button", { name: "I reviewed this", exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: `.cache/screenshots/revision-session-${width}.png`,
    });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "Start reviewing" }),
    ).toBeFocused();
  }
});
