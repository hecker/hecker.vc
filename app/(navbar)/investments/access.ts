/* Who has seen /investments. Google sign-in does not decide access (any
   account gets in); it only names the reader. Each sign-in and view is a
   row in a Google Sheet, written by the service account the weight page
   already uses. Server only. */

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { google } from "googleapis";
import { getCredentialsFromEnv } from "lib/weight-metrics";

export const SESSION_COOKIE = "investments_session";
export const STATE_COOKIE = "investments_oauth_state";
const SESSION_TTL = 60 * 60 * 24 * 365;

// "hecker.vc – Investments access log" in Jan's Drive, shared with the
// service account as editor. Tab "Log" holds the visits, tab "Investments"
// the list (kept out of the public repo).
export const SHEET_ID = "14DenqZXPU0nAnZHAOtyHbZY3oGpW9Sx2U54pA-METnI";

export function sheets() {
  const credentials = JSON.parse(getCredentialsFromEnv());
  const auth = new google.auth.JWT({
    email: credentials.client_email,
    key: credentials.private_key.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return google.sheets({ version: "v4", auth });
}

export type Reader = { email: string; name: string };

export function googleConfig() {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

/* The session cookie carries the reader itself, signed with the OAuth
   client secret, so no session store is needed. */
function sign(payload: string) {
  const secret = googleConfig()?.clientSecret;
  if (!secret) throw new Error("Google sign-in is not configured.");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export async function startSession(reader: Reader) {
  const payload = Buffer.from(JSON.stringify(reader)).toString("base64url");
  (await cookies()).set(SESSION_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/investments",
    maxAge: SESSION_TTL,
  });
}

export async function currentReader(): Promise<Reader | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  const [payload, signature] = value?.split(".") ?? [];
  if (!payload || !signature || !googleConfig()) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return null;
  }
  return JSON.parse(Buffer.from(payload, "base64url").toString()) as Reader;
}

/* A failed write must not hide the page, so it is only reported. */
export async function logAccess(event: "login" | "view", reader: Reader) {
  try {
    await sheets().spreadsheets.values.append({
      spreadsheetId: SHEET_ID,
      range: "Log!A:D",
      valueInputOption: "RAW",
      requestBody: {
        values: [[new Date().toISOString(), event, reader.email, reader.name]],
      },
    });
  } catch (error) {
    console.error("Failed to log investments access:", error);
  }
}
