import { createWorkspace } from "@/data/workspaces";
import { getProblem } from "@/features/problems/catalog";
import { customProblemReducer } from "@/features/problems/custom-reducer";
import { corePreferenceReducer } from "@/features/core-cs/preferences";
import {
  advanceRevision,
  reviewIsDue,
  synchronizeRevisions,
} from "@/lib/calculations/revision";
import { isPracticeUrl } from "@/lib/utils/urls";
import { problemReducer } from "@/features/problems/reducer";
import type {
  AppAction,
  AppData,
  StudyEvent,
  StudyTask,
  Workspace,
  WorkspaceAction,
} from "@/types/workspace";

function taskEvent(task: StudyTask, workspace: Workspace): StudyEvent {
  const known =
    task.category === "DSA" &&
    task.problemId &&
    getProblem(workspace, task.problemId);
  return {
    id: `task:${task.id}`,
    kind: known ? "solve" : "task",
    date: task.completedOn!,
    problemId: known ? known.id : null,
    label: task.title,
  };
}

export function workspaceReducer(
  workspace: Workspace,
  action: WorkspaceAction,
): Workspace {
  switch (action.type) {
    case "core-item-preference":
      return corePreferenceReducer(workspace, action);
    case "save-custom-problem":
    case "archive-custom-problem":
      return customProblemReducer(workspace, action);
    case "problem-status":
    case "problem-bookmark":
    case "problem-note":
      return problemReducer(workspace, action);
    case "save-task": {
      const existing = workspace.tasks.find((task) => task.id === action.id);
      const input = action.task;
      if (!input.title.trim() || input.title.trim().length > 120)
        return workspace;
      if (!isPracticeUrl(input.url)) return workspace;
      if (
        input.problemId &&
        (input.category !== "DSA" || !getProblem(workspace, input.problemId))
      )
        return workspace;
      const task: StudyTask = {
        ...input,
        title: input.title.trim(),
        id: action.id,
        completedOn: existing?.completedOn ?? null,
      };
      const tasks = existing
        ? workspace.tasks.map((item) => (item.id === action.id ? task : item))
        : [...workspace.tasks, task];
      const events = task.completedOn
        ? [
            ...workspace.events.filter(
              (event) => event.id !== `task:${task.id}`,
            ),
            taskEvent(task, workspace),
          ]
        : workspace.events;
      return {
        ...workspace,
        tasks,
        events,
        revisions: synchronizeRevisions(events, workspace.revisions),
      };
    }
    case "toggle-task": {
      const task = workspace.tasks.find((task) => task.id === action.id);
      if (!task) return workspace;
      const nextTask = {
        ...task,
        completedOn: task.completedOn ? null : action.date,
      };
      let events = workspace.events.filter(
        (event) => event.id !== `task:${task.id}`,
      );
      if (nextTask.completedOn)
        events = [...events, taskEvent(nextTask, workspace)];
      return {
        ...workspace,
        tasks: workspace.tasks.map((item) =>
          item.id === task.id ? nextTask : item,
        ),
        events,
        revisions: synchronizeRevisions(events, workspace.revisions),
      };
    }
    case "delete-task":
      // Deleting a checklist entry preserves its recorded study history. Undo first to retract it.
      return {
        ...workspace,
        tasks: workspace.tasks.filter((task) => task.id !== action.id),
      };
    case "complete-review": {
      const record = workspace.revisions.find(
        (record) => record.problemId === action.problemId,
      );
      const eventId = `revision:${action.problemId}:${action.date}`;
      if (
        !record ||
        !getProblem(workspace, action.problemId) ||
        !reviewIsDue(record, workspace.events, action.date) ||
        workspace.events.some((event) => event.id === eventId)
      )
        return workspace;
      return {
        ...workspace,
        revisions: workspace.revisions.map((item) =>
          item.problemId === action.problemId
            ? advanceRevision(item, action.date)
            : item,
        ),
        events: [
          ...workspace.events,
          {
            id: eventId,
            kind: "revision",
            date: action.date,
            problemId: action.problemId,
            label:
              getProblem(workspace, action.problemId)?.title ??
              "Problem review",
          },
        ],
      };
    }
    case "settings":
      if (
        !Number.isInteger(action.weeklyGoal) ||
        action.weeklyGoal < 1 ||
        action.weeklyGoal > 100 ||
        action.displayName.trim().length > 40
      )
        return workspace;
      return {
        ...workspace,
        displayName: action.displayName.trim(),
        weeklyGoal: action.weeklyGoal,
      };
  }
}

export function appReducer(data: AppData, action: AppAction): AppData {
  if (action.type === "switch-workspace")
    return { ...data, activeWorkspace: action.mode };
  if (action.type === "collapse-sidebar")
    return { ...data, sidebarCollapsed: action.collapsed };
  if (action.type === "reset-workspace")
    return {
      ...data,
      workspaces: {
        ...data.workspaces,
        [action.mode]: createWorkspace(action.mode, action.date),
      },
    };
  const active = data.activeWorkspace;
  const workspace = workspaceReducer(data.workspaces[active], action);
  return workspace === data.workspaces[active]
    ? data
    : { ...data, workspaces: { ...data.workspaces, [active]: workspace } };
}
