import { describe, expect, it, vi } from "vitest";
import { createWorkspace } from "@/data/workspaces";
import { createCloudWorkspaceController } from "@/features/workspace/cloud-store";
import { workspaceReducer } from "@/features/workspace/reducer";
import { CloudError, cloudError } from "@/lib/cloud/errors";
import type { CloudWorkspaceRepository } from "@/lib/cloud/repository";
import { completeConfirmedReview } from "./complete-review";

// Controller unit tests use a test double; real Auth/SQL verification is separate.
const today = "2026-10-30";
function setup() {
  let workspace = workspaceReducer(createWorkspace("fresh", today), {
    type: "problem-status",
    problemId: "two-sum",
    status: "solved",
    date: "2026-10-28",
  });
  const repository: CloudWorkspaceRepository = {
    load: async () => ({ workspace, version: "v1" }),
    getVersion: () => "v1",
    mutate: vi.fn(async (action) => ({
      workspace: (workspace = workspaceReducer(workspace, action)),
      version: "v2",
      changed: true,
    })),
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
  const values = new Map<string, string>();
  const controller = createCloudWorkspaceController(
    {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => {
        values.set(key, value);
      },
    },
    () => repository,
  );
  controller.setOwner("11111111-1111-4111-8111-111111111111");
  const boundary = {
    scope: controller.getScopeVersion(),
    mode: "fresh" as const,
    date: today,
  };
  return { controller, repository, boundary };
}
describe("confirmed-review controller boundary (unit)", () => {
  it("uses the existing complete-review path and reads the confirmed receipt", async () => {
    const { controller, repository, boundary } = setup();
    await controller.refresh();
    expect(
      await completeConfirmedReview(
        "two-sum",
        boundary,
        controller,
        () => today,
      ),
    ).toEqual({ kind: "saved", nextReviewOn: "2026-11-02" });
    expect(repository.mutate).toHaveBeenCalledWith(
      { type: "complete-review", problemId: "two-sum", date: today },
      expect.anything(),
      "v1",
    );
    expect(
      (
        await completeConfirmedReview(
          "two-sum",
          boundary,
          controller,
          () => today,
        )
      ).kind,
    ).toBe("stale");
    expect(repository.mutate).toHaveBeenCalledTimes(1);
  });
  it.each([
    "offline",
    "conflict",
    "uncertain",
    "session",
    "permission",
  ] as const)("retains eligibility after %s without retrying", async (kind) => {
    const { controller, repository, boundary } = setup();
    await controller.refresh();
    repository.mutate = vi.fn(async () => {
      throw new CloudError(kind, `${kind}: not confirmed`);
    });
    expect(
      await completeConfirmedReview(
        "two-sum",
        boundary,
        controller,
        () => today,
      ),
    ).toEqual({ kind: "failed", message: `${kind}: not confirmed` });
    expect(
      controller.getSnapshot()?.data.workspaces.fresh.revisions[0]
        .lastReviewedOn,
    ).toBeNull();
    expect(repository.mutate).toHaveBeenCalledTimes(1);
  });
  it("does not credit a late response after signout/account switching", async () => {
    const { controller, repository, boundary } = setup();
    await controller.refresh();
    let finish!: () => void;
    const pending = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const mutate = repository.mutate;
    repository.mutate = async (...args) => {
      await pending;
      return mutate(...args);
    };
    const result = completeConfirmedReview(
      "two-sum",
      boundary,
      controller,
      () => today,
    );
    controller.setOwner("guest");
    finish();
    expect((await result).kind).toBe("stale");
    expect(controller.getSnapshot()?.data.activeWorkspace).toBe("demo");
  });
  it("rejects a wrong workspace, stale account scope and a midnight rollover before dispatch", async () => {
    const { controller, repository, boundary } = setup();
    await controller.refresh();
    expect(
      (
        await completeConfirmedReview(
          "two-sum",
          boundary,
          controller,
          () => "2026-10-31",
        )
      ).kind,
    ).toBe("stale");
    expect(
      (
        await completeConfirmedReview(
          "two-sum",
          { ...boundary, scope: boundary.scope - 1 },
          controller,
          () => today,
        )
      ).kind,
    ).toBe("stale");
    await controller.dispatch({ type: "switch-workspace", mode: "demo" });
    expect(
      (
        await completeConfirmedReview(
          "two-sum",
          boundary,
          controller,
          () => today,
        )
      ).kind,
    ).toBe("stale");
    expect(repository.mutate).not.toHaveBeenCalled();
  });
  it("keeps Demo reviews eligible when local storage rejects the save", async () => {
    let fail = false;
    const values = new Map<string, string>();
    const controller = createCloudWorkspaceController({
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => {
        if (fail) throw new Error("Storage unavailable");
        values.set(key, value);
      },
    });
    controller.setOwner("guest");
    const workspace = controller.getSnapshot()!.data.workspaces.demo;
    const date = new Date().toLocaleDateString("en-CA");
    const record = workspace.revisions.find(
      (item) => item.nextReviewOn <= date,
    )!;
    const boundary = {
      scope: controller.getScopeVersion(),
      mode: "demo" as const,
      date,
    };
    fail = true;
    expect(
      (
        await completeConfirmedReview(
          record.problemId,
          boundary,
          controller,
          () => date,
        )
      ).kind,
    ).toBe("failed");
    expect(controller.getSnapshot()!.data.workspaces.demo.revisions).toEqual(
      workspace.revisions,
    );
    fail = false;
    expect(
      (
        await completeConfirmedReview(
          record.problemId,
          boundary,
          controller,
          () => date,
        )
      ).kind,
    ).toBe("saved");
  });
  it("maps permission denial, expired authentication and uncertain outcomes distinctly", () => {
    vi.stubGlobal("navigator", { onLine: true });
    try {
      expect(cloudError({ code: "42501" }).kind).toBe("permission");
      expect(cloudError({ code: "PGRST301" }).kind).toBe("session");
      expect(cloudError(new Error("timeout")).kind).toBe("uncertain");
      vi.stubGlobal("navigator", { onLine: false });
      expect(cloudError(new Error("disconnected")).kind).toBe("offline");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
