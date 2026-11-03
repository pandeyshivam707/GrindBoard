"use client";
import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  newNote,
  readMarkdownFile,
  type NoteCreationDefaults,
} from "@/features/notes/model";
import type { MarkdownNote } from "@/types/notes";
import type { WorkspaceMode } from "@/types/workspace";

const NoteEditor = dynamic(
  () =>
    import("@/components/notes/note-editor").then(
      (module) => module.NoteEditor,
    ),
  {
    loading: () => (
      <p role="status" className="note-help">
        Opening Markdown editor…
      </p>
    ),
  },
);

export function useNoteComposer(
  workspace: WorkspaceMode,
  problemId?: string,
  creationDefaults?: NoteCreationDefaults,
) {
  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<{
    note: MarkdownNote;
    existing: boolean;
  } | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  return {
    create: () => {
      setError("");
      setNotice("");
      setDraft({
        note: newNote(
          workspace,
          problemId ? [problemId] : [],
          creationDefaults,
        ),
        existing: false,
      });
    },
    edit: (note: MarkdownNote) => {
      setError("");
      setNotice("");
      setDraft({ note, existing: true });
    },
    importFile: () => {
      setError("");
      setNotice("");
      input.current?.click();
    },
    notice,
    error,
    elements: (
      <>
        <input
          ref={input}
          type="file"
          accept=".md,.markdown,text/markdown"
          hidden
          data-testid="markdown-file-input"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            setError("");
            setNotice("");
            try {
              const imported = await readMarkdownFile(file);
              setDraft({
                note: {
                  ...newNote(workspace, problemId ? [problemId] : []),
                  ...imported,
                },
                existing: false,
              });
            } catch (failure) {
              setError(
                failure instanceof Error
                  ? failure.message
                  : "The Markdown file could not be read.",
              );
            }
          }}
        />
        {draft && (
          <NoteEditor
            key={draft.note.id}
            draft={draft.note}
            existing={draft.existing}
            onClose={() => setDraft(null)}
            onSaved={(note) => {
              setDraft(null);
              setNotice(
                workspace === "demo"
                  ? `“${note.title}” saved in this browser’s demo workspace.`
                  : `“${note.title}” saved to your account.`,
              );
            }}
          />
        )}
      </>
    ),
  };
}
