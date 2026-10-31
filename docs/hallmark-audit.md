# Hallmark installation and design audit

Date: 31 October 2026. Application baseline: `1763b8891ed9d6bf2fc9ae6428f39e3bc43eaaf8`. Scope: **audit only**. No application UI, functionality, Auth, Supabase, user records, schema or production server changes were made. No commit, push or deployment is part of this audit.

## Installation and invocation

Reviewed upstream README, full SKILL.md, audit/redesign instructions, Codex harness/app-screen guidance and the audit gates. Upstream: https://github.com/Nutlope/hallmark, snapshot `4f6a46c6dc325d40ab268c93e25c7b96676ebccd`, Hallmark v2.0.0, MIT. The installed SKILL.md matches the reviewed snapshot byte-for-byte. Preserve the included LICENSE.

Used the documented skills installer without the global flag:

```sh
npx --yes skills add nutlope/hallmark --skill hallmark --agent codex --copy --yes
```

It installed the complete 183-file, approximately 7.1 MiB skill at `.agents/skills/hallmark/` and created `skills-lock.json` (source and computed content hash). No app dependency, global skill, global package or Claude edit-time hook was installed. The upstream clone installer targets home directories and was deliberately not used. Browser tooling was installed only under ignored `.cache/hallmark-tools/`, not package.json or package-lock.json.

**Verified:** standard project-scoped Codex skill path and valid metadata; official installer selected Codex; all 101 reference files pass `refcheck`; theme validation passes; audit scripts execute successfully and produce findings. This agent explicitly read and applied Hallmark's audit instructions, stopping before any fixes or redesign.

**Discovery limitation:** the current executor skill catalog did not refresh to list the new filesystem skill. A fresh Codex app-server metadata request timed out, and the proxy reported a missing `/home/agent/.codex/app-server-control/app-server-control.sock`. No configuration, permissions or sandbox settings were changed to work around this. Automatic picker discovery is therefore **not verified**, rather than assumed. Reopen a Codex session in this repository and invoke:

```text
$hallmark audit src/components/dashboard
$hallmark audit src/components/problems
$hallmark audit src/components/revision
```

Confirm that it resolves `.agents/skills/hallmark/SKILL.md`. In a cloud harness that does not expose local skills in its picker, explicitly ask it to read that file and follow its audit mode. The skill is agent instructions plus scripts, not a standalone executable named `hallmark audit`.

## Pre-flight and evidence

Preserve Inter/Georgia, forest green/lime/off-white, white bordered cards, the approved 250px sidebar, 78px topbar, existing routes and responsive conventions. Introduce no new theme or UI. `AGENTS.md` and `design-references/{dashboard,problems,revision}.png` were inspected; the HTML reference styles were reviewed against current source. Reference mockup figures are not actual application statistics.

Reviewed existing local screenshots: `cloud-dashboard-{1600,390}.png`, `problems-refined-{1600,390}.png`, `revision-{1600,1440,1280,768,390}.png` and `revision-session-390.png` under `.cache/screenshots/`. These are **existing prior-check artifacts**, not fresh audit captures. Some Problems captures include focused Skip-to-content/scroll positioning; that is not treated as a confirmed new layout defect.

Ran Hallmark static audits separately with `--scope app --genre modern-minimal --render --json`, including each component folder and its stylesheet. Raw reports: `.cache/hallmark-{dashboard,problems,revision}.json`.

| Target | Raw FAIL | Raw REFLEX | WARN |
| --- | ---: | ---: | ---: |
| Dashboard + shared styles | 189 | 148 | 12 |
| Problems + Problems styles | 94 | 70 | 2 |
| Revision + Revision styles | 72 | 56 | 4 |

These are **Hallmark rule matches, not counts of confirmed accessibility failures**. They are not additive across routes: shared CSS, inherited rules, missing Hallmark stamps, literal tokens and stylistic bans dominate the counts. The shared stylesheet also contains selectors for other application surfaces, so not every match belongs to the audited route.

A combined `--render --before` run against the three localhost routes produced `.hallmark/before.txt` and a **static-only** inventory in `before.json`. Its 370 FAIL / 271 REFLEX / 16 WARN are likewise raw matches, not a rendered verdict. Chromium failed during sandbox/crashpad startup, so no Hallmark browser gates or fresh contrast/overflow measurements passed. The preview used only isolated loopback configuration and guest Demo, never a hosted Supabase project. No sandbox or TLS protections were weakened. The temporary preview was stopped.

## Four-line reads

**Dashboard:** students choose the next practice task and check progress. Keep the familiar four-stat/two-column shell, real heatmap and restrained palette. The main weakness is tiny supporting text and several repeated motivational labels, not the brand. Mobile task/review hit areas deserve measurement; no critical break is established by this static audit.

