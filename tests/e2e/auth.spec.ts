import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {
  TEST_ACCOUNT_ID,
  TEST_STORAGE_KEY,
  TEST_NOTES_DATABASE,
  cloudWorkspace,
} from "./fixtures";

test.use({ viewport: { width: 1600, height: 1000 } });
test.beforeEach(async ({ page, request }) => {
  await request.post("http://127.0.0.1:54329/__test/reset");
  // Existing account-local bytes must remain untouched during the rollout.
  await page.addInitScript((key) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, "Legacy account bytes — do not adopt or overwrite");
  }, TEST_STORAGE_KEY);
});

async function login(
  page: Page,
  email = "student@example.test",
  password = "Test-password-123",
  next = "/dashboard",
) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${next.replace(/[?]/g, "\\?")}$`));
}
async function logout(page: Page) {
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
}

test("signed-out Demo stays public, private legacy data stays preserved and account routes require validation", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page.getByTestId("solved-count")).toHaveText("14 / 370");
  const legacy = await page.evaluate(() => {
    const seed = JSON.parse(localStorage.getItem("grindboard:public-demo:v1")!);
    seed.activeWorkspace = "fresh";
    seed.workspaces.fresh.displayName = "PRIVATE LEGACY PERSON";
    seed.workspaces.fresh.problemPreferences["two-sum"] = {
      attempted: false,
      bookmarked: true,
      notes: "PRIVATE LEGACY TEXT",
    };
    const raw = JSON.stringify(seed);
    localStorage.setItem("grindboard:workspace:v1", raw);
    return raw;
  });
  await page.reload();
  await expect(page.getByTestId("solved-count")).toHaveText("14 / 370");
  await expect(page.getByText(/PRIVATE LEGACY/)).toHaveCount(0);
  await page
    .getByRole("button", { name: "Switch workspace", exact: true })
    .last()
    .click();
  await expect(
    page.getByRole("menuitemradio", { name: /^Fresh workspace/ }),
  ).toBeDisabled();
  await expect(
    page.getByRole("menuitem", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);
  expect(
    await page.evaluate(() => localStorage.getItem("grindboard:workspace:v1")),
  ).toBe(legacy);
  const session = await page.request.get("/auth/session");
  expect((await session.json()).user).toBeNull();
  expect(session.headers()["cache-control"]).toContain("no-store");
  await page.goto("/dashboard");
  await page.screenshot({
    path: ".cache/screenshots/auth-signed-out-demo-1600.png",
    fullPage: false,
  });
});

test("login validates, toggles password visibility and reports neutral credential errors", async ({
  page,
}) => {
  await page.goto("/login?next=https://evil.example");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.locator(".auth-form-card").getByRole("alert"),
  ).toContainText("valid email");
  await page
    .getByLabel("Email address", { exact: true })
    .fill("unknown@example.test");
  await page.getByLabel("Password", { exact: true }).fill("not-correct");
  await page
    .getByRole("button", { name: "Show password", exact: true })
    .click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute(
    "type",
    "text",
  );
  await page
    .getByRole("button", { name: "Hide password", exact: true })
    .click();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.locator(".auth-form-card").getByRole("alert"),
  ).toContainText("We couldn't sign you in");
  await expect(page.getByLabel("Email address", { exact: true })).toHaveValue(
    "unknown@example.test",
  );
  await page.screenshot({ path: ".cache/screenshots/auth-error-1600.png" });
  await page
    .getByLabel("Email address", { exact: true })
    .fill("student@example.test");
  await page.getByLabel("Password", { exact: true }).fill("Test-password-123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("signup requires confirmation and a verified email link is single-use with a safe destination", async ({
  page,
  request,
}) => {
  await page.goto("/signup?next=/problems");
  await page.getByLabel("Display name", { exact: true }).fill("New student");
  const email = `signup-${Date.now()}@example.test`;
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Test-password-123");
  await page
    .getByLabel("Confirm password", { exact: true })
    .fill("does-not-match");
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(
    page.locator(".auth-form-card").getByRole("alert"),
  ).toContainText("Passwords do not match");
  await page
    .getByLabel("Confirm password", { exact: true })
    .fill("Test-password-123");
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "confirm your email before signing in",
  );
  expect(
    (await (await page.request.get("/auth/session")).json()).user,
  ).toBeNull();
  const flow = await request.post("http://127.0.0.1:54329/__test/flow", {
    data: { email, type: "signup" },
  });
  const { token } = await flow.json();
  await page.goto(
    `/auth/confirm?type=signup&token_hash=${token}&next=/problems`,
  );
  await expect(page).toHaveURL(/\/problems$/);
  await page.goto("/account");
  await expect(page.getByText(email, { exact: true }).first()).toBeVisible();
  await logout(page);
  await page.goto(
    `/auth/confirm?type=signup&token_hash=${token}&next=https://evil.example`,
  );
  await expect(page).toHaveURL(/\/login\?error=auth-link$/);
  await expect(
    page.locator(".auth-form-card").getByRole("alert"),
  ).toContainText("already used");
});

