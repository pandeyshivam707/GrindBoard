import { z } from "zod";
import {
  problemReferenceSchema,
  MAX_CUSTOM_PROBLEMS,
} from "@/features/problems/custom-model";
import { newUuid } from "@/lib/utils/ids";
import type { MarkdownNote } from "@/types/notes";
import type { WorkspaceMode } from "@/types/workspace";

export const MAX_NOTE_BYTES = 512 * 1024;
const controlCharacters = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
export function markdownError(text: string): string | null {
  if (!text.trim())
    return "The Markdown document is empty. Add some text first.";
  if (new TextEncoder().encode(text).byteLength > MAX_NOTE_BYTES)
    return "This document is too large. The limit is 512 KiB per note.";
  if (controlCharacters.test(text))
    return "This file contains binary or unsupported control characters. Choose a UTF-8 Markdown text file.";
  return null;
}

export const noteSchema: z.ZodType<MarkdownNote> = z
  .strictObject({
    id: z.uuid(),
    workspace: z.enum(["fresh", "demo"]),
    title: z.string().trim().min(1).max(160),
    markdown: z.string().refine((value) => !markdownError(value)),
    originalFilename: z.string().min(1).max(255).nullable(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
    linkedProblemIds: z
      .array(problemReferenceSchema)
      .max(370 + MAX_CUSTOM_PROBLEMS),
  })
  .refine(
    (note) =>
      note.updatedAt >= note.createdAt &&
      new Set(note.linkedProblemIds).size === note.linkedProblemIds.length,
  );

export function noteTitle(markdown: string, filename?: string): string {
  const heading = markdown.match(/^\uFEFF? {0,3}#\s+(.+?)\s*#*\s*$/m)?.[1];
  return (
    heading ||
    filename?.replace(/\.(md|markdown)$/i, "") ||
    "Untitled note"
  ).slice(0, 160);
}

export async function readMarkdownFile(
  file: File,
): Promise<{ title: string; markdown: string; originalFilename: string }> {
  if (!/\.(md|markdown)$/i.test(file.name))
    throw new Error("Unsupported file format. Choose a .md or .markdown file.");
  if (!file.size)
    throw new Error(
      "This file is empty. Choose a Markdown document with some text.",
    );
  if (file.size > MAX_NOTE_BYTES)
    throw new Error("This file is too large. The limit is 512 KiB per note.");
  if (
    file.type &&
    ![
      "text/markdown",
      "text/x-markdown",
      "text/plain",
      "application/octet-stream",
    ].includes(file.type)
  )
    throw new Error("This file is not a supported Markdown text file.");
  let markdown: string;
  try {
    // Preserve CRLF and a UTF-8 BOM, if supplied, for lossless text downloads.
    markdown = new TextDecoder("utf-8", {
      fatal: true,
      ignoreBOM: true,
    }).decode(await file.arrayBuffer());
  } catch {
    throw new Error(
      "This file could not be read as UTF-8 text. Export it as UTF-8 Markdown and try again.",
    );
  }
  const error = markdownError(markdown);
  if (error) throw new Error(error);
  return {
    title: noteTitle(markdown, file.name),
    markdown,
    originalFilename: file.name.slice(0, 255),
  };
}

/** Editable creation-only seed; never accepts identity, timestamps or DSA references. */
export type NoteCreationDefaults = Partial<
  Pick<MarkdownNote, "title" | "markdown">
>;

export function newNote(
  workspace: WorkspaceMode,
  linkedProblemIds: string[] = [],
  defaults?: NoteCreationDefaults,
): MarkdownNote {
  const now = new Date().toISOString();
  return {
    id: newUuid(),
    workspace,
    title: defaults?.title ?? "",
    markdown: defaults?.markdown ?? "",
    originalFilename: null,
    createdAt: now,
    updatedAt: now,
    linkedProblemIds,
  };
}

export function noteExcerpt(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " [code] ")
    .replace(/!?(?:\[([^\]]*)\])\([^)]*\)/g, "$1")
    .replace(/[#*_>`~|]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}
