"use client";

import { useState, type FormEvent } from "react";
import { Plus, Save } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { getProblem, workspaceProblems } from "@/features/problems/catalog";
import { useWorkspace } from "@/hooks/use-workspace";
import { localDateKey } from "@/lib/calculations/dates";
import { workspaceStore } from "@/features/workspace/store";
import type { StudyTask, TaskCategory, TaskInput } from "@/types/workspace";

export function TaskDialog({
  task,
  onClose,
  creationDefaults,
  onSaved,
}: {
  task: StudyTask | null;
  onClose: () => void;
  creationDefaults?: Partial<Pick<TaskInput, "title" | "category" | "url">>;
  onSaved?: () => void;
}) {
  const { dispatch, workspace, persistence } = useWorkspace();
  const [expectedVersion] = useState(persistence?.version);
  const [taskId] = useState(() => task?.id ?? crypto.randomUUID());
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(
    task?.title ?? creationDefaults?.title ?? "",
  );
  const [category, setCategory] = useState<TaskCategory>(
    task?.category ?? creationDefaults?.category ?? "DSA",
  );
  const [problemId, setProblemId] = useState(task?.problemId ?? "");
  const [url, setUrl] = useState(task?.url ?? creationDefaults?.url ?? "");
  const [error, setError] = useState("");
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) {
      setError("Give your task a short name.");
      return;
    }
    if (url) {
      try {
        if (!["https:", "http:"].includes(new URL(url).protocol))
          throw new Error();
      } catch {
        setError("Use a complete https:// or http:// practice URL.");
        return;
      }
    }
    setSaving(true);
    const accepted = await dispatch(
      {
        type: "save-task",
        id: taskId,
        date: localDateKey(),
        task: {
          title: title.trim(),
          category,
          problemId: category === "DSA" && problemId ? problemId : null,
          url: url.trim(),
        },
      },
      expectedVersion,
    );
    setSaving(false);
    if (!accepted || workspaceStore.getSaveWarning()) {
      setError(
        workspaceStore.getSaveWarning() ??
          "This task changed. Keep your draft, then close and reopen the task before retrying.",
      );
      return;
    }
    onSaved?.();
    onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
      title={task ? "Edit your task" : "One small step for today"}
      description="A focused task is a good place to start. Make it something you can finish."
    >
      <form className="form-stack" onSubmit={submit}>
        <div className="form-field">
          <label htmlFor="task-name">Task name</label>
          <input
            id="task-name"
            autoFocus
            required
            maxLength={120}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Practice binary search"
          />
        </div>
        <div className="form-field">
          <label htmlFor="task-category">Category</label>
          <select
            id="task-category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value as TaskCategory);
              setProblemId("");
            }}
          >
            {(
              [
                "DSA",
                "Core CS",
                "Aptitude",
                "Communication",
                "General study",
              ] as const
            ).map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </div>
        {category === "DSA" && (
          <div className="form-field">
            <label htmlFor="task-problem">
              Link a catalog problem{" "}
              <span className="optional">(optional)</span>
            </label>
            <select
              id="task-problem"
              aria-describedby="task-problem-help"
              value={problemId}
              onChange={(event) => {
                const id = event.target.value;
                setProblemId(id);
                const problem = getProblem(workspace, id);
                if (problem) {
                  setTitle(problem.title);
                  setUrl(problem.url);
                }
              }}
            >
              <option value="">Custom DSA study task</option>
              {workspaceProblems(workspace, true)
                .filter(
                  (problem) =>
                    !("archived" in problem && problem.archived) ||
                    problem.id === task?.problemId,
                )
                .map((problem) => (
                  <option key={problem.id} value={problem.id}>
                    {problem.title} · {problem.difficulty}
                    {problem.id.startsWith("custom:") ? " · Personal" : ""}
                  </option>
                ))}
            </select>
            <small id="task-problem-help">
              Tasks linked to curated or personal questions update the DSA
              solved count. All completed tasks count as study activity.
            </small>
          </div>
        )}
        <div className="form-field">
          <label htmlFor="task-url">
            Practice link <span className="optional">(optional)</span>
          </label>
          <input
            id="task-url"
            type="url"
            maxLength={2048}
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://…"
          />
        </div>
        {error && (
          <p className="form-error" role="alert">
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
          <button
            className="button button-dark"
            type="submit"
            disabled={saving}
          >
            {task ? <Save size={16} /> : <Plus size={16} />}
            {task ? "Save changes" : "Add task"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
