import { safeMarkdownFilename } from "./model";
import type { MarkdownNote } from "@/types/notes";
export function downloadMarkdown(note: MarkdownNote) {
  const url = URL.createObjectURL(
    new Blob([note.markdown], { type: "text/markdown;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = safeMarkdownFilename(note);
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
