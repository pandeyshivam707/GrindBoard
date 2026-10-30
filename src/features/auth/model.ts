import { z } from "zod";
import type { User } from "@supabase/supabase-js";

export const accountUserSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  displayName: z.string().max(80),
  emailVerified: z.boolean(),
  providers: z.array(z.string().max(40)),
});
export type AccountUser = z.infer<typeof accountUserSchema>;

// Display metadata is presentation only. Only the verified Auth user ID owns a scope.
export function accountUser(user: User): AccountUser {
  const name: unknown =
    user.user_metadata?.display_name ?? user.user_metadata?.full_name;
  return accountUserSchema.parse({
    id: user.id,
    email: user.email ?? "",
    displayName: typeof name === "string" ? name.trim().slice(0, 80) : "",
    emailVerified: Boolean(user.email_confirmed_at),
    providers: user.identities?.map((identity) => identity.provider) ?? [],
  });
}

const destinations = new Set([
  "/dashboard",
  "/problems",
  "/notes",
  "/settings",
  "/account",
  "/roadmap",
  "/revision",
  "/analytics",
  "/core-cs",
  "/aptitude",
  "/communication",
  "/friends",
]);
export function safeDestination(
  value: unknown,
  fallback = "/dashboard",
): string {
  if (
    typeof value !== "string" ||
    value.length > 2048 ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u0020\u007f]/.test(value)
  )
    return fallback;
  try {
    const url = new URL(value, "https://grindboard.invalid");
    if (
      url.origin !== "https://grindboard.invalid" ||
      /%2f|%5c|%0[ad]/i.test(value)
    )
      return fallback;
    const permitted =
      destinations.has(url.pathname) ||
      /^\/notes\/[0-9a-f-]{36}$/i.test(url.pathname);
    if (!permitted) return fallback;
    // Only known, non-sensitive workspace navigation parameters survive.
    const result = new URLSearchParams();
    for (const key of ["problem", "from"]) {
      const item = url.searchParams.get(key);
      if (item && /^[a-z0-9:-]{1,150}$/i.test(item)) result.set(key, item);
    }
    const query = result.toString();
    return (
      url.pathname +
      (query ? `?${query}` : "") +
      (/^#[a-z0-9-]+$/i.test(url.hash) ? url.hash : "")
    );
  } catch {
    return fallback;
  }
}

export type AuthOperation =
  "login" | "signup" | "forgot" | "reset" | "logout" | "google";
export function authInputSchema(minimum: number) {
  const email = z.email("Enter a valid email address.").max(254);
  const password = z
    .string()
    .min(minimum, `Use at least ${minimum} characters.`)
    .max(128, "Use no more than 128 characters.");
  return z.discriminatedUnion("operation", [
    z.object({
      operation: z.literal("login"),
      email,
      password: z.string().min(1, "Enter your password.").max(1024),
      next: z.string().optional(),
    }),
    z
      .object({
        operation: z.literal("signup"),
        email,
        password,
        confirmPassword: z.string(),
        displayName: z
          .string()
          .trim()
          .min(1, "Enter your display name.")
          .max(80),
        next: z.string().optional(),
      })
      .refine((input) => input.password === input.confirmPassword, {
        path: ["confirmPassword"],
        message: "Passwords do not match.",
      }),
    z.object({ operation: z.literal("forgot"), email }),
    z
      .object({
        operation: z.literal("reset"),
        password,
        confirmPassword: z.string(),
      })
      .refine((input) => input.password === input.confirmPassword, {
        path: ["confirmPassword"],
        message: "Passwords do not match.",
      }),
    z.object({ operation: z.literal("logout") }),
    z.object({ operation: z.literal("google"), next: z.string().optional() }),
  ]);
}

export function authErrorMessage(code?: string): string {
  switch (code) {
    case "email_not_confirmed":
      return "Confirm your email before signing in. Check your inbox and spam folder.";
    case "weak_password":
      return "Your password does not meet this project's policy. Follow the requirements shown in Supabase, then try again.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
    case "too_many_requests":
      return "Too many requests. Please wait a little before trying again.";
    case "same_password":
      return "Choose a password different from your current password.";
    case "otp_expired":
    case "bad_code_verifier":
    case "flow_state_expired":
    case "flow_state_not_found":
      return "This link is invalid, expired, or already used. Request a new link and open it in the browser where you started.";
    case "provider_disabled":
      return "Google sign-in is not available. Please use email and password.";
    default:
      return "We couldn't complete that request. Check your details and connection, then try again.";
  }
}
