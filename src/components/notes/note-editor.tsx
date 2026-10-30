"use client";
import { useState } from "react";
import { Save, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { MarkdownView } from "./markdown-view";
import { workspaceProblems, problemLabel } from "@/features/problems/catalog";
import { useWorkspace } from "@/hooks/use-workspace";
import { markdownError } from "@/features/notes/model";
import { useNotes } from "@/hooks/use-notes";
import { noteStorageMessage } from "@/lib/storage/notes-repository";
import type { MarkdownNote } from "@/types/notes";
import "@/styles/notes.css";
import { workspaceStore } from "@/features/workspace/store";

export function NoteEditor({
  draft,
  existing,
  onClose,
  onSaved,
}: {
  draft: MarkdownNote;
  existing: boolean;
  onClose: () => void;
  onSaved: (note: MarkdownNote) => void;
}) {
  const { data } = useWorkspace();
  const { store } = useNotes(draft.workspace);
  const workspace = data?.workspaces[draft.workspace];
  const [title, setTitle] = useState(draft.title);
  const [markdown, setMarkdown] = useState(draft.markdown);
  const [links, setLinks] = useState(draft.linkedProblemIds);
  const [preview, setPreview] = useState(!!draft.originalFilename && !existing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [expectedUpdatedAt, setExpectedUpdatedAt] = useState(
    existing ? draft.updatedAt : undefined,
  );
  const [latest, setLatest] = useState<MarkdownNote | null | undefined>();
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
      title={
        existing
          ? "Edit Markdown note"
          : draft.originalFilename
            ? "Import Markdown"
            : "Create Markdown note"
      }
      description={`${draft.workspace === "demo" ? "Demo" : "Fresh"} workspace · Original Markdown text · Up to 512 KiB`}
      className="note-editor"
    >
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const invalid = markdownError(markdown);
          if (!title.trim() || invalid) {
            setError(invalid || "Give your note a title.");
            return;
          }
          setSaving(true);
          setError("");
          const note = {
            ...draft,
            title: title.trim(),
            markdown,
            linkedProblemIds: links,
            updatedAt: new Date(
              Math.max(Date.now(), Date.parse(draft.updatedAt) + 1),
            ).toISOString(),
          };
          try {
            const saved = await store.save(note, expectedUpdatedAt);
            onSaved(saved);
          } catch (failure) {
            setError(noteStorageMessage(failure));
            setSaving(false);
          }
        }}
      >
        <label className="note-field">
          Note title
          <input
            required
            maxLength={160}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <div className="note-editor-tabs" role="group" aria-label="Editor view">
          <button
            type="button"
            aria-pressed={!preview}
            onClick={() => setPreview(false)}
          >
            Markdown source
          </button>
          <button
            type="button"
            aria-pressed={preview}
            onClick={() => setPreview(true)}
          >
            Preview
          </button>
        </div>
        {preview ? (
          <div className="note-editor-preview" aria-label="Markdown preview">
            {markdown.trim() ? (
              markdownError(markdown) ? (
                <p className="form-error" role="alert">
                  {markdownError(markdown)}
                </p>
              ) : (
                <MarkdownView
                  markdown={markdown}
                  anchorPrefix={`preview-${draft.id}-`}
                />
              )
            ) : (
              <p>Write some Markdown to see a preview.</p>
            )}
          </div>
        ) : (
          <label className="note-field">
            <span className="sr-only">Markdown source</span>
            <textarea
              aria-label="Markdown source"
              spellCheck={false}
              value={markdown}
              onChange={(event) => setMarkdown(event.target.value)}
              placeholder={"# What I learned\n\nAn approach worth remembering…"}
            />
          </label>
        )}
        <div className="note-link-editor">
          <label className="note-field">
            Link a problem
            <select
              value=""
              onChange={(event) => {
                if (event.target.value)
                  setLinks((old) => [...old, event.target.value]);
              }}
            >
              <option value="">General note, or choose a problem…</option>
              {workspaceProblems(workspace)
                .filter((problem) => !links.includes(problem.id))
                .map((problem) => (
                  <option key={problem.id} value={problem.id}>
                    {problem.title} · {problem.topic}
                    {problem.id.startsWith("custom:") ? " · Personal" : ""}
                  </option>
                ))}
            </select>
          </label>
          <ul className="note-linked-chips">
            {links.map((id) => (
              <li key={id}>
                <span>{problemLabel(workspace, id)}</span>
                <button
                  type="button"
                  aria-label={`Unlink ${problemLabel(workspace, id)}`}
                  onClick={() =>
                    setLinks((old) => old.filter((link) => link !== id))
                  }
                >
                  <X size={13} />
                </button>
              </li>
            ))}
          </ul>
        </div>
        {draft.originalFilename && (
          <p className="note-help">
            Imported from {draft.originalFilename}. Files with the same name are
            saved as separate notes.
          </p>
        )}
        {error && (
          <div>
            <p role="alert" className="form-error">
              {error}
            </p>
            {draft.workspace === "fresh" && (
              <button
                type="button"
                className="button button-outline"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  await workspaceStore.refresh();
                  await store.reload();
                  const snapshot = store.getSnapshot();
                  if (snapshot?.error) setError(snapshot.error);
                  else
                    setLatest(
                      snapshot?.notes.find((n) => n.id === draft.id) ?? null,
                    );
                  setSaving(false);
                }}
              >
                Refresh and review saved version
              </button>
            )}
          </div>
        )}
        {latest && (
          <div className="note-warning">
            <p>
              The latest saved version is “{latest.title}”. Your draft above is
              unchanged. Compare before retrying.
            </p>
            <details>
              <summary>Latest saved Markdown</summary>
              <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {latest.markdown}
              </pre>
            </details>
            <button
              type="button"
              className="button button-outline"
              onClick={() => {
                setExpectedUpdatedAt(latest.updatedAt);
                setLatest(undefined);
                setError("");
              }}
            >
              Use reviewed version for next save
            </button>
          </div>
        )}
        {latest === null && (
          <p className="note-help">
            No document with this ID is currently saved. Your draft is still
            here.{" "}
            {existing
              ? "Copy it before closing; a deleted note is not recreated automatically."
              : "You can retry saving this new document."}
          </p>
        )}
        <div className="dialog-actions">
          <button
            type="button"
            className="button button-outline"
            disabled={saving}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="button button-dark"
            disabled={saving}
          >
            <Save size={15} />
            {saving
              ? "Saving…"
              : draft.originalFilename && !existing
                ? "Import note"
                : "Save Markdown note"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
