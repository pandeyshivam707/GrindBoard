"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { PublicAuthConfig } from "@/features/auth/config";
import type { Database } from "@/types/database.generated";

export function createBrowserSupabase(config: PublicAuthConfig) {
  return createBrowserClient<Database>(config.url, config.publishableKey, {
    cookieOptions: {
      sameSite: "lax",
      path: "/",
      secure: window.location.protocol === "https:",
    },
  });
}
