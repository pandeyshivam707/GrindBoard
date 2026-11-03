import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { createAppData, createWorkspace } from "@/data/workspaces";
import publishedIds from "@/data/core-cs/published-ids.json";
import { publishedItems, itemSummary } from "./catalog";
import { coreItemIdSchema } from "./model";
import { corePreference, corePreferenceReducer } from "./preferences";
import { parseSavedFilters, savedConcepts } from "./saved";
import { parseStoredData } from "@/lib/storage/schema";
import {
  createLocalRepository,
  RECOVERY_KEY,
  STORAGE_KEY,
} from "@/lib/storage/repository";
import { createWorkspaceStore } from "@/features/workspace/store";
import { workspaceReducer } from "@/features/workspace/reducer";

const id = "core:os:process-thread",
  other = "core:dbms:index-selection";
const today = "2026-11-03";
const all = publishedItems().map(itemSummary);
const filters = parseSavedFilters({});
describe("Core organization without progress side effects", () => {
  it("keeps the thin client manifest and registry seeds in parity with published content", () => {
    expect(publishedIds).toEqual(
      publishedItems()
        .map((item) => item.id)
        .sort(),
    );
    const sql = readdirSync("supabase/migrations")
      .filter((name) => /core_concept_preferences|core_study_item_ids/.test(name))
      .map((name) => readFileSync(`supabase/migrations/${name}`, "utf8"))
      .join("\n");
    const seeded = [...sql.matchAll(/\('(core:[a-z]+:[a-z0-9-]+)'\)/g)].map(
      (m) => m[1],
    );
    // Retired identities stay seeded even after leaving published navigation.
    for (const id of publishedIds) expect(seeded).toContain(id);
    expect(sql).toContain("on conflict (id) do nothing");
  });
  it.each([id, "core:sql:retired-example"])(
    "accepts stable Core syntax even when unavailable: %s",
    (value) => {
      expect(coreItemIdSchema.safeParse(value).success).toBe(true);
    },
  );
  it.each([
    "two-sum",
    "custom:123",
    "core:unknown:thing",
    "core:os:../x",
    "core:os:Title",
  ])("rejects invalid Core IDs: %s", (value) => {
    expect(coreItemIdSchema.safeParse(value).success).toBe(false);
  });
  it("defaults absent flags, keeps them independent and changes no history or DSA data", () => {
    const before = createWorkspace("demo", today);
    expect(corePreference(before, id)).toEqual({
      bookmarked: false,
      needsPractice: false,
    });
    let next = workspaceReducer(before, {
      type: "core-item-preference",
      itemId: id,
      field: "bookmarked",
      value: true,
    });
    next = workspaceReducer(next, {
      type: "core-item-preference",
      itemId: id,
      field: "needsPractice",
      value: true,
    });
    expect(corePreference(next, id)).toEqual({
      bookmarked: true,
      needsPractice: true,
    });
    for (const field of [
      "tasks",
      "events",
      "revisions",
      "problemPreferences",
      "customProblems",
    ] as const)
      expect(next[field]).toBe(before[field]);
    const same = workspaceReducer(next, {
      type: "core-item-preference",
      itemId: id,
      field: "needsPractice",
      value: true,
    });
    expect(same).toBe(next);
    next = workspaceReducer(next, {
      type: "core-item-preference",
      itemId: id,
      field: "bookmarked",
      value: false,
    });
    expect(corePreference(next, id)).toEqual({
      bookmarked: false,
      needsPractice: true,
    });
  });
  it("rejects new unknown IDs but retains and permits removal of unavailable preferences", () => {
    const before = createWorkspace("fresh", today);
    const retired = "core:os:retired-item";
    expect(
      corePreferenceReducer(before, {
        type: "core-item-preference",
        itemId: retired,
        field: "bookmarked",
        value: true,
      }),
    ).toBe(before);
    const retained = {
      ...before,
      coreItemPreferences: {
        [retired]: { bookmarked: true, needsPractice: true },
      },
    };
    const result = savedConcepts(retained.coreItemPreferences, all, filters);
    expect(result.entries[0].item).toBeUndefined();
    expect(result.counts.all).toBe(1);
    const next = corePreferenceReducer(retained, {
      type: "core-item-preference",
      itemId: retired,
      field: "bookmarked",
      value: false,
    });
    expect(next.coreItemPreferences[retired]).toEqual({
      bookmarked: false,
      needsPractice: true,
    });
  });
  it("filters title/topic/subject and independent flags with stable ordering and union counts", () => {
    const map = {
      [id]: { bookmarked: true, needsPractice: true },
      [other]: { bookmarked: false, needsPractice: true },
      "core:cn:https-request": { bookmarked: true, needsPractice: false },
      "core:os:virtual-memory": { bookmarked: false, needsPractice: false },
    };
    const result = savedConcepts(map, all, filters);
    expect(result.counts).toEqual({ all: 3, bookmarked: 2, practice: 2 });
    expect(result.entries.map((e) => e.id)).toEqual([
      id,
      "core:cn:https-request",
      other,
    ]);
    expect(savedConcepts(map, [...all].reverse(), filters)).toEqual(result);
    expect(
      savedConcepts(map, all, { ...filters, q: "PROCESS" }).entries.map(
        (e) => e.id,
      ),
    ).toEqual([id]);
    expect(
      savedConcepts(map, all, {
        ...filters,
        subject: "dbms",
        status: "practice",
      }).entries.map((e) => e.id),
    ).toEqual([other]);
    expect(
      savedConcepts(map, all, { ...filters, q: "no matches" }).entries,
    ).toEqual([]);
    expect(
      parseSavedFilters({ q: ["bad"], subject: "../bad", status: "bogus" }),
    ).toEqual(filters);
  });
});