**Problems:** students find a question and record progress. Keep real titles/descriptions, table scanning, status labels, filters and rightmost linked-note action. Promotional copy, summary repetition and wrapping filters postpone the working list on phones. The explicitly scrollable wide table makes progress/actions less discoverable, without necessarily causing whole-page overflow.

**Revision:** students identify due work and recall before consulting notes. Keep oldest-due ordering, honest counts, linked readers and confirmed-only review saves. Explanations and secondary panels can compete with the queue, while small metadata is denser than Problems. The phone dialog is correctly scrollable, but confirmation controls fall below its initial viewport.

## Prioritized recommendations — proposals only

No P0 defect is confirmed. P1 means high daily-use impact, not a claimed WCAG failure. **Polish** retains structure; **layout refinement** needs separate approval.

| Priority | Finding and evidence | Lightest proposed improvement |
| --- | --- | --- |
| P1 | **Dashboard mobile readability.** `src/styles/globals.css:1957` uses 10px task titles and 8px task metadata; `:2046` uses 10px review titles and 8px metadata/due labels. Revision metadata is often 11–12px (`src/styles/revision.css:141`). Problems already uses larger 15px titles/13px descriptions (`src/styles/problems.css:483,512`). | Polish: establish a coherent functional text scale within the existing Inter family; test task/review titles around 13–14px and secondary text around 12px. Preserve desktop shell dimensions and avoid indiscriminately enlarging every label. |
| P1 | **Phone Problems actions require sideways discovery.** `src/styles/problems.css:413` explicitly scrolls a table with `min-width:1000px` at `:421`. The phone screenshot initially exposes titles, not progress/bookmarks/notes. The scroll hint exists; this is a usability trade-off, not proof of page overflow. | Layout refinement: evaluate a sticky identifying column plus a visible action affordance, or a compact mobile row with details disclosure. Retain all fields, status behavior and action order; do not simply hide columns. |
| P1 | **Phone review confirmation is below the initial dialog viewport.** `.revision-session.dialog-content` caps height (`src/styles/revision.css:360`); actions follow prompts, resources and explanation (`src/components/revision/revision-session.tsx:172,203`). Existing 390px capture shows the action area below the fold. | Polish/layout refinement: test a reserved, sticky action footer with appropriate safe-area padding, or shorten repeated helper copy. Preserve scrolling, focus trap, Close/Skip controls and confirmed-only saves. Scrolling itself is not a defect. |
| P1 | **Small touch controls warrant measurement.** Mobile task checkboxes are 20px (`src/styles/globals.css:1963`), review controls 28×34px (`:2056`), and Revision pagination has 36px minimum height (`src/styles/revision.css:312`). CSS box size alone does not prove effective target size or a WCAG violation. | Polish: measure hit rectangles and spacing; where needed expand invisible hit areas toward 44px without enlarging every icon or overlapping adjacent controls. |
| P2 | **Problems working content starts late on phones.** The explanatory banner and duplicated totals (`src/styles/problems.css:2,41,68`), attribution paragraph, stacked filters and wrapping tabs (`:879`) fill considerable space before rows. | Layout refinement: reduce banner height on mobile, consolidate duplicate progress figures, and retain a concise visible attribution with optional detail disclosure. Keep every count truthful and every filter available. |
| P2 | **Dashboard topic discovery is subtle.** `src/components/dashboard/topic-panel.tsx:30` constrains the 22-topic list to 185px with internal scrolling. | Polish: add a quiet “22 topics”/scroll cue or an explicit expand affordance, retaining the approved card footprint and existing accessible region. Do not show invented completion data. |
| P2 | **Revision priorities on narrow screens.** History is inside the main column before the upcoming sidebar (`src/components/revision/revision-page.tsx:442,445`); layout collapses to one column (`src/styles/revision.css:535`). | Layout refinement: consider queue → next review/upcoming → history on phones, keeping desktop composition unchanged. Keep past activity bounded and distinguish actual completed reviews from unique solved problems. |
| P2 | **Color and spacing maintenance is fragmented.** Repeated literal greens, borders and gaps in `src/styles/problems.css:2` and `src/styles/revision.css:17,38,46` coexist with existing root tokens (`src/styles/globals.css:10`). | Polish/maintenance: consolidate identical existing values into semantic tokens without changing their appearance. Do not swap palettes or introduce a Hallmark theme. |
| P3 | **Metric alignment can improve.** `.stat-number` lacks tabular numerals (`src/styles/globals.css:587`); Hallmark flags F6. Problems banner figures already use them (`src/styles/problems.css:62`). | Finish polish: consider `font-variant-numeric:tabular-nums` on changing metrics, preserving Inter and current sizes. |

