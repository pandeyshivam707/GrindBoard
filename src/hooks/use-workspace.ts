"use client";

import { useSyncExternalStore } from "react";
import { workspaceStore } from "@/features/workspace/store";

const serverSnapshot = () => null;

export function useWorkspace() {
  const snapshot = useSyncExternalStore(
    workspaceStore.subscribe,
    workspaceStore.getSnapshot,
    serverSnapshot,
  );
  return {
    data: snapshot?.data ?? null,
    workspace: snapshot
      ? snapshot.data.workspaces[snapshot.data.activeWorkspace]
      : null,
    warning: snapshot?.warning,
    dispatch: workspaceStore.dispatch,
  };
}
