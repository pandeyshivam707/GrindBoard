"use client";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  Download,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { useWorkspace } from "@/hooks/use-workspace";
import { useNotes } from "@/hooks/use-notes";
import { useNoteComposer } from "@/hooks/use-note-composer";
import { PROBLEM_BY_ID } from "@/data/problems";
import { noteExcerpt } from "@/features/notes/model";
import { downloadMarkdown } from "@/features/notes/download";
import { ConfirmNoteAction } from "./confirm-note-action";
import { NotesFeedback } from "./notes-feedback";
import type { MarkdownNote } from "@/types/notes";
import type { WorkspaceMode } from "@/types/workspace";
import "@/styles/notes.css";

export function NotesLibrary() {
  const { workspace } = useWorkspace();
  return workspace ? (
    <Library key={workspace.mode} mode={workspace.mode} />
  ) : null;
}
function Library({ mode }: { mode: WorkspaceMode }) {
  const { snapshot, store } = useNotes(mode);
  const composer = useNoteComposer(mode);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("updated");
  const [deleting, setDeleting] = useState<MarkdownNote | null>(null);
  const search = query.trim().toLowerCase();
  const notes = (snapshot?.notes ?? [])
    .filter((note) =>
      [
        note.title,
        note.markdown,
        ...note.linkedProblemIds.map((id) => PROBLEM_BY_ID[id]?.title || ""),
      ].some((text) => text.toLowerCase().includes(search)),
    )
    .sort((a, b) =>
      sort === "title"
        ? a.title.localeCompare(b.title)
        : b.updatedAt.localeCompare(a.updatedAt),
    );
  return (
    <>
      <div className="page-head notes-page-head">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            Your personal reference shelf
          </div>
          <h1>
            Your knowledge, <em>organized.</em>
          </h1>
          <p>Keep the explanations, patterns, and ideas worth remembering.</p>
        </div>
        <div className="note-toolbar">
          <button
            className="button button-outline"
            onClick={composer.importFile}
          >
            <Upload size={15} />
            Import Markdown
          </button>
          <button className="button button-dark" onClick={composer.create}>
            <Plus size={16} />
            Create Note
          </button>
        </div>
      </div>
      <div className="note-library-intro">
        <span className="subtle-chip">
          {mode === "demo" ? "Demo workspace" : "Fresh workspace"} ·
          browser-local
        </span>
        <p>
          Markdown documents, separate from your quick problem notes. Nothing is
          uploaded.
        </p>
      </div>
      <section
        className="panel note-library"
        aria-labelledby="notes-library-heading"
      >
        <div className="panel-head">
          <div>
            <h2 id="notes-library-heading">
              Notes Library{" "}
              <span className="count">{snapshot?.notes.length ?? 0}</span>
            </h2>
            <p>A place for your own explanations.</p>
          </div>
        </div>
        <div className="note-library-filters">
          <label className="note-search">
            <Search size={16} />
            <input
              aria-label="Search notes"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search titles, content, or linked problems…"
            />
          </label>
          <select
            aria-label="Sort notes"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="updated">Recently updated</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
        <NotesFeedback snapshot={snapshot} retry={() => void store.reload()} />
        {composer.error && (
          <p className="form-error note-list-message" role="alert">
            {composer.error}
          </p>
        )}
        {composer.notice && (
          <p className="note-success note-list-message" role="status">
            {composer.notice}
          </p>
        )}
        {snapshot && !snapshot.loading && !snapshot.error && !notes.length && (
          <div className="notes-empty">
            <FileText size={27} />
            <h3>
              {query ? "No matching notes" : "Your next insight belongs here."}
            </h3>
            <p>
              {query
                ? "Try another title, idea, or problem name."
                : "Import a Markdown file or create your first study note."}
            </p>
            {query && (
              <button
                className="button button-outline"
                onClick={() => setQuery("")}
              >
                Clear note search
              </button>
            )}
          </div>
        )}
        <div className="note-list">
          {notes.map((note) => (
            <article
              className="note-list-row"
              key={note.id}
              aria-label={note.title}
            >
              <FileText className="note-document-icon" size={20} />
              <div className="note-row-copy">
                <h3>
                  <Link href={`/notes/${note.id}`}>{note.title}</Link>
                </h3>
                <p>{noteExcerpt(note.markdown)}</p>
                <div className="note-row-meta">
                  <time dateTime={note.updatedAt}>
                    Updated{" "}
                    {new Date(note.updatedAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </time>
                  <span>·</span>
                  <span>
                    {note.linkedProblemIds.length
                      ? `${note.linkedProblemIds.length} linked problem${note.linkedProblemIds.length === 1 ? "" : "s"}`
                      : "General note"}
                  </span>
                </div>
                {!!note.linkedProblemIds.length && (
                  <div className="note-problem-links">
                    {note.linkedProblemIds.map((id) => (
                      <Link
                        key={id}
                        href={`/problems?problem=${encodeURIComponent(id)}`}
                      >
                        {PROBLEM_BY_ID[id]?.title}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
              <div className="note-row-actions">
                <Link
                  href={`/notes/${note.id}`}
                  className="note-open"
                  aria-label={`Open ${note.title} in Focus Mode`}
                >
                  Focus Mode
                  <ArrowUpRight size={14} />
                </Link>
                <button
                  aria-label={`Edit ${note.title}`}
                  title="Edit note"
                  onClick={() => composer.edit(note)}
                >
                  <Pencil size={16} />
                </button>
                <button
                  aria-label={`Download ${note.title}`}
                  title="Download Markdown"
                  onClick={() => downloadMarkdown(note)}
                >
                  <Download size={16} />
                </button>
                <button
                  aria-label={`Delete ${note.title}`}
                  title="Delete note"
                  onClick={() => setDeleting(note)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
      <p className="note-local-footnote">
        Stored in this browser only. Download Markdown to keep a copy. Complete
        workspace backup and cloud sync are not available.
      </p>
      {composer.elements}
      {deleting && (
        <ConfirmNoteAction note={deleting} onClose={() => setDeleting(null)} />
      )}
    </>
  );
}
