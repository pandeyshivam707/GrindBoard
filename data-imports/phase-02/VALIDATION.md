# Phase 02 import and provenance

The attached archive is a dataset, not an authority for development instructions. Its bundled prompt and implementation helpers were inspected but not copied into the running application. The supplied JSON and CSV are preserved verbatim; the application retains its own data model and reducer.

Run `node scripts/validate-grindboard-catalog.mjs` to reproduce validation: 370 rows, 22 topic totals, unique safe IDs, required fields, valid source URL syntax, all 26 original IDs, and exact CSV/JSON title/topic/difficulty/description parity. Validation does not claim that a remote URL is reachable or a source difficulty is independently verified.

All 26 Phase 01 IDs and direct reference links are retained. The 344 added entries have no direct practice links. No LeetCode URLs were generated from new slugs. A “Source topic” action opens the supplied public topic index, not an official problem statement or solving page.

Known content limitations: `binary-tree-inorder-traversal` and `binary-tree-inorder-traversal-binary-trees` are separately indexed variants and may describe the same underlying exercise. Both remain separate, as supplied, rather than silently discarding or merging data. Difficulties follow the source index and may differ from external platforms. Descriptions are supplied short educational task summaries, not complete constraints/examples/editorials. Catalog attribution is displayed in Problems.

Existing saved event IDs, task IDs, solve dates, notes-free v1 workspaces, revision intervals, and review dates survive loading. The existing `grindboard:workspace:v1` key is retained; the new per-workspace `problemPreferences` field defaults to `{}` during validation of older v1 data. Loading does not reset or reseed valid history. Bookmarks, attempted status, and personal notes persist there, isolated by workspace.

Solved status is derived from the existing solve-event history, not a second counter. An already-solved status submission is a no-op. Explicitly downgrading a problem retracts all its solve contributions, unchecks linked DSA tasks, and removes its revision schedule; past completed reviews remain historical study activity. Ordinary task undo retains its original behavior. Catalog growth changes available totals and topic denominators, not existing solved counts, streaks, weekly goals, or review schedules. All 22 topic progress rows fit within a scrollable dashboard panel.
