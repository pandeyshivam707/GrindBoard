"use client";

import { useState, type FormEvent } from "react";
import { Check, HardDrive, RotateCcw, Save } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { useWorkspace } from "@/hooks/use-workspace";
import { localDateKey } from "@/lib/calculations/dates";
import { useNotes } from "@/hooks/use-notes";
import { useAuth } from "@/components/auth/auth-provider";
import { AccountSection } from "@/components/auth/account-section";
import Link from "next/link";
import { noteStorageMessage } from "@/lib/storage/notes-repository";
import type { Workspace, WorkspaceMode } from "@/types/workspace";
import { workspaceStore } from "@/features/workspace/store";

function SettingsForm({ workspace }: { workspace: Workspace }) {
  const { dispatch, persistence } = useWorkspace();
  const [expectedVersion, setExpectedVersion] = useState(persistence?.version);
  const [saving, setSaving] = useState(false);
  const { user } = useAuth();
  const { store: documentStore } = useNotes(workspace.mode);
  const [name, setName] = useState(workspace.displayName);
  const [goal, setGoal] = useState(String(workspace.weeklyGoal));
  const [saved, setSaved] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState("");
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const weeklyGoal = Number(goal);
    if (!Number.isInteger(weeklyGoal) || weeklyGoal < 1 || weeklyGoal > 100) {
      setError("Choose a whole number from 1 to 100.");
      return;
    }
    setSaving(true);
    const accepted = await dispatch({ type: "settings", displayName: name, weeklyGoal }, expectedVersion);
    setSaving(false);
    if (!accepted || workspaceStore.getSaveWarning()) {
      setError(workspaceStore.getSaveWarning() ?? "Preferences could not be confirmed saved. Keep your changes and refresh before retrying.");
      return;
    }
    setExpectedVersion(workspaceStore.getPersistence().version);
    setSaved(true);
    setError("");
  };
  return (
    <div className="settings-grid">
      <section className="panel settings-panel">
        <div className="panel-head">
          <div>
            <h2>A workspace that feels like you</h2>
            <p>These settings apply only to your {workspace.mode} workspace.</p>
          </div>
        </div>
        <form
          className="form-stack settings-form"
          onSubmit={submit}
          onChange={() => setSaved(false)}
        >
          <label>
            Display name
            <input
              value={name}
              maxLength={40}
              onChange={(event) => setName(event.target.value)}
              placeholder="What should we call you?"
            />
            <small>
              Optional. Leave blank for a neutral greeting. This is not an
              account or profile.
            </small>
          </label>
          <label id="weekly-goal">
            Weekly problem goal
            <input
              type="number"
              required
              min={1}
              max={100}
              step={1}
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
            />
            <small>
              Unique problems first solved from Monday through Sunday. Choose a
              sustainable target.
            </small>
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="settings-save">
            <button className="button button-dark" type="submit" disabled={saving}>
              <Save size={16} />
              Save preferences
            </button>
            <span role="status">
              {saved && (
                <>
                  <Check size={15} /> Preferences applied
                </>
              )}
            </span>
          </div>
        </form>
      </section>
      <div className="settings-side">
        <section className="panel settings-panel">
          <div className="panel-head">
            <div>
              <h2>Choose your workspace</h2>
              <p>Separate data. A fresh start whenever you need.</p>
            </div>
          </div>
          <div className="workspace-options">
            {(["fresh", "demo"] as const).map((mode) => (
              <button
                key={mode}
                disabled={mode === "fresh" && !user}
                aria-pressed={workspace.mode === mode}
                className={`workspace-option ${workspace.mode === mode ? "active" : ""}`}
                onClick={() =>
                  dispatch({
                    type: "switch-workspace",
                    mode: mode as WorkspaceMode,
                  })
                }
              >
                <span>
                  <b>
                    {mode === "fresh" ? "Fresh workspace" : "Demo workspace"}
                  </b>
                  <small>
                    {mode === "fresh"
                      ? "Your real preparation. Starts at zero."
                      : "Explore with sample tasks and history."}
                  </small>
                </span>
                {workspace.mode === mode && <Check size={18} />}
              </button>
            ))}
            {!user && (
              <Link
                href="/login?next=/settings"
                className="account-settings-link"
              >
                Sign in for a separate personal workspace
              </Link>
            )}
          </div>
        </section>
        <div className="local-note">
          <HardDrive size={20} />
          <div>
            <b>{workspace.mode === "demo" ? "Demo stays on this device." : "Your personal cloud workspace."}</b>
            <p>
              {workspace.mode === "demo" ? "Sample progress stays in this browser. Clearing browser data removes it. Demo records never enter your account."
                : "Confirmed changes are saved to your account. Sign in on another device and refresh to retrieve them. Existing browser-local data is preserved, not automatically imported."}
            </p>
          </div>
        </div>
      </div>
      <section className="panel reset-panel">
        <div>
          <h2>Reset this workspace</h2>
          <p>
            {workspace.mode === "demo"
              ? "Restore sample tasks and regenerate demo dates relative to today."
              : "Personal cloud reset is unavailable until a dedicated safe account-data deletion workflow is implemented. No cloud or old browser-local records will be deleted."}{" "}
            {workspace.mode === "demo" && "Its personal questions, bookmarks, quick notes and Markdown documents will also be deleted. Your personal workspace stays intact."}
          </p>
        </div>
        <button
          className="button button-danger-outline"
          disabled={workspace.mode === "fresh"}
          onClick={() => {
            setResetError("");
            setResetOpen(true);
          }}
        >
          <RotateCcw size={15} />
          Reset {workspace.mode} workspace
        </button>
      </section>
      <Dialog
        open={resetOpen}
        onOpenChange={(open) => {
          if (!resetting) setResetOpen(open);
        }}
        title={`Reset ${workspace.mode} workspace?`}
        description={
          workspace.mode === "fresh"
            ? "This removes your personal tasks, progress, revision history, and settings from this browser. This cannot be undone."
            : "This replaces your demo data and preferences with the original sample workspace, using today’s local date."
        }
      >
        <p className="reset-description">
          Your {workspace.mode === "fresh" ? "demo" : "fresh"} workspace will
          not be affected. Personal questions, bookmarks, quick notes and
          Markdown documents in this workspace will be permanently deleted.
        </p>
        {resetError && (
          <p className="form-error" role="alert">
            {resetError}
          </p>
        )}
        <div className="dialog-actions">
          <button
            className="button button-outline"
            disabled={resetting}
            onClick={() => setResetOpen(false)}
          >
            Keep my workspace
          </button>
          <button
            className="button button-danger"
            disabled={resetting}
            onClick={async () => {
              setResetting(true);
              setResetError("");
              try {
                // Do not reset progress when the confirmed note deletion fails.
                await documentStore.clear();
              } catch (failure) {
                setResetError(
                  `Workspace was not reset. ${noteStorageMessage(failure)}`,
                );
                setResetting(false);
                return;
              }
              await dispatch({
                type: "reset-workspace",
                mode: workspace.mode,
                date: localDateKey(),
              });
              setName("");
              setGoal("15");
              setSaved(false);
              setResetOpen(false);
              setResetting(false);
            }}
          >
            {resetting
              ? "Resetting…"
              : `Yes, reset ${workspace.mode} workspace`}
          </button>
        </div>
      </Dialog>
    </div>
  );
}

export function SettingsPage() {
  const { workspace } = useWorkspace();
  if (!workspace) return null;
  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            Your space, your pace
          </div>
          <h1>
            Make it <em>your own.</em>
          </h1>
          <p>A few thoughtful preferences for your daily preparation.</p>
        </div>
        <span className="subtle-chip">
          {workspace.mode === "demo"
            ? "Demo workspace · sample data"
            : "Fresh workspace · personal data"}
        </span>
      </div>
      <AccountSection />
      <SettingsForm key={workspace.mode} workspace={workspace} />
    </>
  );
}