## Findings not promoted to mandatory fixes

- Gates 38i/38iii, 54, 63 and 67 dislike italic emphasis, eyebrows, separators/arrows and tracked caps. GrindBoard's references intentionally contain these. Keep the approved identity; reduce repetition only if it improves hierarchy. Hallmark's own Floor labels do not override the user's constraints.
- Gate 20 requests Hallmark CSS stamps. They are installation bookkeeping, not product quality; none were added to application styles.
- Gates 34/50 can flag viewport units or grid syntax before proving overflow. Existing containment/scrolling needs runtime inspection, not blanket `overflow-x:clip`, which could hide real defects.
- Gate 40's static 4.5:1 warnings include colored icon tiles and disabled controls. Text thresholds, essential icon thresholds and disabled/decorative exemptions differ. Do not label these confirmed text contrast failures without checking computed colors, role and state. In particular `.orange` at `globals.css:577` deserves review if used as an essential icon, but decorative icons beside complete text labels are not automatically failures.
- Four statistic cards, restrained icon tiles, white cards, a green sidebar and the activity heatmap are useful established app conventions. Do not remove them to satisfy a marketing-page taste rule. No photographs, alternate display font, hero redesign or arbitrary screen word budget is recommended.
- Existing success messages are backed by the application's persistence contract; static detection of copy/handlers is not evidence of a fake save. Keep conflict, error and uncertain-save feedback, even when a generic anti-toast rule dislikes it.

## Installation files and verification boundary

Recommended to commit for future Codex Cloud sessions: `.agents/skills/hallmark/**` (complete upstream payload and license), `skills-lock.json`, the small Hallmark guidance in `AGENTS.md`, `docs/hallmark-audit.md`, `eslint.config.mjs`'s narrowly scoped vendor exclusion, and `.hallmark/.gitignore`. **No commits were created here.**

Do not commit generated preflight caches, before inventories, screenshots, raw findings, tool dependencies or temporary clones. Hallmark generated `.hallmark/.gitignore`; it also ignores this audit's preflight cache. `.cache/` is already ignored. The upstream snapshot should be reviewed when deliberately updating the skill; the installer lock hash records content, not a promise that a later unpinned reinstall fetches the same commit.

Application lint initially failed solely on eight unused-variable warnings in vendored Hallmark scripts. The vendor directory alone is excluded from app lint, without editing Hallmark or weakening application rules. Reference/theme validation and application lint are the installation checks; no fresh application/browser, database or production verification is claimed by this audit. Prior Phase 04 results remain historical, not newly rerun results.

Suggested next phase, only after approval: fix mobile readability and target ergonomics first, then refine Problems' mobile information hierarchy and the review dialog footer. Preserve the brand and all current data/persistence behavior throughout.

## Separate setup-branch finalization — 31 October 2026

The preceding sections preserve the original audit and its verification limitations. Packaging was subsequently requested on `chore/hallmark-setup`, created from latest `origin/main` at `a9e3484d501eaa3009d89d4fd2ce631d8e3b3161`. All uncommitted installation/audit work was preserved in a temporary archive and retained Git stash before switching branches, then applied without conflicts. Raw audit artifacts remain local and ignored.

Every one of the 183 installed files, including LICENSE and bundled upstream theme assets, was compared byte-for-byte against Git blobs from audited Hallmark commit `4f6a46c6dc325d40ab268c93e25c7b96676ebccd`: all match. No upstream code was rewritten or silently updated. Bundled theme illustrations belong to the skill payload; generated application screenshots and browser/tool caches are excluded.

Fresh finalization checks:

| Check | Result |
| --- | --- |
| Hallmark reference validation | Passed across 101 reference files |
| Hallmark theme validation | All 50 passed |
| `npm run lint` | Passed; only vendored Hallmark is excluded |
| `npm run typecheck` | Passed |
| `npm test` | 168 tests passed across 14 files |
| `npm run build` | Passed with isolated loopback public configuration |
| Catalog validator / `npm run db:catalog` | Passed: 370 entries, 22 topics, all 26 legacy IDs |
| Scope review | No changes to app source, Auth, Supabase, app dependencies, CI or production configuration |

No browser, hosted database or production-server verification was rerun during finalization. The original automatic skill-picker discovery and Hallmark browser-rendering limitations remain accurately reported above. No merge or deployment is authorized. GitHub API requests to create a pull request were rejected with `Forbidden` through both GraphQL and REST in this environment; successful Git transport does not establish API access.
