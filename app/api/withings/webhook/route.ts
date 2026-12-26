import { revalidateTag } from "next/cache";
import { connection, type NextRequest } from "next/server";
import { WEIGHTS_CACHE_TAG } from "lib/weight-metrics";
import {
  readWithingsState,
  syncWithingsMeasurements,
  verifyWithingsToken,
} from "lib/withings";

// Withings notify?action=subscribe probes the webhook URL with HEAD/GET first.
export async function HEAD() {
  await connection();
  return new Response("ok", { status: 200 });
}

export async function GET() {
  await connection();
  return new Response("ok", { status: 200 });
}

export async function POST(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!verifyWithingsToken("webhook", token)) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const rawBody = await request.text();
    if (!rawBody.trim()) {
      return new Response("ok", { status: 200 });
    }

    const form = new URLSearchParams(rawBody);
    const appli = form.get("appli");
    if (appli && appli !== "1") {
      return new Response("ok", { status: 200 });
    }

    const state = await readWithingsState();
    if (!state) {
      return new Response("ok", { status: 200 });
    }

    const userid = form.get("userid");
    if (userid && String(userid) !== String(state.userid)) {
      return new Response("ok", { status: 200 });
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const rawStart = Number(form.get("startdate"));
    const rawEnd = Number(form.get("enddate"));
    const startdate =
      Number.isFinite(rawStart) && rawStart > 0
        ? Math.max(0, rawStart - 60)
        : nowSec - 7 * 86_400;
    const enddate =
      Number.isFinite(rawEnd) && rawEnd > 0 ? rawEnd + 60 : nowSec + 60;

    const { added } = await syncWithingsMeasurements({
      startdate,
      enddate,
      state,
    });

    if (added > 0) {
      revalidateTag(WEIGHTS_CACHE_TAG, "max");
    }

    return new Response("ok", { status: 200 });
  } catch (error) {
    console.error("Withings webhook failed:", error);
    return new Response("error", { status: 500 });
  }
}
