import { describe, it, expect } from "vitest";
import { readAllPages } from "./mapping";
describe("complete paginated cloud reads", () => {
  it("continues even when the API caps each page below the requested range", async () => {
    const source = Array.from({ length: 1203 }, (_, id) => ({ id }));
    const rows = await readAllPages(
      async (offset) => ({
        data: source.slice(offset, offset + 77),
        count: source.length,
        error: null,
      }),
      (r) => String(r.id),
    );
    expect(rows).toEqual(source);
  });
  it("rejects a response that silently ends early", async () => {
    await expect(
      readAllPages(async () => ({ data: [], count: 12, error: null }), String),
    ).rejects.toThrow("incomplete");
  });
  it("rejects duplicate rows between pages", async () => {
    await expect(
      readAllPages(
        async () => ({ data: ["same"], count: 2, error: null }),
        String,
      ),
    ).rejects.toMatchObject({ kind: "conflict" });
  });
  it("rejects changing totals and missing counts instead of calculating partial progress", async () => {
    await expect(
      readAllPages(
        async (offset) => ({
          data: [offset],
          count: offset === 0 ? 2 : 3,
          error: null,
        }),
        String,
      ),
    ).rejects.toMatchObject({ kind: "conflict" });
    await expect(
      readAllPages(
        async () => ({ data: [], count: null, error: null }),
        String,
      ),
    ).rejects.toThrow("incomplete");
  });
  it("propagates a failed page and does not return the earlier successful pages", async () => {
    const failure = new Error("network");
    await expect(
      readAllPages(
        async (offset) => ({
          data: [offset],
          count: 2,
          error: offset ? failure : null,
        }),
        String,
      ),
    ).rejects.toBe(failure);
  });
});
