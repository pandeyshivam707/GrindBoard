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
  const fail = () =>
    copyAuthResponse(
      cookies,
      NextResponse.redirect(new URL("/login?error=auth-link", origin)),
    );
  const code = request.nextUrl.searchParams.get("code");
  const client = requestSupabase(request, cookies);
  if (
    !client ||
    !code ||
    code.length > 4096 ||
    request.nextUrl.searchParams.has("error")
  )
    return fail();
  try {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (error) return fail();
    const next =
      request.nextUrl.searchParams.get("next") === "/reset-password"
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
