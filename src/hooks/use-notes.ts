"use client";
import { useSyncExternalStore } from "react";
import { getNotesStores } from "@/features/notes/store";
import type { WorkspaceMode } from "@/types/workspace";
const serverSnapshot = () => null;
export function useNotes(workspace: WorkspaceMode) {
  const store = getNotesStores()[workspace];
  return {
    snapshot: useSyncExternalStore(
      store.subscribe,
      store.getSnapshot,
      serverSnapshot,
    ),
    store,
  };
}
