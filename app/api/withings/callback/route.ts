import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { connection, NextResponse, type NextRequest } from "next/server";
import { WEIGHTS_CACHE_TAG } from "lib/weight-metrics";
import {
  ensureWithingsWebhook,
  exchangeWithingsCode,
  readWithingsState,
  syncWithingsMeasurements,
  WITHINGS_OAUTH_COOKIE,
  writeWithingsState,
} from "lib/withings";

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

// Withings Developer Portal pings the Callback URL on save and requires 200 OK.
export async function HEAD() {
  await connection();
  return new Response("ok", { status: 200 });
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  if (!code) {
    return new Response("ok", { status: 200 });
  }

  const jar = await cookies();
  const expectedState = jar.get(WITHINGS_OAUTH_COOKIE)?.value;
  jar.delete({ name: WITHINGS_OAUTH_COOKIE, path: "/api/withings" });

  const givenState = params.get("state") ?? "";
  if (!expectedState || !givenState || !safeEqual(expectedState, givenState)) {
    return NextResponse.json(
      { ok: false, error: "Invalid OAuth state" },
      { status: 400 },
    );
  }

  try {
    const existing = await readWithingsState();
    const freshState = await exchangeWithingsCode(code);

    if (
      existing?.userid &&
      String(existing.userid) !== String(freshState.userid)
    ) {
      return NextResponse.json(
        { ok: false, error: "Withings user mismatch" },
        { status: 403 },
      );
    }

    await writeWithingsState(freshState);
    const webhookSubscribed = await ensureWithingsWebhook(freshState);

    // Sync from Dec 1, 2026 to now (deduplicating Dec 11 & Dec 19 rows).
    const dec1Unix = Math.floor(Date.UTC(2026, 11, 1, 0, 0, 0) / 1000);
    const nowUnix = Math.floor(Date.now() / 1000);
    const { added } = await syncWithingsMeasurements({
      startdate: dec1Unix,
      enddate: nowUnix,
      state: freshState,
    });

    if (added > 0) {
      revalidateTag(WEIGHTS_CACHE_TAG, "max");
    }

    return NextResponse.json({
      ok: true,
      userid: freshState.userid,
      webhookSubscribed,
      syncedAdded: added,
    });
  } catch (error) {
    console.error("Withings OAuth callback failed:", error);
    return NextResponse.json(
      { ok: false, error: "Callback processing failed" },
      { status: 500 },
    );
  }
}
