import { afterEach, describe, expect, it, vi } from "vitest";
import { readAuthConfiguration } from "./config";
import {
  authInputSchema,
  safeDestination,
  authErrorMessage,
  accountUser,
} from "./model";
import {
  createAccountRepository,
  accountNotesDatabase,
  accountStorageKey,
} from "@/lib/storage/account-repository";
import { createAccountWorkspaceController } from "@/features/workspace/store";
import { workspaceStore } from "@/features/workspace/store";
import { getNotesStores } from "@/features/notes/store";
import { createAppData } from "@/data/workspaces";
import { STORAGE_KEY, RECOVERY_KEY } from "@/lib/storage/repository";
import { createNotesRepository } from "@/lib/storage/notes-repository";
import { IDBFactory } from "fake-indexeddb";
import type { MarkdownNote } from "@/types/notes";
import type { User } from "@supabase/supabase-js";

const a = "00000000-0000-4000-8000-000000000001";
const b = "00000000-0000-4000-8000-000000000002";
const env = {
  NEXT_PUBLIC_SUPABASE_URL: "https://example-ref.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_unit_test",
};
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("auth configuration and form validation", () => {
  it("fails clearly when missing, supports a publishable key and hides Google by default", () => {
    expect(readAuthConfiguration({}).error).toContain(
      "NEXT_PUBLIC_SUPABASE_URL",
    );
    expect(readAuthConfiguration(env).config?.googleEnabled).toBe(false);
    expect(
      readAuthConfiguration({ ...env, NEXT_PUBLIC_AUTH_GOOGLE_ENABLED: "true" })
        .config?.googleEnabled,
    ).toBe(true);
    expect(
      readAuthConfiguration({
        ...env,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_not_for_clients",
      }).config,
    ).toBeNull();
  });
  it.each([
    "http://remote.supabase.co",
    "https://user:password@example.supabase.co",
    "https://example.supabase.co/path",
    "javascript:alert(1)",
    "https://example.supabase.co?key=unsafe",
  ])("rejects unsafe configuration %s", (url) => {
    expect(
      readAuthConfiguration({ ...env, NEXT_PUBLIC_SUPABASE_URL: url }).config,
    ).toBeNull();
  });
  it("supports only loopback HTTP and explicit compatible password policy", () => {
    expect(
      readAuthConfiguration({
        ...env,
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
      }).config,
    ).not.toBeNull();
    expect(
      readAuthConfiguration({
        ...env,
        NEXT_PUBLIC_AUTH_PASSWORD_MIN_LENGTH: "8",
      }).config?.passwordMinLength,
    ).toBe(8);
    expect(
      readAuthConfiguration({
        ...env,
        NEXT_PUBLIC_AUTH_PASSWORD_MIN_LENGTH: "2",
      }).config,
    ).toBeNull();
  });
  it("validates signup, login, confirmations and recovery without arbitrary password rules", () => {
    const schema = authInputSchema(8);
    expect(
      schema.safeParse({
        operation: "signup",
        email: "a@example.test",
        displayName: " Student ",
        password: "long passphrase",
        confirmPassword: "long passphrase",
      }).success,
    ).toBe(true);
    expect(
      schema.safeParse({
        operation: "signup",
        email: "bad",
        displayName: "",
        password: "123",
        confirmPassword: "no",
      }).success,
    ).toBe(false);
    expect(
      schema.safeParse({
        operation: "login",
        email: "a@example.test",
        password: "x",
      }).success,
    ).toBe(true);
    expect(
      schema.safeParse({
        operation: "reset",
        password: "long passphrase",
        confirmPassword: "different",
      }).success,
    ).toBe(false);
    expect(
      schema.safeParse({ operation: "forgot", email: "a@example.test" })
        .success,
    ).toBe(true);
    expect(schema.safeParse({ operation: "admin" }).success).toBe(false);
    expect(authErrorMessage("otp_expired")).toContain("already used");
    expect(authErrorMessage("unexpected_raw_server_secret")).not.toContain(
      "unexpected_raw_server_secret",
    );
  });
  it("never serializes tokens or grants privileges from user-editable metadata", () => {
    const raw = {
      id: a,
      email: "person@example.test",
      user_metadata: { display_name: " Person ", is_admin: true },
      identities: [{ provider: "email" }],
      email_confirmed_at: null,
    } as unknown as User;
    expect(accountUser(raw)).toEqual({
      id: a,
      email: "person@example.test",
      displayName: "Person",
      emailVerified: false,
      providers: ["email"],
    });
  });
});

describe("safe destinations", () => {
  it.each([
    "https://evil.test",
    "//evil.test",
    "/\\evil.test",
    "/%2f%2fevil.test",
    "/auth/action",
    "/login",
    "/dashboard\nLocation:https://evil.test",
    "/dashboard?x=1\r\nfoo",
    ["/account"],
    null,
    "/%252f%252fevil.test",
  ])("rejects %j", (value) =>
    expect(safeDestination(value)).toBe("/dashboard"),
  );
  it("retains only permitted workspace routes and harmless parameters", () => {
    expect(
      safeDestination(
        "/problems?problem=custom:00000000-0000-4000-8000-000000000001&access_token=secret",
      ),
    ).toBe("/problems?problem=custom%3A00000000-0000-4000-8000-000000000001");
    expect(safeDestination("/account")).toBe("/account");
    expect(safeDestination("/dashboard#activity")).toBe("/dashboard#activity");
    expect(safeDestination(`/notes/${a}?from=two-sum`)).toBe(
      `/notes/${a}?from=two-sum`,
    );
  });
});

