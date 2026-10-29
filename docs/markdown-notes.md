# Phase 02.2 — Markdown notes

Phase 02 is the base. Phase 02.1 direct-link research and full workspace JSON backup/restore are not assumed or implemented here. Markdown document import is not a complete workspace backup. Individual Markdown downloads were removed in the Problems refinement; original source remains stored and enumerable for a future complete backup.

## Routes and workflows

`/notes` is an explicit workspace route, replacing only the Notes placeholder. Import or create a note, search titles/content/linked questions, sort by update or title, then read/edit/delete. Editor links attach the same document to multiple curated or workspace-owned custom IDs. Archived custom questions remain resolvable. Problem details show Study Notes above quick plain-text Personal Notes; unlinking removes only that problem association after confirmation. Deletion is a separate confirmed library action, never triggered by archiving a question.

`/notes/[noteId]` is in the `(reader)` route group, sharing the root layout but not `WorkspaceShell`. It reads the active local workspace and reports missing/deleted/wrong-workspace IDs without redirecting or reseeding anything. `?from=problem-id` returns to that validated problem; otherwise the safe fallback is `/notes`. Native Back/Forward and refresh use normal App Router navigation. Heading anchors and the outline share duplicate-aware GitHub slugs, prefixed with `note-` to prevent DOM clobbering; imported heading-fragment links are rewritten to those same safe IDs. The first H1 is omitted from the rendered body only if it repeats the visible note title; its anchor stays on the reader title, while stored/downloaded Markdown remains untouched. Print hides the reader toolbar and renders code in a light, wrapping style.

## Persistence contract

- Progress, bookmarks, plain-text quick notes, tasks and reviews keep their existing IDs and fields. Workspace payload v2 adds `customProblems`, lazily migrates v1 and retains the original localStorage discovery key. See `custom-questions.md`; the IndexedDB document shape/version is unchanged.
- IndexedDB database `grindboard:markdown-notes`, version **1**, object store `documents`, compound key **[workspace, id]**, index **workspace**.
- `MarkdownNote` contains UUID `id`, `workspace` (`fresh`/`demo`), `title`, original `markdown` text, nullable `originalFilename`, ISO creation/update timestamps, and unique `linkedProblemIds`. No rendered HTML and no duplicate problem progress is stored.
- Saves/deletes resolve only on transaction **completion**, not request success. New IDs must be unused; updates/deletes require the expected saved `updatedAt`, preventing stale editors from silently overwriting or resurrecting another view's work. Per-workspace stores serialize operations. Reload the browser to pick up changes from other tabs.
- Reference syntax accepts curated IDs and `custom:<uuid>`. `features/notes/store.ts` composes the repository with the current workspace resolver; saves require actual membership in that note's workspace, including archived records. A UUID-shaped nonexistent custom ID or another workspace's question is not a valid new link.
- Unreadable records are preserved and reported while valid notes remain accessible. A corrupt record is never automatically replaced. Syntactically valid records with missing question references remain readable with a warning, not discarded. Users can unlink unavailable references. Failed imports/edits keep their draft and never announce success. Empty/unsupported/binary/non-UTF-8 imports and content over **512 KiB** are rejected before saving.
- Confirmed Settings reset deletes only that workspace's document keys, then invokes the existing progress reset. If document deletion fails, the progress reset is stopped. IndexedDB and localStorage are separate stores, not a distributed transaction; if the later progress write fails, the existing in-memory-only progress warning applies.
- `NotesRepository.readCollection(workspace)` returns `{version:1, workspace, documents}` with original Markdown and metadata, refusing an incomplete collection when records are corrupt. A future full backup can combine this enumerable collection with the existing workspace progress object. No JSON backup/restore UI or code is added now.

## Rendering and text fidelity

`react-markdown` + GFM + math/KaTeX + highlighting render untrusted source. Raw HTML/JSX is skipped, code is never executed, KaTeX has `trust:false`, and only HTTP(S), mailto and in-document heading links are allowed. External links use `noopener noreferrer`. Images are rendered as explanatory placeholders; neither remote tracking images nor unresolved local assets are fetched. Unknown code languages render as plain code.

Individual document download buttons and their browser-export handler have been removed. No metadata is injected into the original editable string; CRLF, BOMs, code fences, formulas, original filenames and Unicode remain intact in storage and the collection API. Copy-code still copies text with platform-independent LF line endings, not highlight markup. KaTeX supports its own math subset, not arbitrary TeX packages or trusted HTML commands.

Problems uses one shared `use-notes` subscription and one memoized `indexStudyNotes` lookup, not per-row database reads. A single linked document opens through BookOpen directly in Focus Mode; multiple documents use an accessible keyboard-navigable menu. Save/link/unlink/delete immediately publish the updated collection within the tab. Fresh/Demo subscriptions are separate. Refresh the browser to pick up changes made in other tabs.

## New files

| Area              | Files                                                                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Routes            | `src/app/(workspace)/notes/page.tsx`, `src/app/(reader)/notes/[noteId]/page.tsx`                                                         |
| UI                | `src/components/notes/{notes-library,problem-study-notes,focus-reader,note-editor,markdown-view,notes-feedback,confirm-note-action}.tsx` |
| Model and actions | `src/types/notes.ts`, `src/features/notes/{model,markdown,selectors,store}.ts`                                                           |
| Storage and hooks | `src/lib/storage/notes-repository.ts`, `src/hooks/use-notes.ts`, `src/hooks/use-note-composer.tsx`                                       |
| Styles            | `src/styles/notes.css`, `src/styles/markdown.css`                                                                                        |
| Tests             | `src/features/notes/notes.test.ts`, `tests/e2e/notes.spec.ts`                                                                            |

Related modifications: Problems detail Study notes/source-action removal, attribution text, placeholder route exclusion, Settings scoped reset, browser assertions and documentation. The later custom-question refinement extends workspace validation and dashboard calculations using the same event model. Curated rows, navigation registry and unrelated page layouts remain unchanged; no backend is added.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build`, and the existing catalog validator. New tests cover import validation, lossless text, safe rendering, conflict/storage failures, CRUD/linking, confirmed scoped reset, Focus navigation/refresh, legacy preservation, accessibility and five viewports. Browser screenshots are generated under `.cache/screenshots/`, not committed user documents.
