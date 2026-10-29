"use client";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  Download,
  Link2Off,
  Pencil,
  Plus,
  Upload,
} from "lucide-react";
import { useNotes } from "@/hooks/use-notes";
import { useNoteComposer } from "@/hooks/use-note-composer";
import { downloadMarkdown } from "@/features/notes/download";
import { ConfirmNoteAction } from "./confirm-note-action";
import { NotesFeedback } from "./notes-feedback";
import type { MarkdownNote } from "@/types/notes";
import type { WorkspaceMode } from "@/types/workspace";
import "@/styles/notes.css";

export function ProblemStudyNotes({
  problemId,
  mode,
}: {
  problemId: string;
  mode: WorkspaceMode;
}) {
  const { snapshot, store } = useNotes(mode);
  const composer = useNoteComposer(mode, problemId);
  const [unlinking, setUnlinking] = useState<MarkdownNote | null>(null);
  const notes = (snapshot?.notes ?? [])
    .filter((note) => note.linkedProblemIds.includes(problemId))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <section
      className="problem-study-notes"
      aria-labelledby="study-notes-heading"
    >
      <h3 id="study-notes-heading">Study notes</h3>
      <div className="note-toolbar">
        <button className="button button-outline" onClick={composer.importFile}>
          <Upload size={14} />
          Import Markdown
        </button>
        <button className="button button-outline" onClick={composer.create}>
          <Plus size={15} />
          Create Markdown note
        </button>
      </div>
      <NotesFeedback snapshot={snapshot} retry={() => void store.reload()} />
      {composer.error && (
        <p className="form-error" role="alert">
          {composer.error}
        </p>
      )}
      {composer.notice && (
        <p className="note-success" role="status">
          {composer.notice}
        </p>
      )}
      {snapshot && !snapshot.loading && !snapshot.error && !notes.length && (
        <p className="note-help">
          No study notes yet. Import a Markdown file or write your own.
        </p>
      )}
      <ul className="attached-notes">
        {notes.map((note) => (
          <li key={note.id}>
            <b>{note.title}</b>
            <div>
              <Link
                href={`/notes/${note.id}?from=${encodeURIComponent(problemId)}`}
              >
                Open in Focus Mode
                <ArrowUpRight size={13} />
              </Link>
              <button
                aria-label={`Edit ${note.title}`}
                title="Edit note"
                onClick={() => composer.edit(note)}
              >
                <Pencil size={15} />
              </button>
              <button
                aria-label={`Download ${note.title}`}
                title="Download Markdown"
                onClick={() => downloadMarkdown(note)}
              >
                <Download size={15} />
              </button>
              <button
                aria-label={`Unlink ${note.title}`}
                title="Unlink note"
                onClick={() => setUnlinking(note)}
              >
                <Link2Off size={15} />
              </button>
            </div>
          </li>
        ))}
      </ul>
      {composer.elements}
      {unlinking && (
        <ConfirmNoteAction
          note={unlinking}
          problemId={problemId}
          onClose={() => setUnlinking(null)}
        />
      )}
    </section>
  );
}
