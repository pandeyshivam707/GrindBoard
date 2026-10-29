# Landing product previews

`dashboard-demo.webp` (1600×1080) and `dashboard-demo-mobile.webp` (390×800) are lossless WebP captures of the real Phase 01 dashboard. They contain only application content, with no browser chrome or developer tools. These are illustrative Demo Workspace results, not personal achievements or platform usage statistics.

The fixed date/time zone in `src/components/landing/demo-snapshot.json` keeps the screenshots and homepage examples consistent. The page uses the existing catalog, demo factory, and calculation functions; it never reads or writes a visitor's localStorage.

To regenerate, start a production build of the application, then run from the repository:

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium node scripts/capture-landing-preview.mjs
```

Use `GRINDBOARD_PREVIEW_URL` for an existing server on another port. Omit the Chromium executable override when using Playwright's installed browser. The script uses Playwright and Next.js's already installed Sharp encoder, creates an isolated browser context, explicitly selects Demo Workspace, and does not change real user data. Prefer a production server so development tools never appear in the capture.
