import type { MarkdownNote } from "@/types/notes";
export function indexStudyNotes(notes: readonly MarkdownNote[]) {
  const index = new Map<string, MarkdownNote[]>();
  for (const note of [...notes].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  )) {
    for (const id of note.linkedProblemIds) {
      const linked = index.get(id);
      if (linked) linked.push(note);
      else index.set(id, [note]);
    }
  }
  return index;
}
