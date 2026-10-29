# Problems refinements and custom questions

The canonical JSON/CSV still contains exactly **370 curated problems, 22 topics and all 26 legacy IDs**. Personal questions are separate workspace records, never catalog mutations. There is no backend, authentication, direct-link research, new roadmap, or complete-workspace backup implementation in this change.

## Ownership and references

`features/problems/catalog.ts` is the shared resolver for Problems, Notes Library/editor, Focus Reader, global search, tasks, revisions and dashboard progress. Use it rather than the curated-only `PROBLEM_BY_ID` for workspace references. Reference resolution includes archived questions; active listing excludes them by default.

`Workspace.customProblems` stores `CustomProblem` metadata with `custom:<uuid>` IDs, `origin:custom`, title (120 characters), topic (60), difficulty, summary (1,200), optional HTTP(S) practice URL (2,048; no embedded credentials), archive flag and creation/update timestamps. The source-topic URL is empty; URLs are never derived from titles. Custom topic names extend the workspace's view, not the curated taxonomy. A workspace supports up to 1,000 retained personal questions, archived included.

Creation uses unique UUIDs and rejects collisions. Metadata edits require the expected `updatedAt` and preserve the ID/creation timestamp. Status, bookmarks and quick notes use the existing preferences and solve-event history, not another solved counter. A linked DSA task produces the same solve event/review flow for either origin.

Markdown documents keep their existing UUIDs, original source/filenames and compound `[workspace,id]` IndexedDB keys. A note can link to any combination of curated and same-workspace personal questions. Its structural schema accepts custom-ID syntax; the repository's injected workspace resolver validates genuine ownership before saving. Nonexistent or cross-workspace personal IDs are rejected. Existing syntactically valid notes with unavailable references are kept readable with a warning rather than deleted. Linking one note to multiple questions never duplicates the document.

## Progress scopes

| Scope          | Solved numerator                                | Total denominator                                                                 |
| -------------- | ----------------------------------------------- | --------------------------------------------------------------------------------- |
| Curated        | Unique known curated solves                     | Always 370                                                                        |
| Personal       | Unique known personal solves, archived included | All retained personal questions                                                   |
| Overall        | Curated + personal unique solves                | 370 + all retained personal questions                                             |
| Active library | Active curated + unarchived personal records    | Used for All problems/My Questions counts and pagination, not historical progress |

The dashboard shows overall totals and, when personal questions exist, a curated/personal breakdown. The compact banner displays both scopes. Archived records remain in historical totals and the banner explicitly explains this when needed. Weekly goals count unique first solves from either origin in the existing local Monday-based week. Study activity, streaks, undo and 1/3/7/14/30-day review scheduling reuse the existing rules. Creating an unsolved/attempted question, reading notes or editing metadata adds no study activity.

## Archive, restore and reset

Permanent individual-question deletion is intentionally not implemented. Confirmed Archive hides a personal question from active views and search; **Archived** provides a restorable view. IDs, event labels/history, linked tasks, bookmarks, quick notes, Markdown links and revision schedules are not erased. Existing schedules remain actionable. Focus Reader can return to an archived question and its notes remain editable/readable. Restore returns the same record to the active library.

Curated metadata cannot be edited or archived. Unlinking a Markdown document only removes the selected association, with confirmation, and keeps the underlying document. Explicit Settings reset removes the selected workspace's notes first, then its progress and personal questions. The other workspace is untouched; note-deletion failure stops that reset.

## Backward-compatible v1 → v2 migration

The discovery key remains **`grindboard:workspace:v1`** so installed browsers find their existing data. The new typed payload has `version:2`. Validation accepts valid v1, defaults only `customProblems:[]` (and the previously supported empty preferences default), preserves all old event/task IDs, solves, quick notes, bookmarks, schedules, goals and settings, and exposes v2 in memory. A valid v1 record is **not overwritten just by loading**; the next explicit state change saves v2. Recovery-copy protections for unreadable data remain unchanged. Duplicate IDs and unknown/cross-workspace custom references fail validation. Older app versions do not support the v2 payload: keep using the updated application after migration.

IndexedDB's database/store version and document shape do not change; there is no destructive note migration. Individual note-download UI and its unused export handler are removed, but original text and the versioned `NotesRepository.readCollection(workspace)` contract remain available for a future full backup. This is not a new JSON backup/restore feature. Storage failures use the existing in-memory-only progress warning; Markdown writes are confirmed only after their IndexedDB transaction commits. If question metadata becomes unavailable, linked note content is still retained and readable for repair.

## Direct reading and interface

Problems subscribes once per workspace to the shared document store and memoizes an index by linked question ID. No per-row IndexedDB connection/query is opened. BookOpen appears only for Markdown documents: one opens directly; multiple use a keyboard-navigable Radix chooser. All create/edit/link/unlink/delete operations update the shared collection immediately in the same tab. Fresh/Demo mode changes switch the collection, preventing stale indicators or cross-workspace documents. Other-tab changes still require browser refresh, as before.

Study Notes appear above Personal Notes in details. Quick text reminders are not auto-converted into Markdown. The existing detail and bookmark actions stay available. Individual document downloads are absent from the library, reader, attached notes and editor; copying code/text still works.

The Problems table uses larger, page-scoped type. The combined title and summary is one keyboard-accessible details target, bounded to that text block rather than the entire row. Actions retain stable slots: bookmark, personal notes/details, external practice (when supplied), then Read study notes at the far right. The fourth slot is empty when no Markdown document is linked.

Saving Personal notes closes details and returns to the Problems library with an accessible, dismissible confirmation; normal in-page filters and pagination are retained. Deep-linked details remove their `problem` query when closed. A failed localStorage write keeps the dialog and draft visible and never claims durable saving. Markdown editor/import behavior remains unchanged. The small confirmation entrance respects reduced motion.

The personal-question Topic field is an editable combobox: type to filter or enter a new topic, use the arrow to reopen the entire list even after selecting, and choose with mouse or Arrow keys/Enter. Escape dismisses suggestions without closing the question form. Focus outlines are inset so the scrolling form cannot clip their left edge.

The library intro and collapsible About credit the three preparation sheets. The reported 667 mapped slots / 297 removed overlaps / 370 selection figures belong to DSA Tracker's consolidation report, not independent Grindboard research. Summaries are educational, not full official statements; no affiliation or new practice-link/difficulty verification is claimed.

## Verification and files

Core additions: `features/problems/{catalog,custom-model,custom-reducer}.ts`, `features/notes/selectors.ts`, `components/problems/{custom-problem-dialog,custom-question-controls,progress-banner,read-study-notes}.tsx`, shared UUID utility, focused unit/browser tests. Existing reducers, schema/factory, notes repository/composition, note views, dashboard consumers and global search use the shared resolver. Documentation and related CSS change; curated source data and unrelated pages do not.

Run lint, TypeScript, unit tests, the full browser suite, production build and `node scripts/validate-grindboard-catalog.mjs`. Browser tests cover five widths, accessibility, custom CRUD via archive/restore, safe URLs, ownership, persistence, direct single/multi-note reading, note lifecycle, task undo, custom reviews, statistics and quick-note compatibility. Captures are in `.cache/screenshots/`.
