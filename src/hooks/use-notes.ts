"use client";
import { useEffect, useSyncExternalStore } from "react";
import { getNotesStores } from "@/features/notes/store";
import type { WorkspaceMode } from "@/types/workspace";
import { workspaceStore } from "@/features/workspace/store";
const serverSnapshot = () => null;
export function useNotes(workspace: WorkspaceMode) {
  const store = getNotesStores()[workspace];
  const persistence = useSyncExternalStore(
    workspaceStore.subscribe,
    workspaceStore.getPersistence,
    serverSnapshot,
  );
  useEffect(() => {
    if (workspace === "fresh" && persistence?.refreshEpoch) void store.reload();
  }, [workspace, store, persistence?.refreshEpoch]);
  useEffect(() => {
    if (workspace !== "fresh") return;
    const refresh = () => {
      if (document.visibilityState === "visible") void store.reload();
    };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [workspace, store]);
  return {
    snapshot: useSyncExternalStore(
      store.subscribe,
      store.getSnapshot,
      serverSnapshot,
    ),
    store,
  };
}
