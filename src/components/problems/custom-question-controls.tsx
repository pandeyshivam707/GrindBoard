"use client";
import { useState } from "react";
import { Archive, Pencil, Undo2 } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { useWorkspace } from "@/hooks/use-workspace";
import { CustomProblemDialog } from "./custom-problem-dialog";
import type { CustomProblem } from "@/types/workspace";
import { workspaceStore } from "@/features/workspace/store";

export function CustomQuestionControls({
  problem,
}: {
  problem: CustomProblem;
}) {
  const { dispatch } = useWorkspace();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  return (
    <div className="custom-question-controls">
      <span className="problem-origin">
        {problem.archived ? "Archived personal question" : "Personal question"}
      </span>
      <button
        className="button button-outline"
        onClick={() => setEditing(true)}
      >
        <Pencil size={13} />
        Edit question
      </button>
      <button
        className="button button-outline"
        onClick={() => setConfirm(true)}
      >
        {problem.archived ? <Undo2 size={13} /> : <Archive size={13} />}
        {problem.archived ? "Restore question" : "Archive question"}
      </button>
      {editing && (
        <CustomProblemDialog
          problem={problem}
          onClose={() => setEditing(false)}
        />
      )}
      {confirm && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setConfirm(false);
          }}
          title={
            problem.archived
              ? "Restore personal question?"
              : "Archive personal question?"
          }
          description={
            problem.archived
              ? "Return this question to the active library. Its ID, history and linked notes stay the same."
              : "Hide this question from the active library. Its solves, tasks, bookmarks, quick notes, Markdown documents and revision schedule are preserved. Overall progress still includes archived questions."
          }
        >
          {error && <p role="alert" className="form-error">{error}</p>}
          <div className="dialog-actions">
            <button
              className="button button-outline"
              onClick={() => setConfirm(false)}
            >
              Cancel
            </button>
            <button
              className="button button-dark"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                const accepted = await dispatch({
                  type: "archive-custom-problem",
                  problemId: problem.id,
                  archived: !problem.archived,
                  timestamp: new Date().toISOString(),
                });
                setSaving(false);
                if (!accepted || workspaceStore.getSaveWarning()) {
                  setError(workspaceStore.getSaveWarning() ?? "Question could not be updated. Refresh and retry.");
                  return;
                }
                setConfirm(false);
              }}
            >
              {problem.archived ? "Restore question" : "Archive question"}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
