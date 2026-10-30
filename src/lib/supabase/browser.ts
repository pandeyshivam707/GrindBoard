"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { PublicAuthConfig } from "@/features/auth/config";

export function createBrowserSupabase(config: PublicAuthConfig) {
  return createBrowserClient(config.url, config.publishableKey, {
    cookieOptions: {
      sameSite: "lax",
      path: "/",
      secure: window.location.protocol === "https:",
    },
  });
}
