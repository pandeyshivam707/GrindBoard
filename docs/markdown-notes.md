# Phase 02.2 — Markdown notes

Phase 02 is the base. Phase 02.1 direct-link research and full workspace JSON backup/restore are not assumed or implemented here. Markdown document import/download is not a complete workspace backup.

## Routes and workflows

`/notes` is an explicit workspace route, replacing only the Notes placeholder. Import or create a note, search titles/content/linked problems, sort by update or title, then read/edit/download/delete. Editor links attach the same document to multiple catalog IDs. Problem details retain quick plain-text notes and add Study notes; unlinking removes only that problem association after confirmation. Deletion is a separate confirmed library action.

`/notes/[noteId]` is in the `(reader)` route group, sharing the root layout but not `WorkspaceShell`. It reads the active local workspace and reports missing/deleted/wrong-workspace IDs without redirecting or reseeding anything. `?from=problem-id` returns to that validated problem; otherwise the safe fallback is `/notes`. Native Back/Forward and refresh use normal App Router navigation. Heading anchors and the outline share duplicate-aware GitHub slugs, prefixed with `note-` to prevent DOM clobbering; imported heading-fragment links are rewritten to those same safe IDs. The first H1 is omitted from the rendered body only if it repeats the visible note title; its anchor stays on the reader title, while stored/downloaded Markdown remains untouched. Print hides the reader toolbar and renders code in a light, wrapping style.

## Persistence contract

- Progress, bookmarks, plain-text quick notes, tasks and reviews keep the exact existing localStorage v1 schema/key. No progress migration or reseeding is needed.
- IndexedDB database `grindboard:markdown-notes`, version **1**, object store `documents`, compound key **[workspace, id]**, index **workspace**.
- `MarkdownNote` contains UUID `id`, `workspace` (`fresh`/`demo`), `title`, original `markdown` text, nullable `originalFilename`, ISO creation/update timestamps, and unique `linkedProblemIds`. No rendered HTML and no duplicate problem progress is stored.
- Saves/deletes resolve only on transaction **completion**, not request success. New IDs must be unused; updates/deletes require the expected saved `updatedAt`, preventing stale editors from silently overwriting or resurrecting another view's work. Per-workspace stores serialize operations. Reload the browser to pick up changes from other tabs.
- Unreadable records are preserved and reported while valid notes remain accessible. A corrupt record is never automatically replaced. Failed imports/edits keep their draft and never announce success. Empty/unsupported/binary/non-UTF-8 imports and content over **512 KiB** are rejected before saving.
- Confirmed Settings reset deletes only that workspace's document keys, then invokes the existing progress reset. If document deletion fails, the progress reset is stopped. IndexedDB and localStorage are separate stores, not a distributed transaction; if the later progress write fails, the existing in-memory-only progress warning applies.
- `NotesRepository.readCollection(workspace)` returns `{version:1, workspace, documents}` with original Markdown and metadata, refusing an incomplete collection when records are corrupt. A future full backup can combine this enumerable collection with the existing workspace progress object. No JSON backup/restore UI or code is added now.

## Rendering and text fidelity

`react-markdown` + GFM + math/KaTeX + highlighting render untrusted source. Raw HTML/JSX is skipped, code is never executed, KaTeX has `trust:false`, and only HTTP(S), mailto and in-document heading links are allowed. External links use `noopener noreferrer`. Images are rendered as explanatory placeholders; neither remote tracking images nor unresolved local assets are fetched. Unknown code languages render as plain code.

Markdown downloads use the current editable original string in a Blob with a safe `.md` filename. No metadata is injected; CRLF, BOMs, code fences, formulas and Unicode survive import/store/download. Copy-code copies text with platform-independent LF line endings, not highlight markup. KaTeX supports its own math subset, not arbitrary TeX packages or trusted HTML commands.

## New files

| Area              | Files                                                                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Routes            | `src/app/(workspace)/notes/page.tsx`, `src/app/(reader)/notes/[noteId]/page.tsx`                                                         |
| UI                | `src/components/notes/{notes-library,problem-study-notes,focus-reader,note-editor,markdown-view,notes-feedback,confirm-note-action}.tsx` |
| Model and actions | `src/types/notes.ts`, `src/features/notes/{model,markdown,download,store}.ts`                                                            |
| Storage and hooks | `src/lib/storage/notes-repository.ts`, `src/hooks/use-notes.ts`, `src/hooks/use-note-composer.tsx`                                       |
| Styles            | `src/styles/notes.css`, `src/styles/markdown.css`                                                                                        |
| Tests             | `src/features/notes/notes.test.ts`, `tests/e2e/notes.spec.ts`                                                                            |

Related modifications: Problems detail Study notes/source-action removal, Problems attribution text, placeholder route exclusion, Settings scoped reset, focused existing browser assertions, package manifests, README, AGENTS and catalog validation documentation. No dashboard calculations, navigation registry, catalog rows, workspace schema, backend or unrelated page layouts change.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build`, and the existing catalog validator. New tests cover import validation, lossless text, safe rendering, conflict/storage failures, CRUD/linking, confirmed scoped reset, Focus navigation/refresh, legacy preservation, accessibility and five viewports. Browser screenshots are generated under `.cache/screenshots/`, not committed user documents.
