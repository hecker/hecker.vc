import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { isUnlockingGame, UNLOCK_COOKIE } from "lib/ttt";
import { googleConfig, STATE_COOKIE } from "../access";

/* Sends a visitor who has won the game to Google's sign-in. */
export async function GET(request: NextRequest) {
  const jar = await cookies();
  const moves = jar.get(UNLOCK_COOKIE)?.value ?? "";
  const google = googleConfig();
  if (!isUnlockingGame([...moves].map(Number)) || !google) {
    return NextResponse.redirect(new URL("/investments", request.url));
  }

  const state = crypto.randomUUID();
  jar.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/investments",
    maxAge: 600,
  });

  const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  auth.search = new URLSearchParams({
    client_id: google.clientId,
    redirect_uri: new URL("/investments/callback", request.url).toString(),
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  }).toString();
  return NextResponse.redirect(auth);
}
