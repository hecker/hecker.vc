import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { googleConfig, logAccess, startSession, STATE_COOKIE } from "../access";

/* Google sends the visitor back here with a one-time code. The code is
   swapped for an ID token straight from Google's token endpoint, so the
   token's claims can be read without checking its signature. */
export async function GET(request: NextRequest) {
  const back = NextResponse.redirect(new URL("/investments", request.url));
  const jar = await cookies();
  const state = jar.get(STATE_COOKIE)?.value;
  jar.delete({ name: STATE_COOKIE, path: "/investments" });

  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const google = googleConfig();
  if (!google || !code || !state || params.get("state") !== state) return back;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      code,
      client_id: google.clientId,
      client_secret: google.clientSecret,
      redirect_uri: new URL("/investments/callback", request.url).toString(),
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });
  if (!res.ok) return back;

  const { id_token } = (await res.json()) as { id_token?: string };
  const claims = id_token
    ? JSON.parse(Buffer.from(id_token.split(".")[1], "base64url").toString())
    : null;
  if (
    !claims?.email ||
    !claims.email_verified ||
    claims.aud !== google.clientId ||
    !["accounts.google.com", "https://accounts.google.com"].includes(claims.iss)
  ) {
    return back;
  }

  const reader = { email: claims.email, name: claims.name ?? "" };
  await startSession(reader);
  await logAccess("login", reader);
  return back;
}
