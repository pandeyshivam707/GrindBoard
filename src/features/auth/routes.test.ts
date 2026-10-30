import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/auth/action/route";
import { GET as callback } from "@/app/auth/callback/route";
import { GET as confirm } from "@/app/auth/confirm/route";
import { GET as session } from "@/app/auth/session/route";
import {
  applicationOrigin,
  privateResponse,
  copyAuthResponse,
} from "@/lib/supabase/request";
import { NextResponse } from "next/server";

const origin = "http://localhost:3000";
const project = "https://unit-project.supabase.co";
function request(body: unknown, requestOrigin = origin) {
  return new NextRequest(`${origin}/auth/action`, {
    method: "POST",
    headers: { Origin: requestOrigin, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", project);
  vi.stubEnv(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "sb_publishable_unit_tests_only",
  );
  vi.stubEnv("NEXT_PUBLIC_APP_URL", origin);
  vi.stubEnv("NEXT_PUBLIC_AUTH_GOOGLE_ENABLED", "false");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("auth HTTP boundaries", () => {
  it("identifies missing canonical configuration on non-loopback deployments", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const response = await POST(
      new NextRequest("https://preview.example/auth/action", {
        method: "POST",
        headers: {
          Origin: "https://preview.example",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ operation: "logout" }),
      }),
    );
    expect(response.status).toBe(503);
    expect((await response.json()).error).toContain("NEXT_PUBLIC_APP_URL");
    expect(fetch).not.toHaveBeenCalled();
    expect(response.cookies.getAll()).toHaveLength(0);
  });
  it("returns a truthful missing-configuration error without creating an authenticated session", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    const response = await POST(
      request({
        operation: "login",
        email: "a@example.test",
        password: "password",
      }),
    );
    expect(response.status).toBe(503);
    expect((await response.json()).error).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(response.cookies.getAll()).toHaveLength(0);
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(
      (await (await session(new NextRequest(`${origin}/auth/session`))).json())
        .user,
    ).toBeNull();
  });
  it("rejects foreign origins, unsupported operations and malformed JSON before provider requests", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect(
      (await POST(request({ operation: "logout" }, "https://evil.test")))
        .status,
    ).toBe(403);
    expect((await POST(request({ operation: "admin" }))).status).toBe(400);
    expect(
      (
        await POST(
          new NextRequest(`${origin}/auth/action`, {
            method: "POST",
            headers: { Origin: origin, "Content-Type": "application/json" },
            body: "bad json",
          }),
        )
      ).status,
    ).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("uses neutral invalid-credential messages and never exposes raw provider errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          { code: "invalid_credentials", message: "PRIVATE PROVIDER DETAIL" },
          { status: 400 },
        ),
      ),
    );
    const response = await POST(
      request({
        operation: "login",
        email: "no-account@example.test",
        password: "password",
      }),
    );
    const result = await response.json();
    expect(response.status).toBe(400);
    expect(result.error).toContain("couldn't sign you in");
    expect(JSON.stringify(result)).not.toContain("PRIVATE");
  });
  it("bounds oversized request bodies before reaching the authentication provider", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const response = await POST(
      request({
        operation: "login",
        email: "a@example.test",
        password: "x".repeat(20000),
      }),
    );
    expect(response.status).toBe(413);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("masks account existence in recovery while reporting provider failure honestly", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({}, { status: 200 })),
    );
    const response = await POST(
      request({ operation: "forgot", email: "unknown@example.test" }),
    );
    expect(response.status).toBe(200);
    expect((await response.json()).message).toContain("If an account");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          { code: "email_provider_disabled", message: "private failure" },
          { status: 400 },
        ),
      ),
    );
    const failed = await POST(
      request({ operation: "forgot", email: "unknown@example.test" }),
    );
    expect(failed.status).toBe(400);
    expect((await failed.json()).message).toBeUndefined();
  });
  it("does not allow password updates with only an unverified/missing cookie", async () => {
    const response = await POST(
      request({
        operation: "reset",
        password: "new-password-long",
        confirmPassword: "new-password-long",
      }),
    );
    expect(response.status).toBe(401);
    expect((await response.json()).error).toContain("invalid or expired");
  });
  it("does not start Google unless explicitly enabled", async () => {
    const response = await POST(
      request({ operation: "google", next: "https://evil.test" }),
    );
    expect(response.status).toBe(400);
    expect((await response.json()).error).toContain("not available");
  });
  it("failed OAuth/confirmation callbacks discard codes, errors and unsafe destinations", async () => {
    const response = await callback(
      new NextRequest(
        `${origin}/auth/callback?error=access_denied&error_description=PRIVATE_DETAIL&next=//evil.test`,
      ),
    );
    expect(response.headers.get("location")).toBe(
      `${origin}/login?error=auth-link`,
    );
    expect(response.headers.get("Referrer-Policy")).toBe("no-referrer");
    const wrongType = await confirm(
      new NextRequest(
        `${origin}/auth/confirm?type=admin&token_hash=private-token`,
      ),
    );
    expect(wrongType.headers.get("location")).toBe(
      `${origin}/login?error=auth-link`,
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          { code: "otp_expired", message: "private detail" },
          { status: 403 },
        ),
      ),
    );
    const expired = await confirm(
      new NextRequest(
        `${origin}/auth/confirm?type=recovery&token_hash=private-token`,
      ),
    );
    expect(expired.headers.get("location")).toBe(
      `${origin}/forgot-password?error=auth-link`,
    );
  });
  it("preserves all auth cookie attributes across redirects and prevents response caching", () => {
    const from = NextResponse.next();
    from.cookies.set("sb-unit-auth-token", "test-only", {
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 3600,
    });
    const response = copyAuthResponse(
      from,
      NextResponse.redirect(`${origin}/dashboard`),
    );
    expect(response.cookies.get("sb-unit-auth-token")?.secure).toBe(true);
    expect(response.cookies.get("sb-unit-auth-token")?.sameSite).toBe("lax");
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(privateResponse(NextResponse.json({})).headers.get("Expires")).toBe(
      "0",
    );
  });
  it("requires an explicit canonical origin outside loopback and rejects poisoned hosts/configuration", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    expect(
      applicationOrigin(
        new NextRequest("https://attacker.example/auth/action"),
      ),
    ).toBeNull();
    expect(applicationOrigin(new NextRequest(`${origin}/auth/action`))).toBe(
      origin,
    );
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://college.example");
    expect(
      applicationOrigin(
        new NextRequest("http://internal-node:3000/auth/action"),
      ),
    ).toBe("https://college.example");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://user:pass@college.example");
    expect(
      applicationOrigin(new NextRequest(`${origin}/auth/action`)),
    ).toBeNull();
  });
});
