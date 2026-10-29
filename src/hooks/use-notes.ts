"use client";
import { useSyncExternalStore } from "react";
import { notesStores } from "@/features/notes/store";
import type { WorkspaceMode } from "@/types/workspace";
const serverSnapshot = () => null;
export function useNotes(workspace: WorkspaceMode) {
  const store = notesStores[workspace];
  return {
    snapshot: useSyncExternalStore(
      store.subscribe,
      store.getSnapshot,
      serverSnapshot,
    ),
    store,
  };
}
