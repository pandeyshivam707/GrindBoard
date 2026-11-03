import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import type { PublicAuthConfig } from "@/features/auth/config";
import { workspaceReducer } from "@/features/workspace/reducer";
import { getProblem } from "@/features/problems/catalog";
import { noteSchema } from "@/features/notes/model";
import type { NotesRepository } from "@/lib/storage/notes-repository";
import type { Database, Json } from "@/types/database.generated";
import type { MarkdownNote } from "@/types/notes";
import type { Workspace, WorkspaceAction } from "@/types/workspace";
import { CloudError, cloudError } from "./errors";
import { isoTimestamp, mapWorkspace, mapNote, readAllPages } from "./mapping";

type Client = SupabaseClient<Database>;
type Functions = Database["public"]["Functions"];
const receiptSchema = z.object({
  version: z.string(),
  customUpdatedAt: z.string().nullable().optional(),
});
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
// Domain interfaces deliberately have no index signature. This is serialization,
// not a cast from unvalidated network data into a purported database/domain row.
function json(value: unknown): Json {
  return z.json().parse(value);
}

export interface CloudWorkspaceRepository {
  load(): Promise<{ workspace: Workspace; version: string }>;
  mutate(
    action: WorkspaceAction,
    before: Workspace,
    expectedVersion?: string,
  ): Promise<{ workspace: Workspace; version: string; changed: boolean }>;
  getVersion(): string | undefined;
  hasChanged?(): Promise<boolean>;
  dispose?(): void;
  notes: NotesRepository;
}

/** Freeze each operation's verified JWT. An SDK session switching to B between
 * awaits must never send A's pending draft using B's access token. */
export function browserCloudRepository(
  config: PublicAuthConfig,
  owner: string,
  signal: AbortSignal,
): CloudWorkspaceRepository {
  const browser = createBrowserSupabase(config);
  return createCloudRepository(
    owner,
    async () => {
      signal.throwIfAborted();
      const { data: session, error: sessionError } =
        await browser.auth.getSession();
      if (sessionError?.name === "AuthRetryableFetchError")
        throw cloudError(sessionError);
      if (sessionError || !session.session)
        throw new CloudError(
          "session",
          "Sign in again before opening your personal workspace.",
        );
      const token = session.session.access_token;
      const { data, error } = await browser.auth.getUser(token);
      signal.throwIfAborted();
      // A transport failure is not evidence of an expired or different account.
      // Keep the existing verified-user requirement, but report recovery honestly.
      if (error?.name === "AuthRetryableFetchError") throw cloudError(error);
      if (error || data.user?.id !== owner)
        throw new CloudError(
          "session",
          "The account changed. Reopen your workspace before saving.",
        );
      return createClient<Database>(config.url, config.publishableKey, {
        accessToken: async () => token,
        global: {
          fetch: (input, init) =>
            fetch(input, {
              ...init,
              cache: "no-store",
              signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
            }),
        },
      });
    },
    () => signal.throwIfAborted(),
  );
}

