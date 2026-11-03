import { createAccountRepository } from "@/lib/storage/account-repository";
import type { StorageLike } from "@/lib/storage/repository";
import type { CloudWorkspaceRepository } from "@/lib/cloud/repository";
import { cloudError, CloudError } from "@/lib/cloud/errors";
import type { PublicAuthConfig } from "@/features/auth/config";
import { browserCloudRepository } from "@/lib/cloud/repository";
import { appReducer } from "./reducer";
import type { AppAction, AppData } from "@/types/workspace";
import type { WorkspaceSnapshot } from "./store";

export interface PersistenceSnapshot {
  status:
    | "local"
    | "loading"
    | "ready"
    | "saving"
    | "saved"
    | "error"
    | "conflict"
    | "offline"
    | "permission"
    | "uncertain"
    | "session";
  message: string | null;
  version?: string;
  refreshEpoch?: number;
}

export function createCloudWorkspaceController(
  storage: StorageLike,
  factory: (
    owner: string,
    signal: AbortSignal,
    config: PublicAuthConfig | null,
  ) => CloudWorkspaceRepository = (owner, signal, config) => {
    if (!config)
      throw new CloudError(
        "error",
        "Configure Supabase before opening the personal workspace.",
      );
    return browserCloudRepository(config, owner, signal);
  },
) {
  let owner: string | null = null,
    scope = 0;
  let config: PublicAuthConfig | null = null;
  let snapshot: WorkspaceSnapshot | null = null;
  let persistence: PersistenceSnapshot = { status: "local", message: null };
  let localSaveWarning: string | null = null;
  let demo: ReturnType<typeof createAccountRepository> | undefined;
  let cloud: CloudWorkspaceRepository | undefined;
  let abort = new AbortController();
  let desiredMode: "demo" | "fresh" = "demo";
  let base: AppData | undefined;
  let busy = false,
    refreshing: Promise<void> | undefined;
  let refreshEpoch = 0;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());
  const viewKey = () => `grindboard:cloud:${owner}:view:v1`;
  function saveView() {
    try {
      storage.setItem(
        viewKey(),
        JSON.stringify({
          mode: desiredMode,
          collapsed: snapshot?.data.sidebarCollapsed ?? false,
        }),
      );
    } catch {
      /* Presentation preferences may remain in memory; cloud writes don't depend on them. */
    }
  }
  const publishCloud = () => {
    if (desiredMode === "fresh" && base)
      snapshot = { data: { ...base, activeWorkspace: "fresh" }, warning: null };
  };
  const controller = {
    configure(next: PublicAuthConfig | null) {
      config = next;
    },
    getOwner: () => owner,
    getScopeVersion: () => scope,
    getSnapshot: () => snapshot,
    getPersistence: () => persistence,
    getSaveWarning: () =>
      desiredMode === "demo"
        ? localSaveWarning
        : persistence.status === "saved" || persistence.status === "local"
          ? null
          : persistence.message,
    getCloudRepository: () => cloud,
    async revalidate() {
      if (!cloud || busy || refreshing) return;
      const generation = scope;
      try {
        if (!cloud.hasChanged || (await cloud.hasChanged())) {
          if (generation === scope) await controller.refresh();
        }
      } catch (error) {
        if (generation !== scope) return;
        const failure = cloudError(error);
        persistence = {
          ...persistence,
          status: failure.kind,
          message: failure.message,
        };
        notify();
      }
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setOwner(next: string | null) {
      if (owner === next && (base || cloud || !next)) return;
      cloud?.dispose?.();
      abort.abort();
      abort = new AbortController();
      scope++;
      owner = next;
      cloud = undefined;
      snapshot = null;
      base = undefined;
      busy = false;
      refreshing = undefined;
      persistence = { status: "local", message: null };
      localSaveWarning = null;
      if (!owner) {
        notify();
        return;
      }
      // Personal data in old account keys/IndexedDB is deliberately never read,
      // adopted, overwritten or cleared. Demo is the one shared public local scope.
      demo = createAccountRepository(storage, "guest");
      const local = demo.load();
      base = local.data;
      desiredMode = owner === "guest" ? "demo" : "fresh";
      if (owner !== "guest") {
        try {
          const view: unknown = JSON.parse(
            storage.getItem(viewKey()) ?? "null",
          );
          if (view && typeof view === "object") {
            if ("mode" in view && view.mode === "demo") desiredMode = "demo";
            if ("collapsed" in view && typeof view.collapsed === "boolean")
              base = { ...base, sidebarCollapsed: view.collapsed };
          }
        } catch {
          /* Ignore malformed presentation-only preferences. */
        }
      }
      if (desiredMode === "demo")
        snapshot = { ...local, data: { ...base, activeWorkspace: "demo" } };
      if (owner !== "guest") {
        try {
          cloud = factory(owner, abort.signal, config);
        } catch (error) {
          const failure = cloudError(error);
          persistence = { status: failure.kind, message: failure.message };
        }
        if (cloud) void controller.refresh();
      }
      notify();
    },
    refresh(): Promise<void> {
      if (refreshing) return refreshing;
      if (!cloud || busy) return Promise.resolve();
      const activeCloud = cloud,
        generation = scope;
      persistence = {
        ...persistence,
        status: "loading",
        message: "Loading personal workspace…",
      };
      notify();
      refreshing = (async () => {
        try {
          const result = await activeCloud.load();
          if (generation !== scope || !base) return;
          base = {
            ...base,
            workspaces: { ...base.workspaces, fresh: result.workspace },
          };
          persistence = {
            status: "ready",
            message: null,
            version: result.version,
            refreshEpoch: ++refreshEpoch,
          };
          publishCloud();
          notify();
        } catch (error) {
          if (generation !== scope) return;
          const failure = cloudError(error);
          persistence = {
            ...persistence,
            status: failure.kind,
            message: failure.message,
          };
          notify();
        } finally {
          if (generation === scope) refreshing = undefined;
        }
      })();
      return refreshing;
    },
    async dispatch(
      action: AppAction,
      expectedScope = scope,
      expectedVersion?: string,
      expectedMode?: "fresh" | "demo",
    ): Promise<boolean> {
      if (expectedScope !== scope || !base || !owner) return false;
      if (expectedMode !== undefined && expectedMode !== desiredMode)
        return false;
      if (action.type === "switch-workspace") {
        if (owner === "guest" && action.mode === "fresh") return false;
        desiredMode = action.mode;
        if (desiredMode === "demo")
          snapshot = {
            data: { ...base, activeWorkspace: "demo" },
            warning: null,
          };
        else if (persistence.version) publishCloud();
        else snapshot = null;
        saveView();
        notify();
        if (desiredMode === "fresh") await controller.refresh();
        return true;
      }
      if (!snapshot) return false;
      if (action.type === "collapse-sidebar") {
        base = { ...base, sidebarCollapsed: action.collapsed };
        snapshot = {
          ...snapshot,
          data: { ...snapshot.data, sidebarCollapsed: action.collapsed },
        };
        saveView();
        if (owner === "guest") demo?.save(snapshot.data);
        notify();
        return true;
      }
      if (desiredMode === "demo") {
        if (action.type === "reset-workspace" && action.mode !== "demo")
          return false;
        const next = appReducer(snapshot.data, action);
        if (next === snapshot.data) return false;
        // Persist only public Demo data. Never serialize a loaded cloud snapshot.
        const publicData = demo!.load().data;
        const warning = demo!.save({
          ...publicData,
          sidebarCollapsed: next.sidebarCollapsed,
          workspaces: { ...publicData.workspaces, demo: next.workspaces.demo },
        });
        localSaveWarning = warning;
        // Reviews/Core flags are confirmed-only in Demo; other edit semantics stay unchanged.
        if (
          warning &&
          (action.type === "complete-review" || action.type === "core-item-preference")
        ) {
          snapshot = { ...snapshot, warning };
          notify();
          return false;
        }
        base = {
          ...base,
          workspaces: { ...base.workspaces, demo: next.workspaces.demo },
        };
        snapshot = { data: { ...base, activeWorkspace: "demo" }, warning };
        notify();
        return true;
      }
      const generation = scope;
      // An uncertain/conflicting write must be reconciled, never retried implicitly.
      if (
        action.type === "core-item-preference" &&
        !["ready", "saved"].includes(persistence.status)
      )
        return false;
      let started = false;
      try {
        if (action.type === "reset-workspace")
          throw new CloudError(
            "error",
            "Personal cloud reset is unavailable. No data was deleted.",
          );
        if (busy || refreshing)
          throw new CloudError(
            "error",
            "Wait for the current save or refresh to finish, then retry.",
          );
        if (!cloud || !persistence.version)
          throw new CloudError(
            "error",
            "Load your personal workspace before saving.",
          );
        busy = true;
        started = true;
        persistence = { ...persistence, status: "saving", message: "Saving…" };
        notify();
        const result = await cloud.mutate(
          action,
          base.workspaces.fresh,
          expectedVersion,
        );
        if (generation !== scope) return false;
        base = {
          ...base,
          workspaces: { ...base.workspaces, fresh: result.workspace },
        };
        persistence = {
          status: "saved",
          message: "Saved to your account",
          version: result.version,
          refreshEpoch: persistence.refreshEpoch,
        };
        publishCloud();
        notify();
        return result.changed;
      } catch (error) {
        if (generation !== scope) return false;
        const failure = cloudError(error);
        persistence = {
          ...persistence,
          status: failure.kind,
          message: failure.message,
        };
        notify();
        return false;
      } finally {
        if (generation === scope && started) busy = false;
      }
    },
  };
  return controller;
}
