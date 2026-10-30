import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { authConfiguration, uncachedAuthFetch } from "./server";

export function privateResponse(response: NextResponse) {
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export function requestSupabase(request: NextRequest, response: NextResponse) {
  const { config } = authConfiguration();
  if (!config) return null;
  return createServerClient(config.url, config.publishableKey, {
    global: { fetch: uncachedAuthFetch },
    cookieOptions: {
      path: "/",
      sameSite: "lax",
      secure:
        applicationOrigin(request)?.startsWith("https:") ||
        request.nextUrl.protocol === "https:",
    },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values, cacheHeaders) {
        for (const { name, value, options } of values) {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        }
        if (cacheHeaders)
          for (const [key, value] of Object.entries(cacheHeaders))
            response.headers.set(key, value);
      },
    },
  });
}

export function copyAuthResponse(from: NextResponse, to: NextResponse) {
  for (const cookie of from.cookies.getAll()) to.cookies.set(cookie);
  return privateResponse(to);
}

export function applicationOrigin(request: NextRequest): string | null {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) {
    try {
      const url = new URL(configured);
      const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
      if (
        (url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
        url.username ||
        url.password ||
        url.pathname !== "/" ||
        url.search ||
        url.hash
      )
        return null;
      return url.origin;
    } catch {
      return null;
    }
  }
  return ["localhost", "127.0.0.1", "[::1]"].includes(request.nextUrl.hostname)
    ? request.nextUrl.origin
    : null;
}
