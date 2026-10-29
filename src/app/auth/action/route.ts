import { NextRequest, NextResponse } from "next/server";
import {
  authInputSchema,
  authErrorMessage,
  safeDestination,
} from "@/features/auth/model";
import { authConfiguration } from "@/lib/supabase/server";
import {
  requestSupabase,
  privateResponse,
  copyAuthResponse,
  applicationOrigin,
} from "@/lib/supabase/request";

export async function POST(request: NextRequest) {
  const configuration = authConfiguration();
  const origin = applicationOrigin(request);
  const reply = (body: object, status = 200) =>
    privateResponse(NextResponse.json(body, { status }));
  if (!origin)
    return reply(
      {
        error:
          "Authentication needs NEXT_PUBLIC_APP_URL set to the application's exact public HTTPS origin. Loopback HTTP is supported for local development.",
      },
      503,
    );
  // JSON-only, same-origin mutation endpoint: no GET logout or cross-site forms.
  if (
    request.headers.get("origin") !== origin ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return reply(
      {
        error:
          "This request could not be verified. Open Grindboard directly and try again.",
      },
      403,
    );
  if (!configuration.config) return reply({ error: configuration.error }, 503);
  let raw: unknown;
  try {
    if (Number(request.headers.get("content-length") ?? 0) > 16384)
      return reply({ error: "This form is too large." }, 413);
    const reader = request.body?.getReader();
    if (!reader) return reply({ error: "Check the form and try again." }, 400);
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let bytes = 0;
    let text = "";
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > 16384) {
        await reader.cancel();
        return reply({ error: "This form is too large." }, 413);
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
    raw = JSON.parse(text);
  } catch {
    return reply({ error: "Check the form and try again." }, 400);
  }
  const parsed = authInputSchema(
    configuration.config.passwordMinLength,
  ).safeParse(raw);
  if (!parsed.success)
    return reply(
      {
        error: parsed.error.issues[0]?.message ?? "Check the form.",
        fields: parsed.error.flatten().fieldErrors,
      },
      400,
    );
  const input = parsed.data;
  const cookies = NextResponse.next();
  const client = requestSupabase(request, cookies)!;
  const result = (body: object, status = 200) =>
    copyAuthResponse(cookies, reply(body, status));
  try {
    if (input.operation === "login") {
      const { error } = await client.auth.signInWithPassword({
        email: input.email,
        password: input.password,
      });
      if (error)
        return result(
          {
            error:
              error.code === "email_not_confirmed"
                ? authErrorMessage(error.code)
                : error.status === 429
                  ? authErrorMessage("too_many_requests")
                  : "We couldn't sign you in. Check your email and password, confirm your email if needed, and try again.",
          },
          400,
        );
      return result({ redirect: safeDestination(input.next) });
    }
    if (input.operation === "signup") {
      const { data, error } = await client.auth.signUp({
        email: input.email,
        password: input.password,
        options: {
          data: { display_name: input.displayName },
          emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeDestination(input.next))}`,
        },
      });
      if (error) return result({ error: authErrorMessage(error.code) }, 400);
      if (data.session)
        return result({ redirect: safeDestination(input.next) });
      return result({
        message:
          "If registration is available for this address, check your inbox and confirm your email before signing in. Also check your spam folder.",
      });
    }
    if (input.operation === "forgot") {
      const { error } = await client.auth.resetPasswordForEmail(input.email, {
        redirectTo: `${origin}/auth/callback?next=/reset-password`,
      });
      if (
        error &&
        ["over_email_send_rate_limit", "over_request_rate_limit"].includes(
          error.code ?? "",
        )
      )
        return result({ error: authErrorMessage(error.code) }, 429);
      if (error && error.code !== "user_not_found")
        return result(
          {
            error:
              "We couldn't send the recovery request. Check your connection and try again later.",
          },
          error.status && error.status < 500 ? 400 : 503,
        );
      return result({
        message:
          "If an account can receive recovery email at this address, a reset link will arrive shortly. Check your spam folder too.",
      });
    }
    if (input.operation === "reset") {
      const { data, error: sessionError } = await client.auth.getUser();
      if (sessionError || !data.user)
        return result(
          {
            error:
              "This recovery session is invalid or expired. Request a new password reset link.",
          },
          401,
        );
      const { error } = await client.auth.updateUser({
        password: input.password,
      });
      if (error) return result({ error: authErrorMessage(error.code) }, 400);
      const signedOut = await client.auth.signOut({ scope: "local" });
      if (signedOut.error)
        return result({
          message:
            "Your password was updated, but sign-out could not be confirmed. Use Sign out, then sign in again with your new password.",
        });
      return result({ redirect: "/login?notice=password-updated" });
    }
    if (input.operation === "logout") {
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error)
        return result(
          {
            error:
              "Sign-out could not be confirmed. Check your connection and try again.",
          },
          503,
        );
      return result({ redirect: "/" });
    }
    if (!configuration.config.googleEnabled)
      return result({ error: authErrorMessage("provider_disabled") }, 400);
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeDestination(input.next))}`,
        skipBrowserRedirect: true,
      },
    });
    if (error || !data.url)
      return result(
        {
          error:
            "Google sign-in is unavailable. Please use email and password or try again later.",
        },
        400,
      );
    return result({ redirect: data.url, oauth: true });
  } catch {
    return result(
      {
        error:
          "Authentication is unavailable or the request timed out. Please retry; no success was confirmed.",
      },
      503,
    );
  }
}
