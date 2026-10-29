"use client";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { notesStores } from "@/features/notes/store";
import { noteStorageMessage } from "@/lib/storage/notes-repository";
import type { MarkdownNote } from "@/types/notes";
export function ConfirmNoteAction({
  note,
  problemId,
  onClose,
}: {
  note: MarkdownNote;
  problemId?: string;
  onClose: () => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
      title={problemId ? "Unlink study note?" : "Delete Markdown note?"}
      description={
        problemId
          ? "The document stays in your Notes Library and remains linked to any other problems."
          : `“${note.title}” will be permanently removed from this workspace. Copy any text you need before deleting. Problem progress and quick notes will not change.`
      }
    >
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <button
          className="button button-outline"
          disabled={busy}
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          className="button button-danger"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              if (problemId)
                await notesStores[note.workspace].save(
                  {
                    ...note,
                    linkedProblemIds: note.linkedProblemIds.filter(
                      (id) => id !== problemId,
                    ),
                    updatedAt: new Date(
                      Math.max(Date.now(), Date.parse(note.updatedAt) + 1),
                    ).toISOString(),
                  },
                  note.updatedAt,
                );
              else await notesStores[note.workspace].remove(note);
              onClose();
            } catch (failure) {
              setError(noteStorageMessage(failure));
              setBusy(false);
            }
          }}
        >
          {busy ? "Working…" : problemId ? "Unlink note" : "Delete note"}
        </button>
      </div>
    </Dialog>
  );
}
