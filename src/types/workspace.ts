import type { CoreItemPreference } from "@/features/core-cs/model";

export type DateKey = string;
export type WorkspaceMode = "fresh" | "demo";
export type Difficulty = "Easy" | "Medium" | "Hard";
export type TaskCategory =
  "DSA" | "Core CS" | "Aptitude" | "Communication" | "General study";

export interface Problem {
  id: string;
  title: string;
  topic: string;
  difficulty: Difficulty;
  url: string;
  description: string;
  sourceTopicUrl: string;
}

export interface CustomProblem extends Problem {
  origin: "custom";
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ProblemStatus = "not-started" | "attempted" | "solved";
export interface ProblemPreference {
  attempted: boolean;
  bookmarked: boolean;
  notes: string;
}

export interface StudyTask {
  id: string;
  title: string;
  category: TaskCategory;
  problemId: string | null;
  url: string;
  completedOn: DateKey | null;
}

export interface StudyEvent {
  id: string;
  kind: "task" | "solve" | "revision";
  date: DateKey;
  problemId: string | null;
  label: string;
}

export interface RevisionRecord {
  problemId: string;
  lastReviewedOn: DateKey | null;
  nextReviewOn: DateKey;
  step: number;
}

export interface Workspace {
  mode: WorkspaceMode;
  displayName: string;
  weeklyGoal: number;
  tasks: StudyTask[];
  events: StudyEvent[];
  revisions: RevisionRecord[];
  problemPreferences: Record<string, ProblemPreference>;
  customProblems: CustomProblem[];
  coreItemPreferences: Record<string, CoreItemPreference>;
}

export interface AppData {
  version: 3;
  activeWorkspace: WorkspaceMode;
  sidebarCollapsed: boolean;
  workspaces: Record<WorkspaceMode, Workspace>;
}

export type TaskInput = Pick<
  StudyTask,
  "title" | "category" | "problemId" | "url"
>;

export type WorkspaceAction =
  | { type: "core-item-preference"; itemId: string; field: keyof CoreItemPreference; value: boolean }
  | {
      type: "save-custom-problem";
      problem: CustomProblem;
      date: DateKey;
      expectedUpdatedAt?: string;
      initialStatus?: ProblemStatus;
      quickNotes?: string;
    }
  | {
      type: "archive-custom-problem";
      problemId: string;
      archived: boolean;
      timestamp: string;
    }
  | {
      type: "problem-status";
      problemId: string;
      status: ProblemStatus;
      date: DateKey;
    }
  | { type: "problem-bookmark"; problemId: string }
  | { type: "problem-note"; problemId: string; notes: string }
  | { type: "save-task"; task: TaskInput; id: string; date: DateKey }
  | { type: "toggle-task"; id: string; date: DateKey }
  | { type: "delete-task"; id: string }
  | { type: "complete-review"; problemId: string; date: DateKey }
  | { type: "settings"; displayName: string; weeklyGoal: number };

export type AppAction =
  | WorkspaceAction
  | { type: "switch-workspace"; mode: WorkspaceMode }
  | { type: "reset-workspace"; mode: WorkspaceMode; date: DateKey }
  | { type: "collapse-sidebar"; collapsed: boolean };
