import { appReducer } from "./reducer";
import { type WorkspaceRepository } from "@/lib/storage/repository";
import type { AppAction, AppData } from "@/types/workspace";
import { createAccountRepository } from "@/lib/storage/account-repository";
import { createCloudWorkspaceController } from "./cloud-store";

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
      if (warning && action.type === "core-item-preference") {
        snapshot = { ...snapshot, warning };
        listeners.forEach((notify) => notify());
        return false;
      }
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

// Initialized only from a server-verified identity by AuthProvider.
export function createAccountWorkspaceController(
  storage: typeof browserStorage,
) {
  let owner: string | null = null;
  let scopeVersion = 0;
  let store: ReturnType<typeof createWorkspaceStore> | null = null;
  let unsubscribe: (() => void) | undefined;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());
  return {
    getOwner: () => owner,
    getScopeVersion: () => scopeVersion,
    getSnapshot: () => store?.getSnapshot() ?? null,
    getSaveWarning: () => store?.getSaveWarning() ?? null,
    setOwner(next: string | null) {
      if (owner === next && (store || !next)) return;
      unsubscribe?.();
      scopeVersion += 1;
      owner = next;
      store = next
        ? createWorkspaceStore(createAccountRepository(storage, next))
        : null;
      unsubscribe =
        store && listeners.size ? store.subscribe(notify) : undefined;
      notify();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (store && !unsubscribe) unsubscribe = store.subscribe(notify);
      return () => {
        listeners.delete(listener);
      };
    },
    dispatch(action: AppAction, expectedScopeVersion = scopeVersion) {
      // Delayed UI work must not mutate the next account after a scope change.
      if (expectedScopeVersion !== scopeVersion) return false;
      if (
        owner === "guest" &&
        action.type === "switch-workspace" &&
        action.mode === "fresh"
      )
        return false;
      return store?.dispatch(action) ?? false;
    },
  };
}
export const workspaceStore = createCloudWorkspaceController(browserStorage);
