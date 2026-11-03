import { describe, it, expect, vi } from "vitest";
import { createCloudWorkspaceController } from "./cloud-store";
import { createWorkspace } from "@/data/workspaces";
import { workspaceReducer } from "./reducer";
import { CloudError } from "@/lib/cloud/errors";
import type { CloudWorkspaceRepository } from "@/lib/cloud/repository";
const a = "11111111-1111-4111-8111-111111111111",
  b = "22222222-2222-4222-8222-222222222222";
function memory() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
function fake(): CloudWorkspaceRepository {
  let workspace = createWorkspace("fresh", "2026-10-30");
  return {
    getVersion: () => "v1",
    load: async () => ({ workspace, version: "v1" }),
    mutate: async (action) => ({
      workspace: (workspace = workspaceReducer(workspace, action)),
      version: "v2",
      changed: true,
    }),
    notes: {
      list: async () => ({ notes: [], warning: null }),
      save: async () => {},
      remove: async () => {},
      clear: async () => {},
      readCollection: async (mode) => ({
        version: 1,
        workspace: mode,
        documents: [],
      }),
    },
  };
}
describe("cloud store confirmation and account isolation", () => {
  it("Core flags remain unconfirmed after uncertain writes and require refresh before another mutation", async () => {
    const r = fake();
    const mutate = vi.fn(r.mutate).mockRejectedValueOnce(new CloudError("uncertain", "Refresh before retrying"));
    r.mutate = mutate;
    const store = createCloudWorkspaceController(memory(), () => r);
    store.setOwner(a); await store.refresh();
    const action = { type: "core-item-preference", itemId: "core:os:process-thread", field: "bookmarked", value: true } as const;
    expect(await store.dispatch(action)).toBe(false);
    expect(store.getPersistence().status).toBe("uncertain");
    expect(store.getSnapshot()?.data.workspaces.fresh.coreItemPreferences).toEqual({});
    expect(await store.dispatch(action)).toBe(false);
    expect(mutate).toHaveBeenCalledTimes(1);
    expect(store.getPersistence().status).toBe("uncertain");
    await store.refresh();
    expect(await store.dispatch(action)).toBe(true);
    expect(store.getSnapshot()?.data.workspaces.fresh.coreItemPreferences[action.itemId].bookmarked).toBe(true);
  });
  it("a pending Core preference cannot publish into a different account or workspace", async () => {
    const first = fake(), second = fake();
    const pending = deferred<Awaited<ReturnType<typeof first.mutate>>>();
    first.mutate = () => pending.promise;
    let calls = 0;
    const store = createCloudWorkspaceController(memory(), () => ++calls === 1 ? first : second);
    store.setOwner(a); await store.refresh();
    const generation = store.getScopeVersion();
    const action = { type: "core-item-preference", itemId: "core:os:process-thread", field: "bookmarked", value: true } as const;
    const old = store.getSnapshot()!.data.workspaces.fresh;
    const write = store.dispatch(action, generation, undefined, "fresh");
    expect(store.getSnapshot()?.data.workspaces.fresh.coreItemPreferences).toEqual({});
    store.setOwner(b); await store.refresh();
    pending.resolve({ workspace: workspaceReducer(old, action), version: "v2", changed: true });
    expect(await write).toBe(false);
    expect(store.getSnapshot()?.data.workspaces.fresh.coreItemPreferences).toEqual({});
    expect(await store.dispatch(action, generation, undefined, "fresh")).toBe(false);
  });
  it("failed Demo Core preference writes keep the old flags, history and storage bytes", async () => {
    const storage = memory();
    const store = createCloudWorkspaceController(storage, () => { throw new Error("Demo must not contact cloud"); });
    store.setOwner("guest");
    const before = store.getSnapshot()!.data.workspaces.demo;
    const encoded = storage.getItem("grindboard:public-demo:v1");
    storage.setItem = () => { throw new Error("Quota exceeded"); };
    expect(await store.dispatch({ type: "core-item-preference", itemId: "core:os:process-thread", field: "bookmarked", value: true })).toBe(false);
    expect(store.getSnapshot()?.data.workspaces.demo).toBe(before);
    expect(store.getSaveWarning()).toBeTruthy();
    expect(storage.getItem("grindboard:public-demo:v1")).toBe(encoded);
  });
  it("never reads or overwrites old account data, and keeps zero progress hidden until loading completes", async () => {
    const storage = memory();
    const key = `grindboard:account:${a}:workspace:v1`;
    storage.setItem(key, "Original bytes");
    const r = fake();
    const pending = deferred<Awaited<ReturnType<typeof r.load>>>();
    r.load = () => pending.promise;
    const store = createCloudWorkspaceController(storage, () => r);
    store.setOwner(a);
    expect(store.getSnapshot()).toBeNull();
    expect(store.getPersistence().status).toBe("loading");
    pending.resolve({
      workspace: createWorkspace("fresh", "2026-10-30"),
      version: "v1",
    });
    await store.refresh();
    expect(store.getSnapshot()?.data.workspaces.fresh.events).toEqual([]);
    expect(storage.getItem(key)).toBe("Original bytes");
    await store.dispatch({ type: "problem-bookmark", problemId: "two-sum" });
    expect(storage.getItem(key)).toBe("Original bytes");
  });
  it("does not publish a pending save, ignores late A responses after A→B→A, and refuses old-scope actions", async () => {
    const first = fake(),
      second = fake();
    const pending = deferred<Awaited<ReturnType<typeof first.mutate>>>();
    first.mutate = () => pending.promise;
    let calls = 0;
    const store = createCloudWorkspaceController(memory(), () =>
      ++calls === 1 ? first : second,
    );
    store.setOwner(a);
    await store.refresh();
    const generation = store.getScopeVersion();
    const write = store.dispatch({
      type: "problem-note",
      problemId: "two-sum",
      notes: "Private A",
    });
    expect(
      store.getSnapshot()?.data.workspaces.fresh.problemPreferences,
    ).toEqual({});
    store.setOwner(b);
    await store.refresh();
    store.setOwner(a);
    await store.refresh();
    pending.resolve({
      workspace: {
        ...createWorkspace("fresh", "2026-10-30"),
        displayName: "Leaked A",
      },
      version: "v2",
      changed: true,
    });
    expect(await write).toBe(false);
    expect(store.getSnapshot()?.data.workspaces.fresh.displayName).toBe("");
    expect(
      await store.dispatch(
        { type: "problem-bookmark", problemId: "two-sum" },
        generation,
      ),
    ).toBe(false);
  });
  it("keeps confirmed data after failure, refuses reset, and does not reclassify failed writes as local saves", async () => {
    const repo = fake();
    repo.mutate = vi.fn(async () => {
      throw new CloudError("offline", "Offline; keep your draft.");
    });
    const store = createCloudWorkspaceController(memory(), () => repo);
    store.setOwner(a);
    await store.refresh();
    expect(
      await store.dispatch({
        type: "settings",
        displayName: "Unsaved",
        weeklyGoal: 30,
      }),
    ).toBe(false);
    expect(store.getPersistence().status).toBe("offline");
    expect(store.getSnapshot()?.data.workspaces.fresh.displayName).toBe("");
    expect(
      await store.dispatch({
        type: "reset-workspace",
        mode: "fresh",
        date: "2026-10-30",
      }),
    ).toBe(false);
  });
  it("keeps public Demo usable without cloud access and rejects delayed operations from another workspace", async () => {
    const store = createCloudWorkspaceController(memory(), () => {
      throw new Error("No network");
    });
    store.setOwner("guest");
    expect(store.getSnapshot()?.data.activeWorkspace).toBe("demo");
    expect(
      await store.dispatch({ type: "switch-workspace", mode: "fresh" }),
    ).toBe(false);
    expect(
      await store.dispatch(
        { type: "settings", displayName: "Demo", weeklyGoal: 20 },
        store.getScopeVersion(),
        undefined,
        "fresh",
      ),
    ).toBe(false);
    expect(
      await store.dispatch({
        type: "settings",
        displayName: "Demo",
        weeklyGoal: 20,
      }),
    ).toBe(true);
  });
  it("does not report a cloud setup failure as a failed local Demo save", async () => {
    const store = createCloudWorkspaceController(memory(), () => {
      throw new CloudError("error", "Cloud setup is incomplete");
    });
    store.setOwner(a);
    expect(store.getSnapshot()).toBeNull();
    await store.dispatch({ type: "switch-workspace", mode: "demo" });
    expect(
      await store.dispatch({
        type: "settings",
        displayName: "Available Demo",
        weeklyGoal: 20,
      }),
    ).toBe(true);
    expect(store.getSaveWarning()).toBeNull();
    expect(store.getSnapshot()?.data.workspaces.demo.displayName).toBe(
      "Available Demo",
    );
  });
});
