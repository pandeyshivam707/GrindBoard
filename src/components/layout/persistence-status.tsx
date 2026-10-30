"use client";
import { useWorkspace } from "@/hooks/use-workspace";

export function PersistenceStatus({ loading = false }: { loading?: boolean }) {
  const { persistence, refresh, dispatch } = useWorkspace();
  const failed =
    persistence &&
    [
      "error",
      "conflict",
      "offline",
      "session",
      "permission",
      "uncertain",
    ].includes(persistence.status);
  return (
    <div className="account-local-banner cloud-persistence-status">
      <span role={failed ? "alert" : undefined} aria-live="polite">
        {persistence?.message ??
          (loading
            ? "Loading personal workspace…"
            : "Personal workspace · Saved to your account. Refresh to retrieve changes from another device.")}
      </span>
      <button
        type="button"
        className="text-button"
        disabled={
          persistence?.status === "saving" || persistence?.status === "loading"
        }
        onClick={() => void refresh()}
      >
        {failed ? "Retry / refresh workspace" : "Refresh workspace"}
      </button>
      {loading && (
        <button
          type="button"
          className="text-button"
          onClick={() =>
            void dispatch({ type: "switch-workspace", mode: "demo" })
          }
        >
          Open local Demo
        </button>
      )}
    </div>
  );
}
