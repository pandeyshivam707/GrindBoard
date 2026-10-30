"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocalClock } from "@/hooks/use-local-clock";
import { useWorkspace } from "@/hooks/use-workspace";
import { completeConfirmedReview } from "./complete-review";
import { revisionOverview } from "./selectors";
import {
  confirmReview,
  currentReview,
  revisitReview,
  skipReview,
  startReviewSession,
} from "./session";

/** UI state only. All durable writes remain in the existing workspace controller. */
export function useReviewSession(
  ids: readonly string[],
  onConfirmed?: (title: string) => void,
) {
  const { workspace, scopeVersion, persistence, refresh } = useWorkspace();
  const { today } = useLocalClock();
  const [boundary] = useState(() => ({
    scope: scopeVersion,
    mode: workspace?.mode ?? "demo",
    date: today,
  }));
  const [session, setSession] = useState(() => startReviewSession(ids));
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState(false);
  const [blockedEpoch, setBlockedEpoch] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const lock = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const overview = useMemo(
    () => (workspace && today ? revisionOverview(workspace, today) : null),
    [workspace, today],
  );
  const eligible = new Set(overview?.queue.map(({ problem }) => problem.id));
  const currentId = currentReview(session, eligible);
  const current = overview?.queue.find(
    ({ problem }) => problem.id === currentId,
  );
  const invalidScope =
    scopeVersion !== boundary.scope || workspace?.mode !== boundary.mode;
  const expired = today !== boundary.date;
  const personalBusy =
    workspace?.mode === "fresh" &&
    ["saving", "loading"].includes(persistence?.status ?? "");
  const needsRefresh =
    workspace?.mode === "fresh" &&
    persistence?.status !== "ready" &&
    persistence?.status !== "saved";
  const blocked =
    workspace?.mode === "fresh" &&
    blockedEpoch !== null &&
    (persistence?.refreshEpoch ?? 0) <= blockedEpoch;
  const unavailable = session.ids.filter(
    (id) => !eligible.has(id) && !session.completed.includes(id),
  );
  const disabled =
    saving ||
    personalBusy ||
    needsRefresh ||
    blocked ||
    expired ||
    invalidScope;

  async function complete() {
    if (!current || lock.current || disabled) return;
    lock.current = true;
    setSaving(true);
    setMessage("");
    try {
      const result = await completeConfirmedReview(
        current.problem.id,
        boundary,
      );
      if (!mounted.current) return;
      if (result.kind === "saved") {
        setSession((state) => confirmReview(state, current.problem.id));
        setFailure(false);
        setMessage(
          `${current.problem.title}: review recorded. Next review: ${result.nextReviewOn}.`,
        );
        onConfirmed?.(current.problem.title);
      } else {
        setFailure(true);
        setMessage(result.message);
        setBlockedEpoch(persistence?.refreshEpoch ?? 0);
      }
    } catch {
      if (mounted.current) {
        setFailure(true);
        setMessage(
          "The review result is uncertain. Refresh to check the confirmed state before retrying. No automatic retry was made.",
        );
        setBlockedEpoch(persistence?.refreshEpoch ?? 0);
      }
    } finally {
      lock.current = false;
      if (mounted.current) setSaving(false);
    }
  }
  const skip = () => {
    if (!current || lock.current) return;
    setSession((state) => skipReview(state, current.problem.id));
    setMessage("Skipped for this session. Your schedule has not changed.");
    setFailure(false);
  };
  const back = () => {
    if (!lock.current) setSession(revisitReview);
  };
  return {
    workspace,
    persistence,
    refresh,
    session,
    message,
    failure,
    saving,
    current,
    invalidScope,
    expired,
    personalBusy,
    needsRefresh,
    blocked,
    unavailable,
    disabled,
    complete,
    skip,
    back,
  };
}
