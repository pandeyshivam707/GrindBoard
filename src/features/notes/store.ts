import {
  createNotesRepository,
  noteStorageMessage,
  type NotesRepository,
} from "@/lib/storage/notes-repository";
import type { MarkdownNote } from "@/types/notes";
import type { WorkspaceMode } from "@/types/workspace";
import { workspaceStore } from "@/features/workspace/store";
import { getProblem } from "@/features/problems/catalog";

export const notesRepository = createNotesRepository(
  undefined,
  undefined,
  (mode, id) =>
    !!getProblem(workspaceStore.getSnapshot()?.data.workspaces[mode], id),
);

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
  const listeners = new Set<() => void>();
  const publish = (next: NotesSnapshot) => {
    snapshot = next;
    listeners.forEach((listener) => listener());
  };
  const enqueue = <T>(work: () => Promise<T>) => {
    const operation = queue.then(work);
    queue = operation.catch(() => {});
    return operation;
  };
  const reload = () =>
    enqueue(async () => {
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
    save(note: MarkdownNote, expectedUpdatedAt?: string) {
      return enqueue(async () => {
        if (note.workspace !== workspace) throw new Error("Wrong workspace");
        await repository.save(note, expectedUpdatedAt);
        publish({
          notes: [
            ...(snapshot?.notes ?? []).filter((item) => item.id !== note.id),
            note,
          ],
          loading: false,
          error: null,
          warning: snapshot?.warning ?? null,
        });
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
export const notesStores = {
  fresh: createNotesStore("fresh", notesRepository),
  demo: createNotesStore("demo", notesRepository),
};
