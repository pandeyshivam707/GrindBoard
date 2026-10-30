"use client";

import { useCallback, useSyncExternalStore } from "react";
import { workspaceStore } from "@/features/workspace/store";
import type { AppAction } from "@/types/workspace";

const serverSnapshot = () => null;

export function useWorkspace() {
  const snapshot = useSyncExternalStore(
    workspaceStore.subscribe,
    workspaceStore.getSnapshot,
    serverSnapshot,
  );
  const scopeVersion = workspaceStore.getScopeVersion();
  const dispatch = useCallback(
    (action: AppAction) => workspaceStore.dispatch(action, scopeVersion),
    [scopeVersion],
  );
  return {
    data: snapshot?.data ?? null,
    workspace: snapshot
      ? snapshot.data.workspaces[snapshot.data.activeWorkspace]
      : null,
    warning: snapshot?.warning,
    dispatch,
  };
}
