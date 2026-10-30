"use client";
import Link from "next/link";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { BookOpen } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import type { MarkdownNote } from "@/types/notes";

export function ReadStudyNotes({
  problemId,
  title,
  notes,
  newTab = false,
  showLabel = false,
}: {
  problemId: string;
  title: string;
  notes: readonly MarkdownNote[];
  newTab?: boolean;
  showLabel?: boolean;
}) {
  if (!notes.length) return null;
  const href = (note: MarkdownNote) =>
    `/notes/${note.id}?from=${encodeURIComponent(problemId)}`;
  if (notes.length === 1)
    return (
      <Tooltip label="Read study notes">
        <Link
          className="problem-read-notes"
          href={href(notes[0])}
          target={newTab ? "_blank" : undefined}
          rel={newTab ? "noopener noreferrer" : undefined}
          aria-label={`Read study notes for ${title}`}
        >
          <BookOpen size={16} />
          {showLabel && "Open linked notes"}
        </Link>
      </Tooltip>
    );
  return (
    <DropdownMenu.Root>
      <Tooltip label="Read study notes">
        <DropdownMenu.Trigger
          className="problem-read-notes"
          aria-label={`Read study notes for ${title}`}
        >
          <BookOpen size={16} />
          {showLabel && `Open linked notes (${notes.length})`}
        </DropdownMenu.Trigger>
      </Tooltip>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="dropdown-content study-notes-menu"
          align="end"
          sideOffset={7}
          aria-label={`Study notes for ${title}`}
        >
          <DropdownMenu.Label className="dropdown-label">
            Choose a study note
          </DropdownMenu.Label>
          {notes.map((note) => (
            <DropdownMenu.Item key={note.id} asChild>
              <Link
                href={href(note)}
                className="dropdown-item"
                target={newTab ? "_blank" : undefined}
                rel={newTab ? "noopener noreferrer" : undefined}
              >
                <BookOpen size={14} />
                {note.title}
              </Link>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
