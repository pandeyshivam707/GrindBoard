"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { TaskDialog } from "@/components/dashboard/task-dialog";
import { useWorkspace } from "@/hooks/use-workspace";
import type { TaskInput, WorkspaceMode } from "@/types/workspace";

export function RoadmapWorkspaceNotice() {
  const { workspace, persistence, refresh } = useWorkspace();
  const blocked =
    !workspace ||
    (workspace.mode === "fresh" &&
      !["ready", "saved"].includes(persistence?.status ?? ""));
  return (
    <div
      className="roadmap-workspace-notice"
      id="roadmap-workspace-state"
      role="status"
    >
      <p>
        {blocked
          ? (persistence?.message ?? "Loading your workspace tools…")
          : workspace.mode === "demo"
            ? "Demo workspace: tasks stay in this browser and are separate from your account."
            : "Personal workspace: tasks save to your account only after confirmation."}
      </p>
      {blocked && persistence?.status !== "loading" && (
        <button
          className="roadmap-text-action"
          type="button"
          onClick={() => void refresh()}
        >
          Refresh workspace tools
        </button>
      )}
    </div>
  );
}

export function RoadmapTaskAction(props: {
  topicId: string;
  defaults: Pick<TaskInput, "title" | "category" | "url">;
}) {
  const { scopeVersion, workspace, persistence } = useWorkspace();
  const blocked =
    !workspace ||
    (workspace.mode === "fresh" &&
      !["ready", "saved"].includes(persistence?.status ?? ""));
  return (
    <ScopedTaskAction
      key={`${scopeVersion}:${workspace?.mode ?? "unavailable"}:${props.topicId}`}
      {...props}
      blocked={blocked}
      mode={workspace?.mode ?? "demo"}
    />
  );
}

function ScopedTaskAction({
  defaults,
  blocked,
  mode,
}: {
  defaults: Pick<TaskInput, "title" | "category" | "url">;
  blocked: boolean;
  mode: WorkspaceMode;
}) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  function close() {
    setOpen(false);
    requestAnimationFrame(() => opener.current?.focus());
  }
  return (
    <div className="roadmap-task-action">
      <button
        ref={opener}
        className="roadmap-task-button"
        type="button"
        disabled={blocked}
        aria-describedby="roadmap-workspace-state"
        onClick={() => {
          setSaved(false);
          setOpen(true);
        }}
      >
        Add study task
      </button>
      {saved && (
        <p role="status">
          {mode === "demo"
            ? "Study task added to this browser’s Demo workspace."
            : "Study task saved to your account."}{" "}
          <Link className="roadmap-text-action" href="/dashboard#focus">
            View task
          </Link>
        </p>
      )}
      {open && (
        <TaskDialog
          task={null}
          creationDefaults={defaults}
          onClose={close}
          onSaved={() => setSaved(true)}
        />
      )}
    </div>
  );
}
