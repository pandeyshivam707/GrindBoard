"use client";
import { useState } from "react";
import { Bookmark, ExternalLink, Save } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { useWorkspace } from "@/hooks/use-workspace";
import { problemStatus } from "@/features/problems/selectors";
import { ProblemStudyNotes } from "@/components/notes/problem-study-notes";
import { isCustomProblem } from "@/features/problems/catalog";
import { CustomQuestionControls } from "./custom-question-controls";
import { workspaceStore } from "@/features/workspace/store";
import { ProblemStatusIcon } from "./problem-status-icon";
import type {
  DateKey,
  Problem,
  ProblemStatus,
  Workspace,
} from "@/types/workspace";

export const STATUS_LABELS = {
  "not-started": "Not started",
  attempted: "Attempted",
  solved: "Solved",
};
export function ProblemDetails({
  problem,
  workspace,
  today,
  onClose,
  onNoteSaved,
}: {
  problem: Problem;
  workspace: Workspace;
  today: DateKey;
  onClose: () => void;
  onNoteSaved: () => void;
}) {
  const { dispatch, persistence } = useWorkspace();
  const pending =
    workspace.mode === "fresh" &&
    ["saving", "loading"].includes(persistence?.status ?? "");
  const preference = workspace.problemPreferences[problem.id];
  const [notes, setNotes] = useState(preference?.notes ?? "");
  const [originalNotes] = useState(preference?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const status = problemStatus(workspace, problem.id, today);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={problem.title}
      description={`${problem.topic} · ${problem.difficulty} · ${workspace.mode === "demo" ? "Demo workspace" : "Personal workspace"}`}
      className="problem-details"
    >
      <span className={`tag ${problem.difficulty.toLowerCase()}`}>
        {problem.difficulty}
      </span>
      {isCustomProblem(problem) && <CustomQuestionControls problem={problem} />}
      <h3 className="problem-detail-label">Task summary</h3>
      <p className="problem-summary">
        {problem.description || "No short description added yet."}
      </p>
      <p className="problem-source-note">
        {isCustomProblem(problem)
          ? "Your personal question. Metadata edits keep its ID, progress and study notes connected."
          : "Original supplied short summary, not a full platform problem statement. Check the source for exact constraints and examples."}
      </p>
      <div className="problem-detail-links">
        {problem.url ? (
          <a
            href={problem.url}
            className="button button-dark"
            target="_blank"
            rel="noopener noreferrer"
          >
            {isCustomProblem(problem)
              ? "Open practice problem"
              : "Practice on LeetCode"}{" "}
            <ExternalLink size={14} />
          </a>
        ) : (
          <p>
            {isCustomProblem(problem)
              ? "No external practice link added."
              : "No verified direct practice link is available for this entry."}
          </p>
        )}
      </div>
      <div className={`problem-detail-controls problem-state--${status}`}>
        <label htmlFor="detail-status">Progress status</label>
        <div className="problem-progress-control">
          <ProblemStatusIcon status={status} />
          <select
            id="detail-status"
            className={`problem-status ${status}`}
            value={status}
            disabled={pending}
            onChange={(event) =>
              dispatch({
                type: "problem-status",
                problemId: problem.id,
                status: event.target.value as ProblemStatus,
                date: today,
              })
            }
          >
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <button
          className="button button-outline"
          aria-pressed={preference?.bookmarked ?? false}
          disabled={pending}
          onClick={() =>
            dispatch({ type: "problem-bookmark", problemId: problem.id })
          }
        >
          <Bookmark
            size={15}
            fill={preference?.bookmarked ? "currentColor" : "none"}
          />
          {preference?.bookmarked ? "Bookmarked" : "Bookmark"}
        </button>
      </div>
      <p className="problem-source-note">
        Changing Solved to another status also unchecks linked DSA tasks and
        retracts their solve progress.
      </p>
      <ProblemStudyNotes problemId={problem.id} mode={workspace.mode} />
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if ((preference?.notes ?? "") !== originalNotes) {
            setNotice("This note changed elsewhere. Your draft is still here; copy it, then close and reopen this question to review the latest note.");
            return;
          }
          setSaving(true);
          const accepted = await dispatch({
            type: "problem-note",
            problemId: problem.id,
            notes,
          });
          setSaving(false);
          if (!accepted) {
            setNotice(
              workspaceStore.getSaveWarning() ?? "This note could not be updated. Your draft is still here; please try again.",
            );
            return;
          }
          const warning = workspaceStore.getSaveWarning();
          if (warning) {
            setNotice(
              `Your note is available in this session, but saving cannot be confirmed. ${warning}`,
            );
            return;
          }
          onNoteSaved();
        }}
        className="problem-notes-form"
      >
        <label htmlFor="problem-notes">Personal notes</label>
        <p className="problem-source-note">
          Quick reminders, separate from full Markdown study documents.
        </p>
        <textarea
          id="problem-notes"
          maxLength={10000}
          rows={6}
          value={notes}
          onChange={(event) => {
            setNotes(event.target.value);
            setNotice("");
          }}
          placeholder="Your approach, edge cases, or what to revisit…"
          aria-describedby="notes-help"
        />
        <small id="notes-help">
          {workspace.mode === "demo" ? "Private to this browser and Demo workspace." : "Private to your account."} {notes.length.toLocaleString()}{" "}
          / 10,000 characters.
        </small>
        <div>
          {notice && (
            <p role="alert" className="form-error">
              {notice}
            </p>
          )}
          <button className="button button-dark" type="submit" disabled={saving || pending}>
            <Save size={15} />
            Save note
          </button>
        </div>
      </form>
    </Dialog>
  );
}
