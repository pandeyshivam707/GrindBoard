"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useWorkspace } from "@/hooks/use-workspace";
import { useNoteComposer } from "@/hooks/use-note-composer";
import { TaskDialog } from "@/components/dashboard/task-dialog";
import {
  coreLessonDefaults,
  type LessonIdentity,
} from "@/features/core-cs/lesson-defaults";
import { recallHref } from "@/features/core-cs/recall-selection";
import type { WorkspaceMode } from "@/types/workspace";

interface Props {
  item: LessonIdentity;
  canonicalUrl: string | null;
  practiceHref: string | null;
}
export function LessonActions(props: Props) {
  const { scopeVersion, workspace, persistence, refresh } = useWorkspace();
  const unavailable = !workspace;
  const blocked =
    unavailable ||
    (workspace.mode === "fresh" &&
      !["ready", "saved"].includes(persistence?.status ?? ""));
  return (
    <ScopedLessonActions
      key={`${scopeVersion}:${workspace?.mode ?? "unavailable"}:${props.item.id}`}
      {...props}
      mode={workspace?.mode ?? "demo"}
      blocked={blocked}
      recovery={unavailable || (workspace.mode === "fresh" && blocked)}
      message={
        unavailable && persistence?.status === "loading"
          ? "Loading your workspace tools…"
          : blocked
            ? (persistence?.message ??
              "Your workspace is not available. Refresh it before creating a task or note.")
            : null
      }
      refresh={refresh}
    />
  );
}

function ScopedLessonActions({
  item,
  canonicalUrl,
  practiceHref,
  mode,
  blocked,
  message,
  recovery,
  refresh,
}: Props & {
  mode: WorkspaceMode;
  blocked: boolean;
  message: string | null;
  recovery: boolean;
  refresh: () => Promise<void>;
}) {
  const defaults = coreLessonDefaults(item, canonicalUrl);
  const composer = useNoteComposer(mode, undefined, defaults.note);
  const [taskOpen, setTaskOpen] = useState(false);
  const [taskNotice, setTaskNotice] = useState("");
  const taskOpener = useRef<HTMLButtonElement>(null);
  function closeTask() {
    setTaskOpen(false);
    requestAnimationFrame(() => taskOpener.current?.focus());
  }
  return (
    <div className="core-lesson-tools">
      <nav className="core-lesson-actions" aria-label="Study actions">
        <Link
          className="core-text-link"
          href={recallHref(item.subject, undefined, item.id)}
        >
          Test my recall
        </Link>
        {practiceHref && (
          <Link className="core-text-link" href={practiceHref}>
            Practice SQL
          </Link>
        )}
        <button
          className="core-text-link"
          ref={taskOpener}
          type="button"
          disabled={blocked}
          onClick={() => {
            setTaskNotice("");
            setTaskOpen(true);
          }}
        >
          Add study task
        </button>
        <button
          className="core-text-link"
          type="button"
          disabled={blocked}
          onClick={() => {
            setTaskNotice("");
            composer.create();
          }}
        >
          Create study note
        </button>
        <Link className="core-text-link" href="/notes">
          Open Notes Library
        </Link>
      </nav>
      {message && (
        <div className="core-tools-message" role="status">
          <p>{message}</p>
          {recovery && (
            <button
              className="core-text-link"
              type="button"
              onClick={() => void refresh()}
            >
              Refresh workspace tools
            </button>
          )}
        </div>
      )}
      {taskNotice && (
        <p className="core-tools-message" role="status">
          {taskNotice}{" "}
          <Link className="core-text-link" href="/dashboard#focus">
            View on Dashboard
          </Link>
        </p>
      )}
      {composer.notice && (
        <p className="core-tools-message" role="status">
          {composer.notice}{" "}
          <Link className="core-text-link" href="/notes">
            View saved notes
          </Link>
        </p>
      )}
      {taskOpen && (
        <TaskDialog
          task={null}
          creationDefaults={defaults.task}
          onClose={closeTask}
          onSaved={() =>
            setTaskNotice(
              mode === "demo"
                ? "Study task added to this browser’s Demo workspace."
                : "Study task saved to your account.",
            )
          }
        />
      )}
      {composer.elements}
    </div>
  );
}
