import { noteSchema } from "@/features/notes/model";
import { PROBLEM_BY_ID } from "@/data/problems";
import type { MarkdownNote, NoteCollection } from "@/types/notes";
import type { WorkspaceMode } from "@/types/workspace";

export const NOTES_DATABASE = "grindboard:markdown-notes";
export const NOTES_STORE = "documents";
export interface NotesResult {
  notes: MarkdownNote[];
  warning: string | null;
}
export interface NotesRepository {
  list(workspace: WorkspaceMode): Promise<NotesResult>;
  save(note: MarkdownNote, expectedUpdatedAt?: string): Promise<void | MarkdownNote>;
  remove(note: MarkdownNote): Promise<void>;
  clear(workspace: WorkspaceMode): Promise<void>;
  readCollection(workspace: WorkspaceMode): Promise<NoteCollection>;
}

export function noteStorageMessage(error: unknown): string {
  if (
    error instanceof Error &&
    ["QuotaExceededError", "NS_ERROR_DOM_QUOTA_REACHED"].includes(error.name)
  )
    return "Browser storage is full. Your note was not saved. Copy your Markdown before closing this editor.";
  if (error instanceof Error && error.name === "NoteError")
    return error.message;
  return "Markdown storage is unavailable or the write failed. Nothing was confirmed saved. Keep your text, check browser storage permissions, and retry.";
}
function noteError(message: string) {
  const error = new Error(message);
  error.name = "NoteError";
  return error;
}

export function createNotesRepository(
  factory: () => IDBFactory = () => indexedDB,
  databaseName = NOTES_DATABASE,
  resolvesProblem: (workspace: WorkspaceMode, id: string) => boolean = (
    _workspace,
    id,
  ) => !!PROBLEM_BY_ID[id],
): NotesRepository {
  const open = () =>
    new Promise<IDBDatabase>((resolve, reject) => {
      let abandoned = false;
      let request: IDBOpenDBRequest;
      try {
        request = factory().open(databaseName, 1);
      } catch (error) {
        reject(error);
        return;
      }
      request.onupgradeneeded = () => {
        const store = request.result.createObjectStore(NOTES_STORE, {
          keyPath: ["workspace", "id"],
        });
        store.createIndex("workspace", "workspace");
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => {
        abandoned = true;
        reject(
          noteError(
            "Markdown storage is blocked by another tab. Close older Grindboard tabs and retry.",
          ),
        );
      };
      request.onsuccess = () => {
        const database = request.result;
        if (abandoned) {
          database.close();
          return;
        }
        database.onversionchange = () => database.close();
        resolve(database);
      };
    });
  async function transaction<T>(
    mode: IDBTransactionMode,
    run: (
      store: IDBObjectStore,
      done: (value: T) => void,
      fail: (error: Error) => void,
    ) => void,
  ): Promise<T> {
    const database = await open();
    return new Promise<T>((resolve, reject) => {
      let result: T;
      let failure: unknown;
      let tx: IDBTransaction;
      try {
        tx = database.transaction(NOTES_STORE, mode);
      } catch (error) {
        database.close();
        reject(error);
        return;
      }
      const fail = (error: Error) => {
        failure = error;
        tx.abort();
      };
      tx.oncomplete = () => {
        database.close();
        resolve(result);
      };
      tx.onabort = () => {
        database.close();
        reject(failure ?? tx.error ?? new Error("Transaction aborted"));
      };
      tx.onerror = () => {
        failure ??= tx.error;
      };
      try {
        run(
          tx.objectStore(NOTES_STORE),
          (value) => {
            result = value;
          },
          fail,
        );
      } catch (error) {
        failure = error;
        tx.abort();
      }
    });
  }
  const list = (workspace: WorkspaceMode) =>
    transaction<NotesResult>("readonly", (store, done) => {
      const request = store.index("workspace").getAll(workspace);
      request.onsuccess = () => {
        const notes: MarkdownNote[] = [];
        let corrupt = 0;
        let unresolved = 0;
        const records: unknown[] = request.result;
        for (const raw of records) {
          const parsed = noteSchema.safeParse(raw);
          if (parsed.success && parsed.data.workspace === workspace) {
            notes.push(parsed.data);
            if (
              parsed.data.linkedProblemIds.some(
                (id) => !resolvesProblem(workspace, id),
              )
            )
              unresolved++;
          } else corrupt++;
        }
        done({
          notes,
          warning:
            [
              corrupt
                ? `${corrupt} unreadable Markdown record(s) were preserved in storage, not replaced or displayed. Other notes remain available.`
                : "",
              unresolved
                ? `${unresolved} note(s) reference unavailable questions. Their Markdown and links are preserved; you can still read them or edit to unlink unavailable references.`
                : "",
            ]
              .filter(Boolean)
              .join(" ") || null,
        });
      };
    });
  return {
    list,
    async save(input, expectedUpdatedAt) {
      const note = noteSchema.parse(input);
      if (
        note.linkedProblemIds.some((id) => !resolvesProblem(note.workspace, id))
      )
        throw noteError(
          "A linked question is unavailable in this workspace. Your note was not saved. Refresh or unlink the unavailable question before saving.",
        );
      return transaction<void>("readwrite", (store, done, fail) => {
        const get = store.get([note.workspace, note.id]);
        get.onsuccess = () => {
          const old = noteSchema.safeParse(get.result);
          if (
            expectedUpdatedAt === undefined
              ? get.result !== undefined
              : !old.success ||
                old.data.updatedAt !== expectedUpdatedAt ||
                old.data.createdAt !== note.createdAt
          ) {
            fail(
              noteError(
                "This note changed or was removed in another view. Your draft was not saved. Copy it, then reload the library before editing again.",
              ),
            );
            return;
          }
          try {
            store.put(note);
            done(undefined);
          } catch (error) {
            fail(error instanceof Error ? error : new Error("Write failed"));
          }
        };
      });
    },
    remove(note) {
      return transaction<void>("readwrite", (store, done, fail) => {
        const get = store.get([note.workspace, note.id]);
        get.onsuccess = () => {
          const old = noteSchema.safeParse(get.result);
          if (!old.success || old.data.updatedAt !== note.updatedAt) {
            fail(
              noteError(
                "This note changed or was removed. Reload the library before deleting it.",
              ),
            );
            return;
          }
          try {
            store.delete([note.workspace, note.id]);
            done(undefined);
          } catch (error) {
            fail(error instanceof Error ? error : new Error("Deletion failed"));
          }
        };
      });
    },
    clear(workspace) {
      return transaction<void>("readwrite", (store, done, fail) => {
        const request = store.index("workspace").openKeyCursor(workspace);
        request.onsuccess = () => {
          const cursor = request.result;
          if (cursor) {
            try {
              store.delete(cursor.primaryKey);
              cursor.continue();
            } catch (error) {
              fail(error instanceof Error ? error : new Error("Reset failed"));
            }
          } else done(undefined);
        };
      });
    },
    async readCollection(workspace) {
      const result = await list(workspace);
      if (result.warning) throw noteError(result.warning);
      return { version: 1, workspace, documents: result.notes };
    },
  };
}
