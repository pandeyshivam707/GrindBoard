import {
  createNotesRepository,
  noteStorageMessage,
  type NotesRepository,
} from "@/lib/storage/notes-repository";
import type { MarkdownNote } from "@/types/notes";
import type { WorkspaceMode } from "@/types/workspace";
import { workspaceStore } from "@/features/workspace/store";
import { getProblem } from "@/features/problems/catalog";

export interface NotesSnapshot {
  notes: MarkdownNote[];
  loading: boolean;
  error: string | null;
  warning: string | null;
}
export function createNotesStore(
  workspace: WorkspaceMode,
  repository: NotesRepository,
) {
  let snapshot: NotesSnapshot | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  let disposed = false;
  let refreshing: Promise<void> | undefined;
  const listeners = new Set<() => void>();
  const publish = (next: NotesSnapshot) => {
    if (disposed) return;
    snapshot = next;
    listeners.forEach((listener) => listener());
  };
  const enqueue = <T>(work: () => Promise<T>) => {
    const operation = queue.then(() => {
      if (disposed) throw new Error("The account changed. Reopen your notes.");
      return work();
    });
    queue = operation.catch(() => {});
    return operation;
  };
  const reload = () => {
    if (refreshing) return refreshing;
    refreshing = enqueue(async () => {
      publish({
        notes: snapshot?.notes ?? [],
        loading: true,
        error: null,
        warning: snapshot?.warning ?? null,
      });
      try {
        const result = await repository.list(workspace);
        publish({ ...result, loading: false, error: null });
      } catch (error) {
        publish({
          notes: snapshot?.notes ?? [],
          loading: false,
          warning: snapshot?.warning ?? null,
          error: noteStorageMessage(error),
        });
      }
    });
    void refreshing
      .finally(() => {
        refreshing = undefined;
      })
      .catch(() => {});
    return refreshing;
  };
  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (!snapshot) {
        snapshot = { notes: [], loading: true, error: null, warning: null };
        void reload();
      }
      return () => {
        listeners.delete(listener);
      };
    },
    reload,
    dispose() {
      disposed = true;
      snapshot = null;
      listeners.clear();
    },
    save(note: MarkdownNote, expectedUpdatedAt?: string) {
      return enqueue(async () => {
        if (note.workspace !== workspace) throw new Error("Wrong workspace");
        const saved = (await repository.save(note, expectedUpdatedAt)) ?? note;
        publish({
          notes: [
            ...(snapshot?.notes ?? []).filter((item) => item.id !== note.id),
            saved,
          ],
          loading: false,
          error: null,
          warning: snapshot?.warning ?? null,
        });
        return saved;
      });
    },
    remove(note: MarkdownNote) {
      return enqueue(async () => {
        if (note.workspace !== workspace) throw new Error("Wrong workspace");
        await repository.remove(note);
        publish({
          notes: (snapshot?.notes ?? []).filter((item) => item.id !== note.id),
          loading: false,
          error: null,
          warning: snapshot?.warning ?? null,
        });
      });
    },
    clear() {
      return enqueue(async () => {
        await repository.clear(workspace);
        publish({ notes: [], loading: false, error: null, warning: null });
      });
    },
  };
}
let previousScope: number | undefined;
let family: {
  fresh: ReturnType<typeof createNotesStore>;
  demo: ReturnType<typeof createNotesStore>;
};
// Clear private note snapshots immediately on logout/scope invalidation, even
// when the next public route never mounts the Notes Library.
workspaceStore.subscribe(() => {
  if (family && previousScope !== workspaceStore.getScopeVersion()) {
    family.fresh.dispose();
    family.demo.dispose();
  }
});
export function getNotesStores() {
  const owner = workspaceStore.getOwner();
  const scope = workspaceStore.getScopeVersion();
  if (family && scope === previousScope) return family;
  if (family) {
    family.fresh.dispose();
    family.demo.dispose();
  }
  previousScope = scope;
  const repository = createNotesRepository(
    undefined,
    "grindboard:markdown-notes",
    (mode, id) =>
      workspaceStore.getOwner() === owner &&
      workspaceStore.getScopeVersion() === scope &&
      !!getProblem(workspaceStore.getSnapshot()?.data.workspaces[mode], id),
  );
  const allowed = (mode: WorkspaceMode) => {
    if (
      !owner ||
      workspaceStore.getOwner() !== owner ||
      workspaceStore.getScopeVersion() !== scope ||
      (owner === "guest" && mode !== "demo")
    )
      throw new Error(
        "The account changed. Reopen your workspace before editing notes.",
      );
  };
  const selectRepository = (mode: WorkspaceMode) => {
    if (mode === "demo") return repository;
    const cloud = workspaceStore.getCloudRepository();
    if (!cloud) throw new Error("Personal cloud workspace is not configured.");
    return cloud.notes;
  };
  const scoped: NotesRepository = {
    async list(mode) {
      allowed(mode);
      const result = await selectRepository(mode).list(mode);
      allowed(mode);
      return result;
    },
    async save(note, at) {
      allowed(note.workspace);
      const result = await selectRepository(note.workspace).save(note, at);
      allowed(note.workspace);
      if (note.workspace === "fresh") await workspaceStore.refresh();
      allowed(note.workspace);
      return result;
    },
    async remove(note) {
      allowed(note.workspace);
      await selectRepository(note.workspace).remove(note);
      allowed(note.workspace);
      if (note.workspace === "fresh") await workspaceStore.refresh();
      allowed(note.workspace);
    },
    async clear(mode) {
      allowed(mode);
      await selectRepository(mode).clear(mode);
      allowed(mode);
    },
    async readCollection(mode) {
      allowed(mode);
      const result = await selectRepository(mode).readCollection(mode);
      allowed(mode);
      return result;
    },
  };
  family = {
    fresh: createNotesStore("fresh", scoped),
    demo: createNotesStore("demo", scoped),
  };
  return family;
}
