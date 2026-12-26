import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import {
  getWithingsConfig,
  verifyWithingsToken,
  WITHINGS_AUTH_URL,
  WITHINGS_OAUTH_COOKIE,
  WITHINGS_REDIRECT_URI,
} from "lib/withings";

export async function GET(request: NextRequest) {
  const key = request.nextUrl.searchParams.get("key");
  if (!verifyWithingsToken("connect", key)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { clientId } = getWithingsConfig();
  const state = randomUUID();

  const jar = await cookies();
  jar.set(WITHINGS_OAUTH_COOKIE, state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/api/withings",
    maxAge: 600,
  });

  const authUrl = new URL(WITHINGS_AUTH_URL);
  authUrl.search = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    state,
    scope: "user.metrics",
    redirect_uri: WITHINGS_REDIRECT_URI,
  }).toString();

  return NextResponse.redirect(authUrl);
}
