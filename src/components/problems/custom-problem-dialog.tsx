"use client";
import { useState } from "react";
import { Plus, Save } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { useWorkspace } from "@/hooks/use-workspace";
import { workspaceTopics } from "@/features/problems/catalog";
import {
  createCustomProblem,
  customFieldsSchema,
  MAX_CUSTOM_PROBLEMS,
} from "@/features/problems/custom-model";
import { localDateKey } from "@/lib/calculations/dates";
import { TopicCombobox } from "./topic-combobox";
import { workspaceStore } from "@/features/workspace/store";
import type {
  CustomProblem,
  Difficulty,
  ProblemStatus,
} from "@/types/workspace";

export function CustomProblemDialog({
  problem,
  onClose,
  onCreated,
}: {
  problem?: CustomProblem;
  onClose: () => void;
  onCreated?: (problem: CustomProblem) => void;
}) {
  const { workspace, dispatch } = useWorkspace();
  const [title, setTitle] = useState(problem?.title ?? "");
  const [topic, setTopic] = useState(problem?.topic ?? "");
  const [difficulty, setDifficulty] = useState<Difficulty>(
    problem?.difficulty ?? "Easy",
  );
  const [description, setDescription] = useState(problem?.description ?? "");
  const [url, setUrl] = useState(problem?.url ?? "");
  const [initialStatus, setInitialStatus] =
    useState<ProblemStatus>("not-started");
  const [quickNotes, setQuickNotes] = useState("");
  const [error, setError] = useState("");
  const [expectedUpdatedAt] = useState(problem?.updatedAt);
  const [saving, setSaving] = useState(false);
  const [createdProblem, setCreatedProblem] = useState<CustomProblem | null>(null);
  if (!workspace) return null;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
      title={problem ? "Edit personal question" : "Add personal question"}
      description={`Your own DSA question, kept in ${workspace.mode === "demo" ? "this local Demo" : "your personal cloud"} workspace. The curated collection stays unchanged.`}
      className="custom-problem-dialog"
    >
      <form
        className="form-stack custom-problem-form"
        onSubmit={async (event) => {
          event.preventDefault();
          setError("");
          const parsed = customFieldsSchema.safeParse({
            title,
            topic,
            difficulty,
            description,
            url,
          });
          if (!parsed.success) {
            setError(
              parsed.error.issues[0]?.message || "Check the question fields.",
            );
            return;
          }
          if (
            !problem &&
            workspace.customProblems.length >= MAX_CUSTOM_PROBLEMS
          ) {
            setError(
              `This workspace has reached its ${MAX_CUSTOM_PROBLEMS}-question personal limit. Curated problems are unaffected.`,
            );
            return;
          }
          const now = new Date(
            Math.max(
              Date.now(),
              problem ? Date.parse(problem.updatedAt) + 1 : 0,
            ),
          ).toISOString();
          const next = problem
            ? { ...problem, ...parsed.data, updatedAt: now }
            : { ...(createdProblem ?? createCustomProblem(parsed.data, now)), ...parsed.data };
          if (!problem) setCreatedProblem(next);
          setSaving(true);
          const accepted = await dispatch({
            type: "save-custom-problem",
            problem: next,
            expectedUpdatedAt,
            date: localDateKey(),
            initialStatus: problem ? undefined : initialStatus,
            quickNotes: problem ? undefined : quickNotes,
          });
          setSaving(false);
          if (!accepted || workspaceStore.getSaveWarning()) {
            setError(
              workspaceStore.getSaveWarning() ?? "This question changed or could not be updated. Your draft is still here; close and reopen the question to retry.",
            );
            return;
          }
          onClose();
          if (!problem) onCreated?.(next);
        }}
      >
        <div className="custom-problem-fields form-stack">
          <label className="custom-field">
            Problem title
            <input
              required
              maxLength={120}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Longest balanced study window"
            />
          </label>
          <div className="custom-field-grid">
            <TopicCombobox
              value={topic}
              onChange={setTopic}
              topics={workspaceTopics(workspace, true).map(({ name }) => name)}
            />
            <label className="custom-field">
              Difficulty
              <select
                value={difficulty}
                onChange={(event) =>
                  setDifficulty(event.target.value as Difficulty)
                }
              >
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </label>
          </div>
          <label className="custom-field">
            <span className="custom-field-title">
              Short description <small>(optional)</small>
            </span>
            <textarea
              maxLength={1200}
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="A concise summary in your own words."
            />
          </label>
          <label className="custom-field">
            <span className="custom-field-title">
              External practice URL <small>(optional)</small>
            </span>
            <input
              type="url"
              maxLength={2048}
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://…"
            />
            <small>
              Only a link you provide. No practice URL is required or generated.
            </small>
          </label>
          {!problem && (
            <>
              <label className="custom-field">
                Initial progress
                <select
                  value={initialStatus}
                  onChange={(event) =>
                    setInitialStatus(event.target.value as ProblemStatus)
                  }
                >
                  <option value="not-started">Not started</option>
                  <option value="attempted">Attempted</option>
                  <option value="solved">Solved</option>
                </select>
              </label>
              <label className="custom-field">
                <span className="custom-field-title">
                  Quick personal notes <small>(optional)</small>
                </span>
                <textarea
                  maxLength={10000}
                  rows={2}
                  value={quickNotes}
                  onChange={(event) => setQuickNotes(event.target.value)}
                />
                <small>
                  Attach or create Markdown study notes after adding this
                  question.
                </small>
              </label>
            </>
          )}
        </div>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button
            type="button"
            className="button button-outline"
            onClick={onClose}
          >
            Cancel
          </button>
          <button type="submit" className="button button-dark" disabled={saving}>
            {problem ? <Save size={15} /> : <Plus size={15} />}
            {problem ? "Save question" : "Add question"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
