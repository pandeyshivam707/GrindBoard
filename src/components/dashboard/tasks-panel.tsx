"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  ArrowRight,
  ExternalLink,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  ListTodo,
} from "lucide-react";
import { useState } from "react";
import { getProblem } from "@/features/problems/catalog";
import { useWorkspace } from "@/hooks/use-workspace";
import { localDateKey } from "@/lib/calculations/dates";
import { Dialog } from "@/components/ui/dialog";
import type { StudyTask } from "@/types/workspace";

function TaskRow({
  task,
  onEdit,
  inDialog = false,
}: {
  task: StudyTask;
  onEdit: (task: StudyTask) => void;
  inDialog?: boolean;
}) {
  const { dispatch, workspace, persistence } = useWorkspace();
  const problem = task.problemId
    ? getProblem(workspace, task.problemId)
    : undefined;
  return (
    <div className={`task-row ${task.completedOn ? "task-completed" : ""}`}>
      <label className="task-check-target">
        <input
          className="task-checkbox"
          type="checkbox"
          checked={!!task.completedOn}
          disabled={
            workspace?.mode === "fresh" &&
            ["saving", "loading"].includes(persistence?.status ?? "")
          }
          aria-label={`Complete ${task.title}`}
          onChange={() =>
            dispatch({ type: "toggle-task", id: task.id, date: localDateKey() })
          }
        />
      </label>
      <button
        className="task-title"
        id={`${inDialog ? "all-task" : "task"}-${task.id}`}
        onClick={() => onEdit(task)}
        title="Edit task"
      >
        <b>{task.title}</b>
        <small>{problem?.topic ?? task.category}</small>
      </button>
      <span className={`tag ${(problem?.difficulty ?? "Study").toLowerCase()}`}>
        {problem?.difficulty ?? task.category}
      </span>
      {task.url && (
        <a
          className="task-external"
          href={task.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Practice ${task.title} (opens in a new tab)`}
        >
          <ExternalLink size={14} />
        </a>
      )}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          className="task-menu icon-button"
          aria-label={`Actions for ${task.title}`}
        >
          <MoreHorizontal size={16} />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            className="dropdown-content"
            align="end"
            sideOffset={5}
          >
            <DropdownMenu.Item
              className="dropdown-item"
              onSelect={() => onEdit(task)}
            >
              <Pencil size={14} /> Edit task
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className="dropdown-item danger-text"
              onSelect={() => dispatch({ type: "delete-task", id: task.id })}
            >
              <Trash2 size={14} /> Delete task
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}

export function TasksPanel({
  onEdit,
  onAdd,
}: {
  onEdit: (task: StudyTask) => void;
  onAdd: () => void;
}) {
  const { workspace } = useWorkspace();
  const [allOpen, setAllOpen] = useState(false);
  if (!workspace) return null;
  const completed = workspace.tasks.filter((task) => task.completedOn).length;
  return (
    <section
      className="panel tasks-panel"
      id="focus"
      aria-labelledby="focus-heading"
    >
      <div className="panel-head">
        <div>
          <h2 id="focus-heading">
            Today’s focus{" "}
            <span className="count">
              {String(workspace.tasks.length).padStart(2, "0")}
            </span>
          </h2>
          <p>Build momentum, one question at a time.</p>
        </div>
        {workspace.tasks.length > 0 && (
          <button className="link-label" onClick={() => setAllOpen(true)}>
            View all <ArrowRight size={14} />
          </button>
        )}
      </div>
      <div className="task-list">
        {workspace.tasks.length ? (
          workspace.tasks.map((task) => (
            <TaskRow task={task} key={task.id} onEdit={onEdit} />
          ))
        ) : (
          <div className="panel-empty">
            <ListTodo size={26} strokeWidth={1.4} />
            <b>Your next small step starts here.</b>
            <p>
              Add a DSA problem or any study task.
              <br />
              We’ll track the progress you make.
            </p>
            <button className="link-label" onClick={onAdd}>
              Create your first task <ArrowRight size={14} />
            </button>
          </div>
        )}
      </div>
      <div className="panel-foot">
        <button className="link-label" onClick={onAdd}>
          <Plus size={15} /> Add your own task
        </button>
        <span className="foot-note">
          {completed} of {workspace.tasks.length} done
        </span>
      </div>
      <Dialog
        open={allOpen}
        onOpenChange={setAllOpen}
        title="Your study tasks"
        description={`${completed} of ${workspace.tasks.length} completed. Add, edit, or check off your next step.`}
        className="all-tasks-dialog"
      >
        <div className="all-tasks-list">
          {workspace.tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              inDialog
              onEdit={(task) => {
                setAllOpen(false);
                onEdit(task);
              }}
            />
          ))}
        </div>
        <div className="dialog-actions">
          <button
            className="button button-dark"
            onClick={() => {
              setAllOpen(false);
              onAdd();
            }}
          >
            <Plus size={16} />
            Add task
          </button>
        </div>
      </Dialog>
    </section>
  );
}
