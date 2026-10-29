import { NextRequest, NextResponse } from "next/server";
import { safeDestination } from "@/features/auth/model";
import {
  requestSupabase,
  privateResponse,
  copyAuthResponse,
  applicationOrigin,
} from "@/lib/supabase/request";

export async function GET(request: NextRequest) {
  const origin = applicationOrigin(request);
  if (!origin)
    return privateResponse(
      NextResponse.json(
        {
          error:
            "Set NEXT_PUBLIC_APP_URL to the application's public HTTPS origin.",
        },
        { status: 503 },
      ),
    );
  const cookies = NextResponse.next();
  const type = request.nextUrl.searchParams.get("type");
  const token_hash = request.nextUrl.searchParams.get("token_hash");
  const fail = () =>
    copyAuthResponse(
      cookies,
      NextResponse.redirect(
        new URL(
          type === "recovery"
            ? "/forgot-password?error=auth-link"
            : "/login?error=auth-link",
          origin,
        ),
      ),
    );
  const client = requestSupabase(request, cookies);
  if (
    !client ||
    !token_hash ||
    token_hash.length > 4096 ||
    !["signup", "email", "recovery"].includes(type ?? "")
  )
    return fail();
  try {
    const { error } = await client.auth.verifyOtp({
      token_hash,
      type: type as "signup" | "email" | "recovery",
    });
    if (error) return fail();
    const next =
      type === "recovery"
        ? "/reset-password"
        : safeDestination(request.nextUrl.searchParams.get("next"));
    return copyAuthResponse(
      cookies,
      NextResponse.redirect(new URL(next, origin)),
    );
  } catch {
    return fail();
  }
}
