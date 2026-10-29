import { appReducer } from "./reducer";
import {
  createLocalRepository,
  type WorkspaceRepository,
} from "@/lib/storage/repository";
import type { AppAction, AppData } from "@/types/workspace";

export interface WorkspaceSnapshot {
  data: AppData;
  warning: string | null;
}

export function createWorkspaceStore(repository: WorkspaceRepository) {
  let snapshot: WorkspaceSnapshot | null = null;
  let saveWarning: string | null = null;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => snapshot,
    // The shell retains earlier warnings; save feedback needs this write's result.
    getSaveWarning: () => saveWarning,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      if (!snapshot) {
        snapshot = repository.load();
        listeners.forEach((notify) => notify());
      }
      return () => {
        listeners.delete(listener);
      };
    },
    dispatch: (action: AppAction) => {
      if (!snapshot) return false;
      const data = appReducer(snapshot.data, action);
      if (data === snapshot.data) return false;
      const warning = repository.save(data);
      saveWarning = warning;
      snapshot = { data, warning: warning ?? snapshot.warning };
      listeners.forEach((notify) => notify());
      return true;
    },
  };
}

const browserStorage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) =>
    window.localStorage.setItem(key, value),
};

// Initialization is deferred until a browser subscribes; SSR never reads browser storage.
export const workspaceStore = createWorkspaceStore(
  createLocalRepository(browserStorage),
);