describe("backward-compatible Demo schema v3", () => {
  it.each([1, 2])(
    "upgrades v%s without rewriting original bytes or unrelated collections",
    (version) => {
      const current = createAppData(today);
      const omit = (w: typeof current.workspaces.demo) => {
        const { coreItemPreferences, customProblems, ...old } = w;
        expect(coreItemPreferences).toEqual({});
        return version === 1 ? old : { ...old, customProblems };
      };
      const legacy = {
        ...current,
        version,
        workspaces: {
          fresh: omit(current.workspaces.fresh),
          demo: omit(current.workspaces.demo),
        },
      };
      const raw = JSON.stringify(legacy);
      const values = new Map([
        [STORAGE_KEY, raw],
        [RECOVERY_KEY, "Existing recovery bytes"],
        ["unrelated-note-key", "Original notes"],
      ]);
      const repo = createLocalRepository(
        {
          getItem: (k) => values.get(k) ?? null,
          setItem: (k, v) => {
            values.set(k, v);
          },
        },
        today,
      );
      const loaded = repo.load();
      expect(loaded.warning).toBeNull();
      expect(loaded.data).toEqual(current);
      expect(values.get(STORAGE_KEY)).toBe(raw);
      expect(repo.save(loaded.data)).toBeNull();
      expect(JSON.parse(values.get(STORAGE_KEY)!).version).toBe(3);
      expect(values.get(RECOVERY_KEY)).toBe("Existing recovery bytes");
      expect(values.get("unrelated-note-key")).toBe("Original notes");
    },
  );
  it("retains syntactically valid unavailable preferences but rejects malformed flags/IDs", () => {
    const data = createAppData(today);
    data.workspaces.demo.coreItemPreferences["core:os:retired"] = {
      bookmarked: true,
      needsPractice: false,
    };
    expect(parseStoredData(JSON.stringify(data))).toEqual(data);
    expect(
      parseStoredData(
        JSON.stringify({
          ...data,
          workspaces: {
            ...data.workspaces,
            demo: {
              ...data.workspaces.demo,
              coreItemPreferences: {
                "two-sum": { bookmarked: true, needsPractice: false },
              },
            },
          },
        }),
      ),
    ).toBeNull();
  });
  it("never publishes failed Demo flags as saved or overwrites existing bytes", () => {
    const data = createAppData(today);
    const store = createWorkspaceStore({
      load: () => ({ data, warning: null }),
      save: () => "Storage is full",
    });
    store.subscribe(() => {});
    expect(
      store.dispatch({
        type: "core-item-preference",
        itemId: id,
        field: "bookmarked",
        value: true,
      }),
    ).toBe(false);
    expect(store.getSnapshot()?.data).toBe(data);
    expect(store.getSaveWarning()).toBe("Storage is full");
  });
});
