import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { createCloudRepository } from "@/lib/cloud/repository";
import type { Database } from "@/types/database.generated";
import { localStatus, localSql } from "../support/local-database.mjs";

// Real GoTrue JWTs + PostgREST; no service-role API access. Helper refuses hosted URLs.
const clients: SupabaseClient<Database>[] = [];
const owners: string[] = [];
const create = () =>
  createClient<Database>(localStatus.API_URL, localStatus.PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
const id = "core:os:process-thread",
  dbms = "core:dbms:index-selection";
beforeAll(async () => {
  for (let n = 0; n < 2; n++) {
    const c = create();
    const result = await c.auth.signUp({
      email: `core-${randomUUID()}@example.test`,
      password: randomUUID() + "-Tests!",
    });
    expect(result.error).toBeNull();
    if (!result.data.user || !result.data.session)
      throw new Error("Actual local authenticated session required");
    owners.push(result.data.user.id);
    clients.push(c);
    expect(
      (await c.rpc("workspace_initialize", { p_display_name: "" })).error,
    ).toBeNull();
  }
});
afterAll(() => {
  owners.forEach((owner) => {
    if (!/^[a-f0-9-]{36}$/.test(owner)) throw new Error("Unsafe fixture ID");
    localSql(`delete from auth.users where id='${owner}';`);
  });
});
const repo = (n = 0) =>
  createCloudRepository(owners[n], async () => clients[n]);

describe("Core flags on actual isolated Auth/PostgREST", () => {
  it("persists independent flags across repositories without altering DSA state and isolates users/API roles", async () => {
    const r = repo();
    const before = (await r.load()).workspace;
    const saved = await r.mutate(
      {
        type: "core-item-preference",
        itemId: id,
        field: "bookmarked",
        value: true,
      },
      before,
    );
    const both = await r.mutate(
      {
        type: "core-item-preference",
        itemId: id,
        field: "needsPractice",
        value: true,
      },
      saved.workspace,
    );
    expect(both.workspace.coreItemPreferences[id]).toEqual({
      bookmarked: true,
      needsPractice: true,
    });
    for (const field of [
      "events",
      "revisions",
      "tasks",
      "problemPreferences",
      "customProblems",
    ] as const)
      expect(both.workspace[field]).toEqual(before[field]);
    expect((await repo().load()).workspace).toEqual(both.workspace);
    expect((await repo(1).load()).workspace.coreItemPreferences).toEqual({});
    const [a, b] = clients;
    expect(
      (
        await b
          .from("core_item_preferences")
          .select("*")
          .eq("user_id", owners[0])
      ).data,
    ).toEqual([]);
    expect(
      (
        await b
          .from("core_item_preferences")
          .update({ bookmarked: false })
          .eq("user_id", owners[0])
          .select()
      ).data,
    ).toEqual([]);
    expect(
      (
        await b
          .from("core_item_preferences")
          .delete()
          .eq("user_id", owners[0])
          .select()
      ).data,
    ).toEqual([]);
    expect(
      (
        await b
          .from("core_item_preferences")
          .insert({ user_id: owners[0], core_item_id: dbms, bookmarked: true })
      ).error?.code,
    ).toBe("42501");
    expect(
      (
        await a
          .from("core_item_preferences")
          .update({ user_id: owners[1] })
          .eq("core_item_id", id)
      ).error?.code,
    ).toBe("42501");
    expect(
      (await create().from("core_item_preferences").select("*")).error?.code,
    ).toBe("42501");
    expect(
      (await a.from("core_study_item_ids").insert({ id: "core:os:forged" }))
        .error?.code,
    ).toBe("42501");
    expect(
      (await a.from("core_study_item_ids").delete().eq("id", id)).error?.code,
    ).toBe("42501");
    expect(
      (
        await a
          .from("core_study_item_ids")
          .update({ id: "core:os:forged" })
          .eq("id", id)
      ).error?.code,
    ).toBe("42501");
    expect((await repo().load()).workspace.coreItemPreferences[id]).toEqual({
      bookmarked: true,
      needsPractice: true,
    });
  });
  it("rejects simultaneous stale writers; direct permitted writes invalidate coherent snapshots", async () => {
    const r1 = repo(),
      r2 = repo();
    const w1 = (await r1.load()).workspace,
      w2 = (await r2.load()).workspace;
    const results = await Promise.allSettled([
      r1.mutate(
        {
          type: "core-item-preference",
          itemId: dbms,
          field: "bookmarked",
          value: true,
        },
        w1,
      ),
      r2.mutate(
        {
          type: "core-item-preference",
          itemId: "core:cn:https-request",
          field: "needsPractice",
          value: true,
        },
        w2,
      ),
    ]);
    expect(results.filter((v) => v.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((v) => v.status === "rejected")).toHaveLength(1);
    const stale = repo();
    const snapshot = await stale.load();
    expect(
      (
        await clients[0]
          .from("core_item_preferences")
          .update({ needs_practice: false })
          .eq("core_item_id", id)
      ).error,
    ).toBeNull();
    expect(await stale.hasChanged?.()).toBe(true);
    await expect(
      stale.mutate(
        {
          type: "core-item-preference",
          itemId: id,
          field: "bookmarked",
          value: false,
        },
        snapshot.workspace,
      ),
    ).rejects.toMatchObject({ kind: "conflict" });
  });
  it("unknown registry references fail atomically and do not advance the watermark", async () => {
    const r = repo();
    await r.load();
    const before = r.getVersion();
    const failed = await clients[0].rpc("workspace_save_core_preference", {
      p_expected_version: before!,
      p_core_item_id: "core:os:unknown",
      p_bookmarked: true,
      p_needs_practice: false,
    });
    expect(failed.error?.code).toBe("23503");
    expect(await r.hasChanged?.()).toBe(false);
    expect(
      (
        await clients[0]
          .from("core_item_preferences")
          .select("*")
          .eq("core_item_id", "core:os:unknown")
      ).data,
    ).toEqual([]);
  });
  it("an actually committed write with a lost receipt remains unconfirmed until explicit reload", async () => {
    const session = (await clients[0].auth.getSession()).data.session;
    if (!session) throw new Error("Missing test account JWT");
    let calls = 0;
    const frozen = createClient<Database>(
      localStatus.API_URL,
      localStatus.PUBLISHABLE_KEY,
      {
        accessToken: async () => session.access_token,
        global: {
          fetch: async (input, init) => {
            const response = await fetch(input, init);
            if (
              String(input).includes("/rpc/workspace_save_core_preference") &&
              init?.method === "POST"
            ) {
              calls++;
              expect(response.ok).toBe(true);
              await response.arrayBuffer();
              throw new TypeError("Test drops a real committed receipt");
            }
            return response;
          },
        },
      },
    );
    const r = createCloudRepository(owners[0], async () => frozen);
    const { workspace, version } = await r.load();
    await expect(
      r.mutate(
        {
          type: "core-item-preference",
          itemId: "core:sql:left-join-counts",
          field: "bookmarked",
          value: true,
        },
        workspace,
      ),
    ).rejects.toMatchObject({ kind: "uncertain" });
    expect(calls).toBe(1);
    expect(
      workspace.coreItemPreferences["core:sql:left-join-counts"],
    ).toBeUndefined();
    expect(r.getVersion()).toBe(version);
    expect(
      (await r.load()).workspace.coreItemPreferences[
        "core:sql:left-join-counts"
      ].bookmarked,
    ).toBe(true);
  });
});
