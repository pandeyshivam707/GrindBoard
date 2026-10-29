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
}

export interface AppData {
  version: 1;
  activeWorkspace: WorkspaceMode;
  sidebarCollapsed: boolean;
  workspaces: Record<WorkspaceMode, Workspace>;
}

export type TaskInput = Pick<
  StudyTask,
  "title" | "category" | "problemId" | "url"
>;

export type WorkspaceAction =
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
