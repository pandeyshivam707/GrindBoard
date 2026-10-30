import { NextRequest, NextResponse } from "next/server";
import {
  requestSupabase,
  privateResponse,
  copyAuthResponse,
} from "@/lib/supabase/request";
import { accountUser } from "@/features/auth/model";

export async function GET(request: NextRequest) {
  const cookies = NextResponse.next();
  const client = requestSupabase(request, cookies);
  if (!client)
    return privateResponse(
      NextResponse.json(
        { user: null, error: "Authentication is not configured." },
        { status: 503 },
      ),
    );
  try {
    const { data, error } = await client.auth.getUser();
    return copyAuthResponse(
      cookies,
      NextResponse.json({
        user: data.user && !error ? accountUser(data.user) : null,
      }),
    );
  } catch {
    return copyAuthResponse(
      cookies,
      NextResponse.json(
        { user: null, error: "Your session could not be verified." },
        { status: 503 },
      ),
    );
  }
}
