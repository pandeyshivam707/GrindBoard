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
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => snapshot,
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
      if (!snapshot) return;
      const data = appReducer(snapshot.data, action);
      if (data === snapshot.data) return;
      const warning = repository.save(data);
      snapshot = { data, warning: warning ?? snapshot.warning };
      listeners.forEach((notify) => notify());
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
