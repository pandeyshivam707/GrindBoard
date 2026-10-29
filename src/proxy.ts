import { NextRequest, NextResponse } from "next/server";
import {
  requestSupabase,
  privateResponse,
  copyAuthResponse,
} from "@/lib/supabase/request";

export async function proxy(request: NextRequest) {
  let response = privateResponse(NextResponse.next({ request }));
  if (request.nextUrl.pathname.startsWith("/auth/")) return response;
  const client = requestSupabase(request, response);
  let authenticated = false;
  if (
    client &&
    request.cookies.getAll().some(({ name }) => name.startsWith("sb-"))
  ) {
    try {
      const { data, error } = await client.auth.getUser();
      authenticated = !!data.user && !error;
    } catch {
      /* Fail closed for account routes. Public Demo remains available. */
    }
    // Propagate refreshed request cookies to Server Components as well as the browser.
    const next = NextResponse.next({ request });
    response = copyAuthResponse(response, next);
  }
  if (/^\/account(?:\/|$)/.test(request.nextUrl.pathname) && !authenticated) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", "/account");
    return copyAuthResponse(response, NextResponse.redirect(url));
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|images/|.*\\.(?:svg|png|jpg|jpeg|webp|woff2?)$).*)",
  ],
};
