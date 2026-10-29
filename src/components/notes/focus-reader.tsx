"use client";
import Link from "next/link";
import { useEffect } from "react";
import { ArrowLeft, Download, Pencil } from "lucide-react";
import { useWorkspace } from "@/hooks/use-workspace";
import { useNotes } from "@/hooks/use-notes";
import { useNoteComposer } from "@/hooks/use-note-composer";
import { downloadMarkdown } from "@/features/notes/download";
import { markdownDocument } from "@/features/notes/markdown";
import { PROBLEM_BY_ID } from "@/data/problems";
import { MarkdownView } from "./markdown-view";
import { NotesFeedback } from "./notes-feedback";
import type { WorkspaceMode } from "@/types/workspace";
import "@/styles/notes.css";

export function FocusReader({
  noteId,
  from,
}: {
  noteId: string;
  from?: string;
}) {
  const { workspace, warning } = useWorkspace();
  if (!workspace)
    return (
      <main className="reader-loading" role="status">
        Opening your reading space…
      </main>
    );
  return (
    <Reader
      key={`${workspace.mode}:${noteId}`}
      mode={workspace.mode}
      noteId={noteId}
      from={from}
      workspaceWarning={warning}
    />
  );
}
function Reader({
  mode,
  noteId,
  from,
  workspaceWarning,
}: {
  mode: WorkspaceMode;
  noteId: string;
  from?: string;
  workspaceWarning?: string | null;
}) {
  const { snapshot, store } = useNotes(mode);
  const composer = useNoteComposer(mode);
  const note = snapshot?.notes.find((item) => item.id === noteId);
  const origin = from && PROBLEM_BY_ID[from] ? from : null;
  const back = origin
    ? `/problems?problem=${encodeURIComponent(origin)}`
    : "/notes";
  const { outline, titleId } = note
    ? markdownDocument(note.markdown, note.title)
    : { outline: [], titleId: undefined };
  useEffect(() => {
    document.title = `${note?.title || "Focus Reader"} · Grindboard`;
  }, [note?.title]);
  return (
    <div className="focus-reader">
      <a className="skip-link" href="#reader-content">
        Skip to note
      </a>
      <header className="reader-topbar">
        <div className="reader-topbar-inner">
          <Link className="reader-back" href={back}>
            <ArrowLeft size={16} />
            <span>{origin ? "Back to problem" : "Notes Library"}</span>
          </Link>
          <span className="reader-breadcrumb">
            {note?.title || "Focus Reader"}
          </span>
          {note && (
            <div className="reader-actions">
              <button
                className="button button-outline"
                onClick={() => composer.edit(note)}
              >
                <Pencil size={14} />
                Edit
              </button>
              <button
                className="button button-dark"
                onClick={() => downloadMarkdown(note)}
              >
                <Download size={14} />
                <span>Download Markdown</span>
              </button>
            </div>
          )}
        </div>
      </header>
      <main id="reader-content" className="reader-content" tabIndex={-1}>
        <NotesFeedback snapshot={snapshot} retry={() => void store.reload()} />
        {workspaceWarning && (
          <p className="note-warning" role="status">
            {workspaceWarning}
          </p>
        )}
        {composer.notice && (
          <p className="note-success" role="status">
            {composer.notice}
          </p>
        )}
        {note ? (
          <>
            <header className="reader-document-header">
              <div className="eyebrow">
                <span className="eyebrow-dot" />
                Study note · {mode} workspace
              </div>
              <h1 id={titleId}>{note.title}</h1>
              <p>
                Updated{" "}
                <time dateTime={note.updatedAt}>
                  {new Date(note.updatedAt).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </time>
                {note.originalFilename && <> · Imported Markdown</>}
              </p>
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
            </header>
            {outline.length >= 3 && (
              <details className="reader-toc">
                <summary>
                  On this page <span>{outline.length} sections</span>
                </summary>
                <nav aria-label="Table of contents">
                  {outline.map((heading) => (
                    <a
                      key={heading.id}
                      href={`#${heading.id}`}
                      style={{
                        paddingLeft: Math.min(heading.depth - 1, 3) * 12,
                      }}
                    >
                      {heading.title}
                    </a>
                  ))}
                </nav>
              </details>
            )}
            <article aria-label="Markdown document">
              <MarkdownView markdown={note.markdown} omitTitle={note.title} />
            </article>
            <footer className="reader-footer">
              End of note <span>·</span> Your knowledge, kept close.
            </footer>
          </>
        ) : (
          snapshot &&
          !snapshot.loading &&
          !snapshot.error && (
            <div className="reader-missing">
              <h1>Note not found in this workspace.</h1>
              <p>
                This document may have been deleted, or it belongs to your other
                local workspace. Nothing has been changed.
              </p>
              <Link className="button button-dark" href="/notes">
                Open Notes Library
              </Link>
              <Link className="button button-outline" href="/settings">
                Choose workspace
              </Link>
            </div>
          )
        )}
      </main>
      {composer.elements}
    </div>
  );
}
