export interface PublicAuthConfig {
  url: string;
  publishableKey: string;
  googleEnabled: boolean;
  passwordMinLength: number;
}
export type AuthConfiguration =
  { config: PublicAuthConfig; error: null } | { config: null; error: string };

export function readAuthConfiguration(
  env: Record<string, string | undefined>,
): AuthConfiguration {
  const rawUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!rawUrl || !key)
    return {
      config: null,
      error:
        "Authentication is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in the application environment.",
    };
  try {
    const url = new URL(rawUrl);
    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (
      (url.protocol !== "https:" && !(loopback && url.protocol === "http:")) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== "/"
    )
      throw new Error();
    if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))
      return {
        config: null,
        error:
          "Authentication needs a Supabase publishable key (sb_publishable_…), never a secret or service-role key.",
      };
    const minimum = Number(env.NEXT_PUBLIC_AUTH_PASSWORD_MIN_LENGTH ?? "6");
    if (!Number.isInteger(minimum) || minimum < 6 || minimum > 128)
      return {
        config: null,
        error:
          "NEXT_PUBLIC_AUTH_PASSWORD_MIN_LENGTH must be a whole number from 6 to 128, matching the Supabase password policy.",
      };
    return {
      config: {
        url: url.origin,
        publishableKey: key,
        googleEnabled: env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true",
        passwordMinLength: minimum,
      },
      error: null,
    };
  } catch {
    return {
      config: null,
      error:
        "NEXT_PUBLIC_SUPABASE_URL must be a valid HTTPS project origin without credentials, a path, or query parameters. HTTP is supported only for local Supabase.",
    };
  }
}