describe("non-destructive account-local persistence", () => {
  const today = "2026-10-30";
  function memory() {
    const values = new Map<string, string>();
    return {
      values,
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        values.set(key, value);
      },
    };
  }
  it("preserves all unclaimed legacy progress/recovery bytes and exposes only Demo to guests", () => {
    const storage = memory();
    const legacy = createAppData(today);
    legacy.activeWorkspace = "fresh";
    legacy.workspaces.fresh.displayName = "PRIVATE LEGACY OWNER";
    legacy.workspaces.fresh.problemPreferences["two-sum"] = {
      attempted: true,
      bookmarked: true,
      notes: "PRIVATE LEGACY NOTE",
    };
    const raw = JSON.stringify(legacy);
    storage.setItem(STORAGE_KEY, raw);
    storage.setItem(RECOVERY_KEY, "untouched recovery");
    const guest = createAccountRepository(storage, "guest", today);
    const data = guest.load().data;
    expect(data.activeWorkspace).toBe("demo");
    expect(JSON.stringify(data)).not.toContain("PRIVATE");
    guest.save(data);
    const account = createAccountRepository(storage, a, today).load().data;
    expect(account.activeWorkspace).toBe("fresh");
    expect(account.workspaces.fresh.events).toHaveLength(0);
    expect(JSON.stringify(account)).not.toContain("PRIVATE");
    expect(storage.getItem(STORAGE_KEY)).toBe(raw);
    expect(storage.getItem(RECOVERY_KEY)).toBe("untouched recovery");
  });
  it("isolates accounts, retains their data on sign-out and blocks guest personal editing", () => {
    const storage = memory();
    const store = createAccountWorkspaceController(storage);
    const stop = store.subscribe(() => {});
    expect(store.getSnapshot()).toBeNull();
    store.setOwner(a);
    store.dispatch({
      type: "problem-note",
      problemId: "two-sum",
      notes: "A private note",
    });
    store.setOwner(b);
    expect(
      store.getSnapshot()?.data.workspaces.fresh.problemPreferences["two-sum"],
    ).toBeUndefined();
    store.setOwner(null);
    expect(store.getSnapshot()).toBeNull();
    expect(store.dispatch({ type: "switch-workspace", mode: "fresh" })).toBe(
      false,
    );
    store.setOwner("guest");
    expect(store.getSnapshot()?.data.activeWorkspace).toBe("demo");
    expect(store.dispatch({ type: "switch-workspace", mode: "fresh" })).toBe(
      false,
    );
    store.setOwner(a);
    expect(
      store.getSnapshot()?.data.workspaces.fresh.problemPreferences["two-sum"]
        .notes,
    ).toBe("A private note");
    expect(storage.getItem(accountStorageKey(a))).not.toBeNull();
    stop();
  });
  it("keeps Markdown source separate per account without upgrading or deleting the legacy database", async () => {
    const factory = new IDBFactory();
    const legacy = createNotesRepository(() => factory);
    const first = createNotesRepository(() => factory, accountNotesDatabase(a));
    const second = createNotesRepository(
      () => factory,
      accountNotesDatabase(b),
    );
    const note: MarkdownNote = {
      id: a,
      workspace: "fresh",
      title: "Private notes",
      markdown: "# Original\r\n\r\nKeep **bytes**.\r\n",
      originalFilename: "original.md",
      createdAt: "2026-10-30T12:00:00.000Z",
      updatedAt: "2026-10-30T12:00:00.000Z",
      linkedProblemIds: ["two-sum"],
    };
    await legacy.save(note);
    await first.save(note);
    expect((await second.list("fresh")).notes).toHaveLength(0);
    await second.clear("fresh");
    expect((await first.list("fresh")).notes[0]).toEqual(note);
    expect((await legacy.list("fresh")).notes[0]).toEqual(note);
    expect((await first.readCollection("fresh")).documents[0].markdown).toBe(
      note.markdown,
    );
  });
  it("rejects an old account's queued note writes after switching accounts", async () => {
    const storage = memory();
    vi.stubGlobal("window", { localStorage: storage });
    vi.stubGlobal("indexedDB", new IDBFactory());
    const stop = workspaceStore.subscribe(() => {});
    workspaceStore.setOwner(a);
    const old = getNotesStores().fresh;
    const pending = old.save({
      id: a,
      workspace: "fresh",
      title: "A draft",
      markdown: "# Do not write into B",
      originalFilename: null,
      createdAt: "2026-10-30T12:00:00.000Z",
      updatedAt: "2026-10-30T12:00:00.000Z",
      linkedProblemIds: ["two-sum"],
    });
    workspaceStore.setOwner(b);
    await expect(pending).rejects.toThrow("account changed");
    const next = getNotesStores().fresh;
    await next.reload();
    expect(next.getSnapshot()?.notes).toHaveLength(0);
    workspaceStore.setOwner(null);
    stop();
  });
  it("rejects delayed progress/reset actions from an earlier account scope, including after returning to that account", () => {
    const controller = createAccountWorkspaceController(memory());
    const stop = controller.subscribe(() => {});
    controller.setOwner(a);
    const oldScope = controller.getScopeVersion();
    const reset = {
      type: "reset-workspace" as const,
      mode: "fresh" as const,
      date: today,
    };
    controller.setOwner(b);
    const otherSnapshot = controller.getSnapshot();
    expect(controller.dispatch(reset, oldScope)).toBe(false);
    expect(controller.getSnapshot()).toBe(otherSnapshot);
    controller.setOwner(a);
    const currentSnapshot = controller.getSnapshot();
    expect(controller.dispatch(reset, oldScope)).toBe(false);
    expect(controller.getSnapshot()).toBe(currentSnapshot);
    expect(controller.dispatch(reset, controller.getScopeVersion())).toBe(true);
    stop();
  });
});
