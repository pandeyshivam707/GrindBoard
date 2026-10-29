import { describe, expect, it } from "vitest";
import { createAppData } from "@/data/workspaces";
import { createWorkspaceStore } from "@/features/workspace/store";
import { parseStoredData } from "./schema";
import { createLocalRepository, RECOVERY_KEY, STORAGE_KEY } from "./repository";

const today = "2026-10-29";
function memoryStorage() {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

describe("versioned persistence", () => {
  it("round trips the entire typed workspace dataset", () => {
    const data = createAppData(today);
    expect(parseStoredData(JSON.stringify(data))).toEqual(data);
  });
  it.each(["not json", "null", "{}", '{"version":99}', "[]"])(
    "safely rejects malformed or unsupported storage: %s",
    (raw) => {
      expect(parseStoredData(raw)).toBeNull();
    },
  );
  it("rejects duplicate event IDs, impossible dates, unknown problems, and invalid settings", () => {
    const data = createAppData(today);
    const invalid = structuredClone(data);
    invalid.workspaces.demo.events.push(invalid.workspaces.demo.events[0]);
    expect(parseStoredData(JSON.stringify(invalid))).toBeNull();
    invalid.workspaces.demo.events = [
      { ...data.workspaces.demo.events[0], date: "2026-02-30" },
    ];
    expect(parseStoredData(JSON.stringify(invalid))).toBeNull();
    const unknown = structuredClone(data);
    unknown.workspaces.demo.tasks[0].problemId = "unknown";
    expect(parseStoredData(JSON.stringify(unknown))).toBeNull();
    const wrongGoal = structuredClone(data);
    wrongGoal.workspaces.fresh.weeklyGoal = -1;
    expect(parseStoredData(JSON.stringify(wrongGoal))).toBeNull();
  });
  it("persists initial demo dates so an untouched workspace does not regenerate on reload", () => {
    const storage = memoryStorage();
    const first = createLocalRepository(storage, today).load().data;
    const nextDay = createLocalRepository(storage, "2026-10-30").load().data;
    expect(first).toEqual(nextDay);
  });
  it("preserves an invalid original in a recovery key", () => {
    const storage = memoryStorage();
    storage.setItem(STORAGE_KEY, "original broken data");
    const repo = createLocalRepository(storage, today);
    const result = repo.load();
    expect(result.warning).toContain("recovery copy");
    expect(storage.getItem(RECOVERY_KEY)).toBe("original broken data");
    expect(repo.save(result.data)).toBeNull();
    expect(parseStoredData(storage.getItem(STORAGE_KEY)!)).not.toBeNull();
  });
  it("never overwrites a prior recovery copy or unreadable data if recovery cannot be saved", () => {
    const storage = memoryStorage();
    storage.setItem(STORAGE_KEY, "broken");
    storage.setItem(RECOVERY_KEY, "older copy");
    const repo = createLocalRepository(storage, today);
    const result = repo.load();
    expect(repo.save(result.data)).toContain("cannot be saved");
    expect(storage.getItem(RECOVERY_KEY)).toBe("older copy");
    expect(storage.getItem(STORAGE_KEY)).toBe("broken");
  });
  it("continues in memory when browser storage is disabled or full", () => {
    const repo = createLocalRepository(
      {
        getItem() {
          throw new Error("disabled");
        },
        setItem() {
          throw new Error("full");
        },
      },
      today,
    );
    const result = repo.load();
    expect(result.warning).toContain("session only");
    expect(repo.save(result.data)).toContain("memory only");
  });
  it("shares one state across subscribers and restores saved actions", () => {
    const storage = memoryStorage();
    const store = createWorkspaceStore(createLocalRepository(storage, today));
    expect(store.getSnapshot()).toBeNull();
    let notifications = 0;
    const unsubscribe = store.subscribe(() => {
      notifications++;
    });
    store.dispatch({ type: "switch-workspace", mode: "fresh" });
    store.dispatch({ type: "settings", displayName: "Shivam", weeklyGoal: 25 });
    expect(notifications).toBe(3);
    expect(
      createLocalRepository(storage, today).load().data.workspaces.fresh
        .displayName,
    ).toBe("Shivam");
    unsubscribe();
  });
  it("reports each write result separately from the persistent shell warning", () => {
    const storage = memoryStorage();
    let blocked = false;
    const store = createWorkspaceStore(
      createLocalRepository(
        {
          getItem: storage.getItem,
          setItem(key, value) {
            if (blocked) throw new Error("full");
            storage.setItem(key, value);
          },
        },
        today,
      ),
    );
    const unsubscribe = store.subscribe(() => {});
    store.dispatch({ type: "switch-workspace", mode: "fresh" });
    blocked = true;
    expect(
      store.dispatch({
        type: "problem-note",
        problemId: "two-sum",
        notes: "Keep my draft",
      }),
    ).toBe(true);
    expect(store.getSaveWarning()).toContain("memory only");
    expect(
      store.getSnapshot()?.data.workspaces.fresh.problemPreferences["two-sum"]
        .notes,
    ).toBe("Keep my draft");
    blocked = false;
    expect(
      store.dispatch({
        type: "problem-note",
        problemId: "two-sum",
        notes: "Keep my draft",
      }),
    ).toBe(true);
    expect(store.getSaveWarning()).toBeNull();
    expect(store.getSnapshot()?.warning).toContain("memory only");
    expect(
      parseStoredData(storage.getItem(STORAGE_KEY)!)?.workspaces.fresh
        .problemPreferences["two-sum"].notes,
    ).toBe("Keep my draft");
    unsubscribe();
  });
});
