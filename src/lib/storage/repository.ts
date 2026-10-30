import { createAppData } from "@/data/workspaces";
import { localDateKey } from "@/lib/calculations/dates";
import { parseStoredData } from "./schema";
import type { AppData, DateKey, WorkspaceMode } from "@/types/workspace";

export const STORAGE_KEY = "grindboard:workspace:v1";
export const RECOVERY_KEY = "grindboard:recovery:v1";
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export interface WorkspaceRepository {
  load(): { data: AppData; warning: string | null };
  save(data: AppData): string | null;
}

// Replace this adapter for a database later; components never access localStorage directly.
export function createLocalRepository(
  storage: StorageLike,
  today: DateKey = localDateKey(),
  initialWorkspace: WorkspaceMode = "demo",
): WorkspaceRepository {
  let protectedData = false;
  return {
    load() {
      const fallback = createAppData(today);
      fallback.activeWorkspace = initialWorkspace;
      try {
        const raw = storage.getItem(STORAGE_KEY);
        if (!raw) {
          storage.setItem(STORAGE_KEY, JSON.stringify(fallback));
          return { data: fallback, warning: null };
        }
        const parsed = parseStoredData(raw);
        if (parsed) return { data: parsed, warning: null };
        // Keep the original intact before replacing an unsupported/corrupt schema.
        try {
          if (storage.getItem(RECOVERY_KEY) !== null) protectedData = true;
          else storage.setItem(RECOVERY_KEY, raw);
        } catch {
          protectedData = true;
        }
        return {
          data: fallback,
          warning: protectedData
            ? "Saved data could not be read. Your original is preserved; this session will not overwrite it."
            : "Saved data could not be read. A recovery copy was preserved, and a new local workspace was opened.",
        };
      } catch {
        return {
          data: fallback,
          warning:
            "Browser storage is unavailable. Changes will last for this session only.",
        };
      }
    },
    save(data) {
      if (protectedData)
        return "Your unreadable saved data is preserved. Changes in this session cannot be saved.";
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(data));
        return null;
      } catch {
        return "Changes are in memory only. Browser storage is unavailable or full; keep this tab open.";
      }
    },
  };
}
