import type { WorkspaceMode } from "./workspace";

// Serializable original text and relationships; no rendered HTML or duplicated progress.
export interface MarkdownNote {
  id: string;
  workspace: WorkspaceMode;
  title: string;
  markdown: string;
  originalFilename: string | null;
  createdAt: string;
  updatedAt: string;
  linkedProblemIds: string[];
}

export interface NoteCollection {
  version: 1;
  workspace: WorkspaceMode;
  documents: MarkdownNote[];
}
