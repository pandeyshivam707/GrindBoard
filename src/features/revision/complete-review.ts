import { getProblem } from "@/features/problems/catalog";
import { workspaceStore } from "@/features/workspace/store";
import { localDateKey } from "@/lib/calculations/dates";
import { reviewIsDue } from "@/lib/calculations/revision";
import type { WorkspaceMode } from "@/types/workspace";

export interface ReviewBoundary {
  scope: number;
  mode: WorkspaceMode;
  date: string;
}
export type ReviewOutcome =
  | { kind: "saved"; nextReviewOn: string }
  | { kind: "stale" | "failed"; message: string };

/** Only the existing controller can commit a review. No optimistic success or retry. */
export async function completeConfirmedReview(
  problemId: string,
  boundary: ReviewBoundary,
  controller = workspaceStore,
  clock = localDateKey,
): Promise<ReviewOutcome> {
  const sameScope = () =>
    controller.getScopeVersion() === boundary.scope &&
    controller.getSnapshot()?.data.activeWorkspace === boundary.mode;
  if (!sameScope())
    return {
      kind: "stale",
      message: "The account or workspace changed. Start a new session.",
    };
  if (clock() !== boundary.date)
    return {
      kind: "stale",
      message:
        "The calendar day changed. Close this session and start today's queue.",
    };
  const data = controller.getSnapshot()!.data;
  const workspace = data.workspaces[boundary.mode];
  const record = workspace.revisions.find(
    (item) => item.problemId === problemId,
  );
  if (
    !record ||
    !getProblem(workspace, problemId) ||
    !reviewIsDue(record, workspace.events, boundary.date)
  )
    return {
      kind: "stale",
      message:
        "This problem is no longer eligible. Refresh to review the current queue.",
    };
  const accepted = await controller.dispatch(
    { type: "complete-review", problemId, date: boundary.date },
    boundary.scope,
    controller.getPersistence().version,
    boundary.mode,
  );
  if (!sameScope())
    return {
      kind: "stale",
      message: "The account or workspace changed. Start a new session.",
    };
  const warning = controller.getSaveWarning();
  if (!accepted || warning)
    return {
      kind: "failed",
      message:
        warning ?? "The review was not confirmed. Refresh before trying again.",
    };
  const confirmed = controller.getSnapshot()?.data.workspaces[boundary.mode];
  const next = confirmed?.revisions.find(
    (item) => item.problemId === problemId,
  );
  if (
    !next ||
    next.lastReviewedOn !== boundary.date ||
    !confirmed?.events.some(
      (event) => event.id === `revision:${problemId}:${boundary.date}`,
    )
  )
    return {
      kind: "failed",
      message:
        "The result could not be confirmed. Refresh before trying again.",
    };
  return { kind: "saved", nextReviewOn: next.nextReviewOn };
}
