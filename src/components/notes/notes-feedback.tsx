import type { NotesSnapshot } from "@/features/notes/store";
export function NotesFeedback({
  snapshot,
  retry,
}: {
  snapshot: NotesSnapshot | null;
  retry: () => void;
}) {
  return (
    <>
      {(!snapshot || snapshot.loading) && (
        <p className="note-help" role="status">
          Loading Markdown notes…
        </p>
      )}
      {snapshot?.warning && (
        <p className="note-warning" role="status">
          {snapshot.warning}
        </p>
      )}
      {snapshot?.error && (
        <div className="note-warning" role="alert">
          <p>{snapshot.error}</p>
          <button className="button button-outline" onClick={retry}>
            Retry note storage
          </button>
        </div>
      )}
    </>
  );
}
