export type CloudFailure =
  | "conflict"
  | "session"
  | "offline"
  | "permission"
  | "uncertain"
  | "error";

export class CloudError extends Error {
  // Notes UI already recognizes safe, actionable NoteError messages.
  name = "NoteError";
  constructor(
    public readonly kind: CloudFailure,
    message: string,
  ) {
    super(message);
  }
}

export function cloudError(error: unknown): CloudError {
  if (error instanceof CloudError) return error;
  const code =
    error && typeof error === "object" && "code" in error
      ? String(error.code)
      : "";
  if (["over_request_rate_limit", "rate_limit_exceeded", "429"].includes(code))
    return new CloudError(
      "error",
      "Too many requests. Keep your draft and wait before refreshing or retrying.",
    );
  if (code === "PT409" || code === "23505")
    return new CloudError(
      "conflict",
      "This workspace changed elsewhere. Your draft is still here. Refresh the workspace, review the latest version, then retry; nothing was overwritten.",
    );
  if (code === "42501")
    return new CloudError(
      "permission",
      "Permission denied. This change was not confirmed. Refresh your workspace or sign in again; no automatic retry was made.",
    );
  if (["PT401", "PGRST301", "PGRST302", "PGRST303"].includes(code))
    return new CloudError(
      "session",
      "Your session or permissions could not be verified. Sign in again before saving. Keep any unsaved text.",
    );
  if (["PGRST202", "PGRST205", "42883", "42P01"].includes(code))
    return new CloudError(
      "error",
      "Cloud workspace setup is incomplete. The owner must apply the required workspace and Phase 05B Core CS migrations to the verified intended database before enabling this version. Refresh after setup; your browser-local data has not been changed.",
    );
  if (code === "23503" || code === "23514" || code === "22023")
    return new CloudError(
      "error",
      "The change could not be saved because a limit, question reference, or data rule was not satisfied. Keep your draft, check the fields, and refresh before retrying.",
    );
  if (typeof navigator !== "undefined" && navigator.onLine === false)
    return new CloudError(
      "offline",
      "You’re offline. Confirmed data is still readable, but cloud saving is unavailable. Keep your draft and reconnect before retrying.",
    );
  return new CloudError(
    "uncertain",
    "Cloud saving could not be confirmed. Keep your draft and refresh to check whether the change reached the server before retrying. No automatic retry was made.",
  );
}
