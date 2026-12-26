import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { WEIGHTS_CACHE_TAG } from "lib/weight-metrics";
import {
  ensureFreshWithingsState,
  ensureWithingsWebhook,
  hasWithingsConfig,
  readWithingsState,
  syncWithingsMeasurements,
  verifyWithingsToken,
} from "lib/withings";

const COOLDOWN_MS = 5 * 60_000;
const LOOKBACK_SECONDS = 14 * 86_400;

function verifyBearer(authHeader: string | null, secret: string): boolean {
  if (!authHeader) return false;
  const expected = Buffer.from(`Bearer ${secret}`, "utf8");
  const given = Buffer.from(authHeader, "utf8");
  if (expected.length !== given.length) return false;
  return timingSafeEqual(expected, given);
}

export async function GET(request: NextRequest) {
  const keyParam = request.nextUrl.searchParams.get("key");
  const hasKeyOverride = verifyWithingsToken("cron", keyParam);
  const cronSecret = process.env.CRON_SECRET?.trim();

  if (cronSecret && !hasKeyOverride) {
    if (!verifyBearer(request.headers.get("authorization"), cronSecret)) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }
  } else if (keyParam && !hasKeyOverride) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  if (!hasWithingsConfig()) {
    return NextResponse.json({ ok: false }, { status: 503 });
  }

  try {
    const existing = await readWithingsState();
    if (!existing) {
      return NextResponse.json({ ok: true, added: 0 });
    }

    if (
      !hasKeyOverride &&
      existing.last_sync > 0 &&
      Date.now() - existing.last_sync < COOLDOWN_MS
    ) {
      return NextResponse.json({ ok: true, added: 0 });
    }

    const freshState = await ensureFreshWithingsState(existing);
    const nowSec = Math.floor(Date.now() / 1000);
    const { added, state: syncedState } = await syncWithingsMeasurements({
      startdate: nowSec - LOOKBACK_SECONDS,
      enddate: nowSec,
      state: freshState,
    });

    await ensureWithingsWebhook(syncedState);

    if (added > 0) {
      revalidateTag(WEIGHTS_CACHE_TAG, "max");
    }

    return NextResponse.json({ ok: true, added });
  } catch (error) {
    console.error("Withings cron sync failed:", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