test("verified sessions restore after refresh, show real account information, and logout leaves local work intact", async ({
  page,
}) => {
  await login(page, undefined, undefined, "/account");
  await expect(
    page.getByRole("heading", { name: "Your account", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("student@example.test", { exact: true }).first(),
  ).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(/\/account$/);
  const session = await page.request.get("/auth/session");
  const body = await session.json();
  expect(body.user.id).toBe(TEST_ACCOUNT_ID);
  expect(JSON.stringify(body)).not.toMatch(/access_token|refresh_token/);
  await page.goto("/login");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByTestId("solved-count")).toHaveText("0 / 370");
  await page.goto("/problems?problem=two-sum");
  await page
    .getByLabel("Personal notes", { exact: true })
    .fill("Only this account should see this.");
  await page.getByRole("button", { name: "Save note", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect((await cloudWorkspace(page)).workspaces.fresh.problemPreferences["two-sum"].notes).toBe("Only this account should see this.");
  const saved = await page.evaluate(
    (key) => localStorage.getItem(key),
    TEST_STORAGE_KEY,
  );
  await page
    .getByRole("button", { name: "Switch workspace", exact: true })
    .last()
    .click();
  await expect(
    page.getByRole("menuitem", { name: "Account settings", exact: true }),
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({
    path: ".cache/screenshots/auth-account-menu-1600.png",
  });
  await page.keyboard.press("Escape");
  await logout(page);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), TEST_STORAGE_KEY),
  ).toBe(saved);
  await page.goto("/problems?problem=two-sum");
  await expect(page.getByLabel("Personal notes", { exact: true })).toHaveValue(
    "",
  );
});

test("two accounts cannot see one another's problem progress or original Markdown documents", async ({
  page,
}) => {
  await login(page);
  await page.goto("/problems?problem=two-sum");
  await page
    .getByRole("combobox", { name: "Progress status", exact: true })
    .selectOption("solved");
  await page
    .getByRole("button", { name: "Create Markdown note", exact: true })
    .click();
  const editor = page.getByRole("dialog", {
    name: "Create Markdown note",
    exact: true,
  });
  await editor
    .getByLabel("Note title", { exact: true })
    .fill("Account A private study");
  await editor
    .getByLabel("Markdown source", { exact: true })
    .fill("# Account A private study\n\nPreserve **original source**.\n");
  await editor
    .getByRole("button", { name: "Save Markdown note", exact: true })
    .click();
  await expect(editor).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.goto("/notes");
  const href = await page
    .getByRole("link", { name: "Account A private study", exact: true })
    .getAttribute("href");
  await logout(page);
  await login(page, "other@example.test");
  await expect(page.getByTestId("solved-count")).toHaveText("0 / 370");
  await page.goto("/notes");
  await expect(
    page.getByText("Account A private study", { exact: true }),
  ).toHaveCount(0);
  await page.goto(href!);
  await expect(
    page.getByRole("heading", { name: "Account A private study", exact: true }),
  ).toHaveCount(0);
  await logout(page);
  await login(page);
  await expect(page.getByTestId("solved-count")).toHaveText("1 / 370");
  await page.goto("/notes");
  await expect(
    page.getByRole("link", { name: "Account A private study", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => !!localStorage.getItem(key), TEST_STORAGE_KEY),
  ).toBe(true);
  expect(TEST_NOTES_DATABASE).toContain(TEST_ACCOUNT_ID);
});

test("recovery requests are neutral, expired links fail, valid reset updates the password and ends the local session", async ({
  page,
  request,
}) => {
  await page.goto("/reset-password");
  await expect(
    page.getByRole("button", { name: "Update password", exact: true }),
  ).toBeDisabled();
  await page.goto("/forgot-password");
  await page
    .getByLabel("Email address", { exact: true })
    .fill("unknown@example.test");
  await page
    .getByRole("button", { name: "Send reset link", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "If an account can receive",
  );
  await page.goto("/auth/confirm?type=recovery&token_hash=expired");
  await expect(page).toHaveURL(/\/forgot-password\?error=auth-link$/);
  const response = await request.post("http://127.0.0.1:54329/__test/flow", {
    data: { email: "recovery@example.test", type: "recovery" },
  });
  const { token } = await response.json();
  await page.goto(`/auth/confirm?type=recovery&token_hash=${token}`);
  await expect(page).toHaveURL(/\/reset-password$/);
  await page
    .getByLabel("New password", { exact: true })
    .fill("Replacement-test-password-123");
  await page
    .getByLabel("Confirm password", { exact: true })
    .fill("Replacement-test-password-123");
  await page
    .getByRole("button", { name: "Update password", exact: true })
    .click();
  await expect(page).toHaveURL(/\/login\?notice=password-updated$/);
  await expect(page.getByRole("status")).toContainText("password was updated");
  await login(page, "recovery@example.test", "Replacement-test-password-123");
});

test("OAuth cancellation, malformed callbacks, unsafe destinations and cross-site mutations fail safely", async ({
  page,
}) => {
  await page.goto("/login");
  await page
    .getByRole("button", { name: "Continue with Google", exact: true })
    .click();
  await expect(page).toHaveURL(/\/login\?error=auth-link$/);
  await expect(
    page.locator(".auth-form-card").getByRole("alert"),
  ).toContainText("cancelled");
  await page.goto("/auth/callback?code=invalid&next=//evil.example");
  await expect(page).toHaveURL(/\/login\?error=auth-link$/);
  const csrf = await page.request.post("/auth/action", {
    headers: { Origin: "https://evil.example" },
    data: { operation: "logout" },
  });
  expect(csrf.status()).toBe(403);
  const getLogout = await page.request.get("/auth/action");
  expect(getLogout.status()).toBe(405);
  await login(page, undefined, undefined, "/account");
  const account = await page.request.get("/account");
  expect(account.headers()["cache-control"]).toContain("no-store");
});

test("revoked or invalid sessions fail server validation and hide the previous account without deleting progress", async ({
  page,
  request,
}) => {
  await login(page);
  await expect(page.getByTestId("solved-count")).toHaveText("0 / 370");
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    TEST_STORAGE_KEY,
  );
  await request.post("http://127.0.0.1:54329/__test/revoke", {
    data: { userId: TEST_ACCOUNT_ID },
  });
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), TEST_STORAGE_KEY),
  ).toBe(before);
  await page.goto("/dashboard");
  await expect(page.getByTestId("solved-count")).toHaveText("14 / 370");
});

