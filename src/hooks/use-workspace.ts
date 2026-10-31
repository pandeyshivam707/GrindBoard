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
  const mode = snapshot?.data.activeWorkspace;
  const persistence = useSyncExternalStore(
    workspaceStore.subscribe,
    workspaceStore.getPersistence,
    serverSnapshot,
  );
  const dispatch = useCallback(
    (action: AppAction, expectedVersion?: string) =>
      workspaceStore.dispatch(action, scopeVersion, expectedVersion, mode),
    [scopeVersion, mode],
  );
  return {
    scopeVersion,
    data: snapshot?.data ?? null,
    workspace: snapshot
      ? snapshot.data.workspaces[snapshot.data.activeWorkspace]
      : null,
    warning: snapshot?.warning,
    persistence,
    refresh: workspaceStore.refresh,
    dispatch,
  };
}
