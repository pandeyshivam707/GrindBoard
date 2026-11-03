"use client";

import { useEffect, useRef, useState } from "react";
import { Bookmark, Check, Flag } from "lucide-react";
import { useWorkspace } from "@/hooks/use-workspace";
import { corePreference } from "@/features/core-cs/preferences";
import type { CoreItemPreference } from "@/features/core-cs/model";

interface Props {
  itemId: string;
  title: string;
  unavailable?: boolean;
  onConfirmed?: () => void;
}
export function CorePreferenceControls(props: Props) {
  const state = useWorkspace();
  return (
    <ScopedControls
      key={`${state.scopeVersion}:${state.workspace?.mode ?? "loading"}:${props.itemId}`}
      {...props}
      state={state}
    />
  );
}
function ScopedControls({
  itemId,
  title,
  unavailable,
  onConfirmed,
  state,
}: Props & { state: ReturnType<typeof useWorkspace> }) {
  const { workspace, persistence, dispatch, refresh, warning } = state;
  const [outcome, setOutcome] = useState<
    "saving" | "failed" | "confirmed" | null
  >(null);
  const pending = useRef(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const flags = workspace
    ? corePreference(workspace, itemId)
    : { bookmarked: false, needsPractice: false };
  const ready =
    !!workspace &&
    (workspace.mode === "demo" ||
      ["ready", "saved"].includes(persistence?.status ?? ""));
  const busy = outcome === "saving" || persistence?.status === "saving";
  const recovery = !busy && (!ready || outcome === "failed");
  const failureMessage =
    persistence &&
    ["error", "conflict", "offline", "permission", "uncertain", "session"].includes(persistence.status)
      ? persistence.message
      : null;
  async function change(field: keyof CoreItemPreference) {
    if (!ready || pending.current || !workspace) return;
    pending.current = true;
    setOutcome("saving");
    const confirmed = await dispatch(
      { type: "core-item-preference", itemId, field, value: !flags[field] },
      persistence?.version,
    );
    if (!active.current) return;
    pending.current = false;
    setOutcome(confirmed ? "confirmed" : "failed");
    if (confirmed) onConfirmed?.();
  }
  return (
    <div
      className="core-preference-tools"
      role="group"
      aria-label={`Organize ${title}`}
      aria-busy={outcome === "saving"}
    >
      <div className="core-preference-actions">
        <button
          type="button"
          className="core-preference-button"
          aria-pressed={flags.bookmarked}
          aria-label={`${flags.bookmarked ? "Remove saved concept" : "Save concept"}: ${title}`}
          disabled={!ready || busy || (unavailable && !flags.bookmarked)}
          onClick={() => void change("bookmarked")}
        >
          {flags.bookmarked ? (
            <Check size={16} aria-hidden="true" />
          ) : (
            <Bookmark size={16} aria-hidden="true" />
          )}
          {flags.bookmarked ? "Saved" : "Save concept"}
        </button>
        <button
          type="button"
          className="core-preference-button"
          aria-pressed={flags.needsPractice}
          aria-label={`${flags.needsPractice ? "Remove Needs practice" : "Mark Needs practice"}: ${title}`}
          disabled={!ready || busy || (unavailable && !flags.needsPractice)}
          onClick={() => void change("needsPractice")}
        >
          <Flag size={16} aria-hidden="true" />
          Needs practice
        </button>
      </div>
      {outcome === "saving" && <p role="status">Saving preference…</p>}
      {outcome === "confirmed" && (
        <p className="sr-only" role="status">
          Preference saved
          {workspace?.mode === "demo"
            ? " in this browser’s Demo workspace"
            : " to your account"}
          .
        </p>
      )}
      {recovery && (
        <div className="core-preference-recovery" role="status">
          <p>
            {workspace?.mode === "demo" && outcome === "failed"
              ? `Preference not saved. Previous flags are unchanged. ${warning ?? "Check browser storage permissions or free space before retrying."}`
              : persistence?.status === "loading"
                ? "Loading your preferences…"
                : (failureMessage ??
                  "Preference not confirmed. Refresh your workspace before retrying.")}
          </p>
          {persistence?.status !== "loading" && workspace?.mode !== "demo" && (
            <button
              type="button"
              className="core-text-link"
              onClick={() => {
                setOutcome(null);
                void refresh();
              }}
            >
              Refresh preferences
            </button>
          )}
        </div>
      )}
    </div>
  );
}