export function createCloudRepository(
  owner: string,
  clientForOperation: () => Promise<Client>,
  guard: () => void = () => {},
): CloudWorkspaceRepository {
  let version: string | undefined,
    workspace: Workspace | undefined,
    initialized = false;
  let queue: Promise<unknown> = Promise.resolve();
  let loading: Promise<{ workspace: Workspace; version: string }> | undefined;
  const serial = <T>(run: () => Promise<T>) => {
    const result = queue.then(async () => {
      guard();
      return run();
    });
    queue = result.catch(() => {});
    return result;
  };
  async function invoke<K extends keyof Functions>(
    client: Client,
    name: K,
    args: Functions[K]["Args"],
  ) {
    guard();
    const result = await client.rpc(name, args);
    guard();
    if (result.error) throw cloudError(result.error);
    return result.data;
  }
  async function readVersion(client: Client) {
    const result = await client
      .from("profiles")
      .select("id,updated_at")
      .eq("id", owner)
      .single();
    guard();
    if (result.error) throw result.error;
    if (result.data.id !== owner)
      throw new CloudError(
        "session",
        "Account verification failed. Sign in again.",
      );
    return isoTimestamp(result.data.updated_at);
  }
  const owned = <T extends { user_id: string }>(rows: T[]) => {
    guard();
    if (rows.some((r) => r.user_id !== owner))
      throw new CloudError(
        "session",
        "Account data verification failed. No records were displayed.",
      );
    return rows;
  };
  const allCustom = (c: Client) =>
    readAllPages(
      (a, b) =>
        c
          .from("custom_problems")
          .select("*", { count: "exact" })
          .eq("user_id", owner)
          .order("id")
          .range(a, b),
      (r) => r.id,
    ).then(owned);
  const allPreferences = (c: Client) =>
    readAllPages(
      (a, b) =>
        c
          .from("problem_preferences")
          .select("*", { count: "exact" })
          .eq("user_id", owner)
          .order("problem_id")
          .range(a, b),
      (r) => r.problem_id,
    ).then(owned);
  const allTasks = (c: Client) =>
    readAllPages(
      (a, b) =>
        c
          .from("study_tasks")
          .select("*", { count: "exact" })
          .eq("user_id", owner)
          .order("id")
          .range(a, b),
      (r) => r.id,
    ).then(owned);
  const allEvents = (c: Client) =>
    readAllPages(
      (a, b) =>
        c
          .from("study_events")
          .select("*", { count: "exact" })
          .eq("user_id", owner)
          .order("id")
          .range(a, b),
      (r) => r.id,
    ).then(owned);
  const allRevisions = (c: Client) =>
    readAllPages(
      (a, b) =>
        c
          .from("revision_records")
          .select("*", { count: "exact" })
          .eq("user_id", owner)
          .order("problem_id")
          .range(a, b),
      (r) => r.problem_id,
    ).then(owned);
  const allCorePreferences = (c: Client) =>
    readAllPages(
      (a, b) =>
        c.from("core_item_preferences").select("*", { count: "exact" })
          .eq("user_id", owner).order("core_item_id").range(a, b),
      (row) => row.core_item_id,
    ).then(owned);
  async function stableRead<T>(
    client: Client,
    read: () => Promise<T>,
  ): Promise<{ value: T; version: string }> {
    for (let attempt = 0; attempt < 3; attempt++) {
      const before = await readVersion(client);
      let value: T;
      try {
        value = await read();
      } catch (error) {
        if (error instanceof CloudError && error.kind === "conflict") continue;
        throw error;
      }
      const after = await readVersion(client);
      if (before === after) return { value, version: after };
    }
    throw new CloudError(
      "conflict",
      "Your workspace kept changing while loading. Retry to get a complete snapshot; partial totals were not used.",
    );
  }
  const recordReceipt = (result: unknown) => {
    const parsed = receiptSchema.safeParse(result);
    if (!parsed.success)
      throw new CloudError(
        "error",
        "The server response could not be confirmed. Refresh before retrying this change.",
      );
    version = isoTimestamp(parsed.data.version);
    return parsed.data;
  };
  const revisions = (before: Workspace, after: Workspace) => ({
    revisions: after.revisions.filter(
      (r) =>
        !same(
          r,
          before.revisions.find((x) => x.problemId === r.problemId),
        ),
    ),
    removedRevisions: before.revisions
      .filter((r) => !after.revisions.some((x) => x.problemId === r.problemId))
      .map((r) => r.problemId),
  });
  const repository: CloudWorkspaceRepository = {
    getVersion: () => version,
    dispose() {
      workspace = undefined;
      version = undefined;
      initialized = false;
    },
    hasChanged() {
      return serial(async () => {
        if (!version) return true;
        const c = await clientForOperation();
        return (await readVersion(c)) !== version;
      });
    },
    load() {
      if (loading) return loading;
      loading = serial(async () => {
        const c = await clientForOperation();
        if (!initialized) {
          // Display metadata is never an ownership source, and never overwrites
          // an existing profile. Keep first-login initialization neutral.
          await invoke(c, "workspace_initialize", { p_display_name: "" });
          initialized = true;
        }
        const snapshot = await stableRead(c, async () => {
          const settings = await c
            .from("user_settings")
            .select("*")
            .eq("user_id", owner)
            .single();
          if (settings.error) throw settings.error;
          if (settings.data.user_id !== owner)
            throw new CloudError("session", "Invalid account settings.");
          // Two requests at a time, not one request per problem or unbounded fanout.
          const [custom, preferences] = await Promise.all([
            allCustom(c),
            allPreferences(c),
          ]);
          const [tasks, events] = await Promise.all([
            allTasks(c),
            allEvents(c),
          ]);
          const [revisionRows, corePreferences] = await Promise.all([
            allRevisions(c),
            allCorePreferences(c),
          ]);
          return mapWorkspace({
            settings: settings.data,
            custom,
            preferences,
            tasks,
            events,
            revisions: revisionRows,
            corePreferences,
          });
        });
        guard();
        workspace = snapshot.value;
        version = snapshot.version;
        return { workspace, version };
      });
      void loading
        .finally(() => {
          loading = undefined;
        })
        .catch(() => {});
      return loading;
    },
    mutate(action, before, expectedVersion) {
      return serial(async () => {
        if (
          !version ||
          !workspace ||
          before !== workspace ||
          (expectedVersion !== undefined && expectedVersion !== version)
        )
          throw new CloudError(
            "conflict",
            "Your view changed. Keep your draft and review the refreshed workspace before saving.",
          );
        // Normalize a supplied destination, never generate a practice URL.
        if (action.type === "save-custom-problem")
          action = {
            ...action,
            problem: {
              ...action.problem,
              url: action.problem.url ? new URL(action.problem.url).href : "",
            },
          };
        if (action.type === "save-task")
          action = {
            ...action,
            task: {
              ...action.task,
              url: action.task.url ? new URL(action.task.url).href : "",
            },
          };
        let next = workspaceReducer(before, action);
        if (next === before)
          return { workspace: before, version, changed: false };
        // Retain the original application limits/ownership validation on writes.
        next = validateDomain(next);
        const c = await clientForOperation();
        const expected = version;
        let receipt: unknown;
        switch (action.type) {
          case "core-item-preference": {
            const preference = next.coreItemPreferences[action.itemId];
            receipt = await invoke(c, "workspace_save_core_preference", {
              p_expected_version: expected,
              p_core_item_id: action.itemId,
              p_bookmarked: preference.bookmarked,
              p_needs_practice: preference.needsPractice,
            });
            break;
          }
          case "settings":
            receipt = await invoke(c, "workspace_save_settings", {
              p_expected_version: expected,
              p_display_name: next.displayName,
              p_weekly_goal: next.weeklyGoal,
            });
            break;
          case "save-task":
          case "toggle-task":
          case "delete-task": {
            const taskId = action.id;
            const change: Record<string, unknown> = {};
            if (action.type !== "delete-task") {
              change.task = next.tasks.find((t) => t.id === taskId);
              const oldEvent = before.events.find(
                (e) => e.id === `task:${taskId}`,
              );
              const event = next.events.find((e) => e.id === `task:${taskId}`);
              if (event && !same(event, oldEvent)) change.event = event;
              if (oldEvent && !event) change.removeEvent = true;
              Object.assign(change, revisions(before, next));
            }
            receipt = await invoke(c, "workspace_save_task", {
              p_expected_version: expected,
              p_task_id: action.id,
              p_operation:
                action.type === "save-task"
                  ? "save"
                  : action.type === "toggle-task"
                    ? "toggle"
                    : "delete",
              p_change: json(change),
            });
            break;
          }
          case "complete-review": {
            const problemId = action.problemId,
              date = action.date;
            receipt = await invoke(c, "workspace_complete_review", {
              p_expected_version: expected,
              p_problem_id: action.problemId,
              p_event: json(
                next.events.find(
                  (e) => e.id === `revision:${problemId}:${date}`,
                ),
              ),
              p_revision: json(
                next.revisions.find((r) => r.problemId === problemId),
              ),
            });
            break;
          }
          default: {
            const id =
              action.type === "save-custom-problem"
                ? action.problem.id
                : action.problemId;
            const old = before.customProblems.find((p) => p.id === id);
            const custom = next.customProblems.find((p) => p.id === id);
            const change: Record<string, unknown> = {};
            if (custom && !same(old, custom))
              change.custom = {
                title: custom.title,
                topic: custom.topic,
                difficulty: custom.difficulty,
                description: custom.description,
                url: custom.url,
                archived: custom.archived,
                createdAt: custom.createdAt,
              };
            if (
              !same(before.problemPreferences[id], next.problemPreferences[id])
            )
              change.preference = next.problemPreferences[id];
            if (
              action.type === "problem-status" ||
              action.type === "save-custom-problem"
            ) {
              Object.assign(change, revisions(before, next));
              const added = next.events.find(
                (e) =>
                  e.id === `problem:${id}` &&
                  !before.events.some((old) => old.id === e.id),
              );
              if (added) change.event = added;
              if (
                before.events.some(
                  (e) =>
                    e.kind === "solve" &&
                    e.problemId === id &&
                    !next.events.some((n) => n.id === e.id),
                )
              )
                change.retractSolves = true;
              change.clearTaskIds = next.tasks
                .filter(
                  (t) =>
                    !t.completedOn &&
                    before.tasks.some((o) => o.id === t.id && o.completedOn),
                )
                .map((t) => t.id);
            }
            receipt = await invoke(c, "workspace_save_problem", {
              p_expected_version: expected,
              p_problem_id: id,
              p_expected_custom_at: old?.updatedAt,
              p_operation:
                action.type === "problem-status"
                  ? "status"
                  : action.type === "problem-note"
                    ? "note"
                    : action.type === "problem-bookmark"
                      ? "bookmark"
                      : action.type === "archive-custom-problem"
                        ? "archive"
                        : "custom",
              p_change: json(change),
            });
          }
        }
        const result = recordReceipt(receipt);
        if (result.customUpdatedAt)
          next = {
            ...next,
            customProblems: next.customProblems.map((p) =>
              p.id ===
              (action.type === "save-custom-problem"
                ? action.problem.id
                : "problemId" in action
                  ? action.problemId
                  : null)
                ? { ...p, updatedAt: isoTimestamp(result.customUpdatedAt!) }
                : p,
            ),
          };
        guard();
        workspace = next;
        return { workspace, version: version!, changed: true };
      }).catch((error) => {
        throw cloudError(error);
      });
    },
    notes: {
      async list(mode) {
        if (mode !== "fresh")
          throw new CloudError("error", "Cloud notes are personal only.");
        if (!workspace) await repository.load();
        return serial(async () => {
          const c = await clientForOperation();
          const snapshot = await stableRead(c, async () => {
            const notes = owned(
              await readAllPages(
                (a, b) =>
                  c
                    .from("markdown_notes")
                    .select("*", { count: "exact" })
                    .eq("user_id", owner)
                    .order("id")
                    .range(a, b),
                (r) => r.id,
              ),
            );
            const links = owned(
              await readAllPages(
                (a, b) =>
                  c
                    .from("note_problem_links")
                    .select("*", { count: "exact" })
                    .eq("user_id", owner)
                    .order("note_id")
                    .order("problem_id")
                    .range(a, b),
                (r) => `${r.note_id}/${r.problem_id}`,
              ),
            );
            const index = new Map<string, string[]>();
            for (const link of links)
              index.set(link.note_id, [
                ...(index.get(link.note_id) ?? []),
                link.problem_id,
              ]);
            return notes.map((n) => mapNote(n, index.get(n.id) ?? []));
          });
          return { notes: snapshot.value, warning: null };
        }).catch((error) => {
          throw cloudError(error);
        });
      },
      async save(input, expectedUpdatedAt) {
        if (!workspace) await repository.load();
        return serial(async () => {
          const note = noteSchema.parse(input);
          if (
            note.workspace !== "fresh" ||
            note.linkedProblemIds.some((id) => !getProblem(workspace, id))
          )
            throw new CloudError(
              "error",
              "A linked question is unavailable. Refresh or unlink it before saving; your draft is preserved.",
            );
          const c = await clientForOperation();
          const result = await invoke(c, "workspace_save_note", {
            p_expected_version: version!,
            p_note_id: note.id,
            p_expected_updated_at: expectedUpdatedAt,
            p_note: {
              title: note.title,
              markdown: note.markdown,
              originalFilename: note.originalFilename,
              createdAt: note.createdAt,
            },
            p_links: note.linkedProblemIds,
          });
          // Validate the returned row, rather than publishing client timestamps.
          const row = z
            .object({
              user_id: z.literal(owner),
              id: z.string(),
              title: z.string(),
              markdown: z.string(),
              original_filename: z.string().nullable(),
              created_at: z.string(),
              updated_at: z.string(),
            })
            .parse(z.object({ note: z.unknown() }).parse(result).note);
          const saved = mapNote(row, note.linkedProblemIds);
          recordReceipt(result);
          guard();
          return saved;
        }).catch((error) => {
          throw cloudError(error);
        });
      },
      async remove(note: MarkdownNote) {
        if (!workspace) await repository.load();
        return serial(async () => {
          if (note.workspace !== "fresh")
            throw new CloudError("error", "Invalid workspace.");
          const c = await clientForOperation();
          recordReceipt(
            await invoke(c, "workspace_delete_note", {
              p_expected_version: version!,
              p_note_id: note.id,
              p_expected_updated_at: note.updatedAt,
            }),
          );
        }).catch((error) => {
          throw cloudError(error);
        });
      },
      async clear() {
        throw new CloudError(
          "error",
          "Personal cloud reset is unavailable until a dedicated safe account-data deletion workflow is implemented. Nothing was deleted.",
        );
      },
      async readCollection(mode) {
        return {
          version: 1,
          workspace: mode,
          documents: (await repository.notes.list(mode)).notes,
        };
      },
    },
  };
  return repository;
}

// Round-trip through the same validator without maintaining a second domain
// schema. Database mapping is not used here (these are already domain models).
import { workspaceSchema } from "@/lib/storage/schema";
function validateDomain(workspace: Workspace): Workspace {
  return workspaceSchema.parse(workspace);
}
