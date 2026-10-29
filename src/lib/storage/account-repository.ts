import { createAppData, createWorkspace } from "@/data/workspaces";
import { localDateKey } from "@/lib/calculations/dates";
import { parseStoredData } from "./schema";
import {
  createLocalRepository,
  STORAGE_KEY,
  RECOVERY_KEY,
  type StorageLike,
  type WorkspaceRepository,
} from "./repository";

export function accountStorageKey(owner: string) {
  if (
    owner !== "guest" &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      owner,
    )
  )
    throw new Error("Invalid account scope");
  return owner === "guest"
    ? "grindboard:public-demo:v1"
    : `grindboard:account:${owner}:workspace:v1`;
}
export function accountNotesDatabase(owner: string) {
  accountStorageKey(owner);
  return owner === "guest"
    ? "grindboard:markdown-notes"
    : `grindboard:account:${owner}:markdown-notes`;
}

/** Namespace existing adapters; never adopt or overwrite the unclaimed Fresh workspace. */
export function createAccountRepository(
  storage: StorageLike,
  owner: string,
  today = localDateKey(),
): WorkspaceRepository {
  const key = accountStorageKey(owner);
  const adapter: StorageLike = {
    getItem(name) {
      const found = storage.getItem(
        name === STORAGE_KEY ? key : `${key}:recovery`,
      );
      if (found !== null || name !== STORAGE_KEY || owner !== "guest")
        return found;
      const oldRaw = storage.getItem(STORAGE_KEY);
      const old = oldRaw ? parseStoredData(oldRaw) : null;
      if (!old) return null;
      const demoOnly = createAppData(today);
      demoOnly.workspaces.demo = old.workspaces.demo;
      demoOnly.sidebarCollapsed = old.sidebarCollapsed;
      return JSON.stringify(demoOnly);
    },
    setItem(name, value) {
      storage.setItem(name === RECOVERY_KEY ? `${key}:recovery` : key, value);
    },
  };
  const repository = createLocalRepository(
    adapter,
    today,
    owner === "guest" ? "demo" : "fresh",
  );
  return {
    load() {
      const result = repository.load();
      return owner !== "guest"
        ? result
        : {
            ...result,
            data: {
              ...result.data,
              activeWorkspace: "demo",
              workspaces: {
                demo: result.data.workspaces.demo,
                fresh: createWorkspace("fresh", today),
              },
            },
          };
    },
    save: repository.save,
  };
}
