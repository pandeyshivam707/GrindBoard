import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("public links, sections, and workspace CTAs work without altering local data", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Less planning. More progress.",
    }),
  ).toBeVisible();
  const before = await page.evaluate(() => {
    // Keep a sentinel to detect unintended homepage access to workspace storage.
    localStorage.setItem(
      "grindboard:workspace:v1",
      "landing-preservation-check",
    );
    return localStorage.getItem("grindboard:workspace:v1");
  });
  const nav = page.getByRole("navigation", { name: "Public navigation" });
  for (const [label, id] of [
    ["Features", "features"],
    ["How it works", "how-it-works"],
    ["Preview", "preview"],
  ]) {
    await nav.getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect
      .poll(() =>
        page
          .locator(`#${id}`)
          .evaluate((element) =>
            Math.abs(element.getBoundingClientRect().top - 100),
          ),
      )
      .toBeLessThan(8);
  }
  await expect(
    page.getByRole("link", { name: "Explore Features" }),
  ).toHaveAttribute("href", "#features");
  for (const link of await page
    .getByRole("link", { name: /^(Open Workspace|Start preparing)$/ })
    .all()) {
    await expect(link).toHaveAttribute("href", "/dashboard");
  }
  await expect(
    page.getByRole("link", { name: "View the project on GitHub" }),
  ).toHaveAttribute("href", "https://github.com/pandeyshivam707/GrindBoard");
  await expect(
    page.getByText("The full Problems library is coming in a future phase.", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Progress is stored locally in your browser.", {
      exact: false,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("grindboard:workspace:v1")),
  ).toBe(before);
  await page.evaluate(() => localStorage.removeItem("grindboard:workspace:v1"));
  await page
    .getByRole("link", { name: "Start preparing", exact: true })
    .click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "Your prep, in motion." }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("mobile public menu supports keyboard, Escape, and section navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Page navigation" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.getByRole("menuitem", { name: "Features", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(
    page.getByRole("menuitem", { name: "How it works", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.click();
  await page.getByRole("menuitem", { name: "Features", exact: true }).click();
  await expect(page).toHaveURL(/#features$/);
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect
    .poll(() =>
      page
        .locator("#features")
        .evaluate((element) =>
          Math.abs(element.getBoundingClientRect().top - 100),
        ),
    )
    .toBeLessThan(8);
});

test("real product previews load crisply at every required viewport without page overflow", async ({
  page,
}) => {
  await page.goto("/");
  const preview = page.getByRole("img", {
    name: /^Actual Grindboard dashboard/,
  });
  for (const width of [1600, 1440, 1280, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => document.fonts.ready);
    await preview.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        preview.evaluate(
          (element: HTMLImageElement) =>
            element.complete && element.naturalWidth > 0,
        ),
      )
      .toBe(true);
    const actualSource = await preview.evaluate(
      (element: HTMLImageElement) => element.currentSrc,
    );
    expect(actualSource).toContain(
      width <= 600 ? "dashboard-demo-mobile.webp" : "dashboard-demo.webp",
    );
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({
      path: `.cache/screenshots/landing-${width}.png`,
      fullPage: true,
    });
    if (width === 1600)
      await page.screenshot({
        path: ".cache/screenshots/landing-desktop-hero.png",
      });
  }
});

test("homepage is accessible on desktop, mobile, and with the public menu open", async ({
  page,
}) => {
  const violations = async () =>
    (await new AxeBuilder({ page }).analyze()).violations.map((violation) => ({
      id: violation.id,
      nodes: violation.nodes.map((node) => ({
        target: node.target,
        issue: node.failureSummary,
      })),
    }));
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/");
  expect(await violations()).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await violations()).toEqual([]);
  await page.getByRole("button", { name: "Page navigation" }).click();
  expect(await violations()).toEqual([]);
});

test("reduced motion keeps anchor navigation instant and the hero CTA visible on mobile", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const hero = page.getByRole("region", {
    name: "Less planning. More progress.",
  });
  await expect(
    hero.getByRole("link", { name: "Open Workspace", exact: true }),
  ).toBeInViewport();
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
  ).toBe("auto");
  await page.getByRole("link", { name: "Explore Features" }).click();
  await expect(page).toHaveURL(/#features$/);
  await expect(
    page.getByRole("heading", { name: /Your effort deserves/ }),
  ).toBeInViewport();
});