test("auth forms are responsive, keyboard accessible and consistent at desktop, tablet and phone widths", async ({
  page,
}) => {
  test.setTimeout(60000);
  for (const path of ["/login", "/signup", "/forgot-password"]) {
    await page.goto(path);
    for (const width of [1600, 1440, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.screenshot({
        path: `.cache/screenshots/auth-${path.slice(1)}-${width}.png`,
        fullPage: true,
      });
    }
  }
  await page.goto("/login");
  await page.getByLabel("Email address", { exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Password", { exact: true })).toBeFocused();
});

test("an expired access token is refreshed through the official SSR cookie path", async ({
  page,
  request,
}) => {
  const before = (
    await (await request.get("http://127.0.0.1:54329/__test/stats")).json()
  ).refreshCount;
  await login(page, "refresh@example.test");
  await expect(page.getByTestId("solved-count")).toHaveText("0 / 370");
  await page.reload();
  await page.goto("/account");
  await expect(
    page.getByText("refresh@example.test", { exact: true }).first(),
  ).toBeVisible();
  const after = (
    await (await request.get("http://127.0.0.1:54329/__test/stats")).json()
  ).refreshCount;
  expect(after).toBeGreaterThan(before);
  expect(
    (await page.request.get("/auth/session")).headers()["cache-control"],
  ).toContain("no-store");
});

test("signing out in another tab clears the previous account UI without erasing local work", async ({
  page,
  context,
}) => {
  await login(page);
  await expect(page.getByTestId("solved-count")).toHaveText("0 / 370");
  const other = await context.newPage();
  await other.goto("/account");
  await expect(
    other.getByText("student@example.test", { exact: true }).first(),
  ).toBeVisible();
  await logout(page);
  await expect(other).toHaveURL(/\/login\?next=%2Faccount$/);
  await expect(
    other.getByText("student@example.test", { exact: true }),
  ).toHaveCount(0);
  expect(
    await page.evaluate((key) => !!localStorage.getItem(key), TEST_STORAGE_KEY),
  ).toBe(true);
  await other.close();
});
