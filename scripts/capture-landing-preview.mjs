import { chromium, expect } from "@playwright/test";
import { readFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

// Use Next.js's existing image encoder; no new runtime dependency is required.
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");
const snapshot = JSON.parse(
  readFileSync(
    new URL("../src/components/landing/demo-snapshot.json", import.meta.url),
    "utf8",
  ),
);
const output = fileURLToPath(new URL("../public/images/", import.meta.url));
mkdirSync(output, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
    : {}),
});
try {
  // A new context never reads or overwrites the user's actual browser workspace.
  const context = await browser.newContext({
    viewport: { width: 1600, height: 1080 },
    timezoneId: snapshot.timezone,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(`${snapshot.date}T09:30:00+05:30`));
  await page.goto(
    `${process.env.GRINDBOARD_PREVIEW_URL || "http://127.0.0.1:3000"}/dashboard`,
  );
  await expect(
    page.getByRole("heading", { name: "Your prep, in motion." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Switch workspace" }).last().click();
  await page.getByRole("menuitemradio", { name: /^Demo workspace/ }).click();
  await expect(page.getByTestId("solved-count")).toHaveText("14 / 370");
  await page.getByRole("heading", { name: "Your prep, in motion." }).click();
  await page.evaluate(() => document.fonts.ready);
  const settle = () =>
    page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
  await settle();
  await sharp(await page.screenshot())
    .webp({ lossless: true, effort: 6 })
    .toFile(`${output}dashboard-demo.webp`);
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(
    page.getByRole("button", { name: "Open navigation" }),
  ).toBeVisible();
  await settle();
  await sharp(await page.screenshot())
    .webp({ lossless: true, effort: 6 })
    .toFile(`${output}dashboard-demo-mobile.webp`);
  console.log(
    "Captured real desktop and mobile Demo Workspace previews as lossless WebP images.",
  );
} finally {
  await browser.close();
}
