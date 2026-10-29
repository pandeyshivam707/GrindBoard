import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { readAuthConfiguration } from "@/features/auth/config";
import { accountUser } from "@/features/auth/model";

export const authConfiguration = () => readAuthConfiguration(process.env);
export const uncachedAuthFetch: typeof fetch = (input, init) =>
  fetch(input, {
    ...init,
    cache: "no-store",
    signal: init?.signal ?? AbortSignal.timeout(12000),
  });

export async function createServerSupabase() {
  const { config } = authConfiguration();
  if (!config) return null;
  const jar = await cookies();
  return createServerClient(config.url, config.publishableKey, {
    global: { fetch: uncachedAuthFetch },
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        try {
          for (const { name, value, options } of values)
            jar.set(name, value, options);
        } catch {
          /* Server Components cannot write cookies; Proxy refreshes them. */
        }
      },
    },
  });
}

export const verifiedAccount = cache(async () => {
  const configuration = authConfiguration();
  if (!configuration.config)
    return { user: null, ...configuration, sessionError: null };
  try {
    const client = await createServerSupabase();
    const { data, error } = await client!.auth.getUser();
    return {
      user: data.user && !error ? accountUser(data.user) : null,
      ...configuration,
      sessionError:
        error &&
        !["AuthSessionMissingError", "AuthApiError"].includes(error.name)
          ? "Your session could not be verified. Sign in again or retry when your connection returns."
          : null,
    };
  } catch {
    return {
      user: null,
      ...configuration,
      sessionError:
        "Your session could not be verified. Sign in again or retry when your connection returns.",
    };
  }
});
