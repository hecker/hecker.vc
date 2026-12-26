/* Direct Withings OAuth2, encrypted rotating token store in _Withings!A1,
   Notify webhook subscription, and Measurements!A:E sync. Zero external
   dependencies. Server only. */

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { appendRows, readRows, SHEET_ID, writeCell } from "./google-sheets";
import { normalizeWeightTimestamp, parseWeightValue } from "./weight-metrics";

export const WITHINGS_AUTH_URL =
  "https://account.withings.com/oauth2_user/authorize2";
const WITHINGS_TOKEN_URL = "https://wbsapi.withings.net/v2/oauth2";
const WITHINGS_MEASURE_URL = "https://wbsapi.withings.net/measure";
const WITHINGS_NOTIFY_URL = "https://wbsapi.withings.net/notify";

export const WITHINGS_REDIRECT_URI = "https://hecker.vc/api/withings/callback";
export const WITHINGS_WEBHOOK_URL = "https://hecker.vc/api/withings/webhook";
export const WITHINGS_OAUTH_COOKIE = "withings_oauth_state";

const STATE_RANGE = "_Withings!A1";
const MEASUREMENTS_APPEND_RANGE = "Measurements!A:E";
const MEASUREMENTS_READ_RANGE = "Measurements!A2:E";
const TOKEN_REFRESH_SKEW_MS = 5 * 60_000;
const DEDUPE_WINDOW_MS = 90_000;

export type WithingsTokenPurpose = "connect" | "webhook" | "cron";

export interface StoredWithingsState {
  userid: string;
  access_token: string;
  refresh_token: string;
  expires_at: number;
  last_sync: number;
}

interface WithingsApiEnvelope<T> {
  status: number;
  body?: T;
  error?: string;
}

interface WithingsTokenBody {
  userid: string | number;
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

interface WithingsMeasureItem {
  value: number;
  type: number;
  unit: number;
}

interface WithingsMeasureGroup {
  grpid: number;
  category?: number;
  date: number;
  measures: WithingsMeasureItem[];
}

interface WithingsMeasureBody {
  more?: number;
  offset?: number;
  measuregrps?: WithingsMeasureGroup[];
}

export function getWithingsConfig(): {
  clientId: string;
  clientSecret: string;
} {
  const clientId = process.env.WITHINGS_CLIENT_ID?.trim();
  const clientSecret = process.env.WITHINGS_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("Withings OAuth credentials are not configured.");
  }
  return { clientId, clientSecret };
}

export function hasWithingsConfig(): boolean {
  return Boolean(
    process.env.WITHINGS_CLIENT_ID?.trim() &&
    process.env.WITHINGS_CLIENT_SECRET?.trim(),
  );
}

export function deriveWithingsToken(purpose: WithingsTokenPurpose): string {
  const { clientSecret } = getWithingsConfig();
  return createHmac("sha256", clientSecret).update(purpose).digest("hex");
}

export function verifyWithingsToken(
  purpose: WithingsTokenPurpose,
  given: string | null | undefined,
): boolean {
  if (!given || !hasWithingsConfig()) return false;
  const expected = Buffer.from(deriveWithingsToken(purpose), "utf8");
  const actual = Buffer.from(given, "utf8");
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

function deriveAesKey(): Buffer {
  const { clientSecret } = getWithingsConfig();
  return createHash("sha256").update(clientSecret).digest();
}

export function encryptWithingsState(state: StoredWithingsState): string {
  const key = deriveAesKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(state), "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, ciphertext]).toString("base64url");
}

export function decryptWithingsState(encoded: string): StoredWithingsState {
  const raw = Buffer.from(encoded.trim(), "base64url");
  if (raw.length <= 28) {
    throw new Error("Invalid encrypted Withings state.");
  }
  const iv = raw.subarray(0, 12);
  const authTag = raw.subarray(12, 28);
  const ciphertext = raw.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", deriveAesKey(), iv);
  decipher.setAuthTag(authTag);
  const json = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString("utf8");
  return JSON.parse(json) as StoredWithingsState;
}

export async function readWithingsState(): Promise<StoredWithingsState | null> {
  const rows = await readRows(SHEET_ID, STATE_RANGE);
  const cell = rows[0]?.[0]?.trim();
  if (!cell) return null;
  return decryptWithingsState(cell);
}

export async function writeWithingsState(
  state: StoredWithingsState,
): Promise<void> {
  await writeCell(SHEET_ID, STATE_RANGE, encryptWithingsState(state));
}

export async function exchangeWithingsCode(
  code: string,
): Promise<StoredWithingsState> {
  const { clientId, clientSecret } = getWithingsConfig();
  const res = await fetch(WITHINGS_TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      action: "requesttoken",
      grant_type: "authorization_code",
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: WITHINGS_REDIRECT_URI,
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Withings token endpoint HTTP ${res.status}`);
  }

  const data = (await res.json()) as WithingsApiEnvelope<WithingsTokenBody>;
  if (
    data.status !== 0 ||
    !data.body?.access_token ||
    !data.body?.refresh_token
  ) {
    throw new Error(
      `Withings code exchange failed (status ${data.status}): ${data.error ?? "unknown"}`,
    );
  }

  return {
    userid: String(data.body.userid),
    access_token: data.body.access_token,
    refresh_token: data.body.refresh_token,
    expires_at: Date.now() + Number(data.body.expires_in) * 1000,
    last_sync: 0,
  };
}

export async function ensureFreshWithingsState(
  state: StoredWithingsState,
): Promise<StoredWithingsState> {
  if (Date.now() < state.expires_at - TOKEN_REFRESH_SKEW_MS) {
    return state;
  }

  const { clientId, clientSecret } = getWithingsConfig();
  const res = await fetch(WITHINGS_TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      action: "requesttoken",
      grant_type: "refresh_token",
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: state.refresh_token,
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Withings token refresh HTTP ${res.status}`);
  }

  const data = (await res.json()) as WithingsApiEnvelope<WithingsTokenBody>;
  if (
    data.status !== 0 ||
    !data.body?.access_token ||
    !data.body?.refresh_token
  ) {
    throw new Error(
      `Withings token refresh failed (status ${data.status}): ${data.error ?? "unknown"}`,
    );
  }

  const nextState: StoredWithingsState = {
    userid: String(data.body.userid ?? state.userid),
    access_token: data.body.access_token,
    refresh_token: data.body.refresh_token,
    expires_at: Date.now() + Number(data.body.expires_in) * 1000,
    last_sync: state.last_sync,
  };

  // Persist the rotated refresh_token immediately so it is never lost.
  await writeWithingsState(nextState);
  return nextState;
}

export async function ensureWithingsWebhook(
  initialState?: StoredWithingsState,
): Promise<boolean> {
  const loaded = initialState ?? (await readWithingsState());
  if (!loaded) return false;
  const state = await ensureFreshWithingsState(loaded);

  const callbackurl = `${WITHINGS_WEBHOOK_URL}?token=${deriveWithingsToken("webhook")}`;
  const res = await fetch(WITHINGS_NOTIFY_URL, {
    method: "POST",
    headers: {
      authorization: `Bearer ${state.access_token}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      action: "subscribe",
      callbackurl,
      appli: "1",
      comment: "hecker.vc",
    }),
    cache: "no-store",
  });

  if (!res.ok) return false;
  const data = (await res.json()) as WithingsApiEnvelope<unknown>;
  if (data.status !== 0) {
    console.error(
      `Withings webhook subscribe returned status ${data.status}: ${data.error ?? "unknown"}`,
    );
    return false;
  }
  return true;
}

const berlinFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Berlin",
  hour12: false,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function parseNaiveInBerlinMs(cleaned: string): number | null {
  const naiveUtcMs = Date.parse(`${cleaned} UTC`);
  if (Number.isNaN(naiveUtcMs)) return null;
  const parts = Object.fromEntries(
    berlinFormatter
      .formatToParts(new Date(naiveUtcMs))
      .map((p) => [p.type, p.value]),
  );
  const hour = Number(parts.hour) === 24 ? 0 : Number(parts.hour);
  const shownAsUtcMs = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    hour,
    Number(parts.minute),
    Number(parts.second),
  );
  const offsetMs = shownAsUtcMs - naiveUtcMs;
  return naiveUtcMs - offsetMs;
}

interface ExistingMeasurementRef {
  isIso: boolean;
  exactMs: number | null;
  berlinCenterMs: number | null;
  naiveCenterMs: number | null;
  weight: number | null;
}

function parseExistingRowRef(row: string[]): ExistingMeasurementRef | null {
  const rawTs = (row[0] ?? "").trim();
  const rawWeight = (row[1] ?? "").trim();
  if (!rawTs) return null;

  const weightVal = parseWeightValue(rawWeight);
  const weight = Number.isNaN(weightVal) ? null : weightVal;
  const hasExplicitTz = /T\d{2}:\d{2}|Z$|[+-]\d{2}:?\d{2}$/i.test(rawTs);

  if (hasExplicitTz) {
    const ms = Date.parse(rawTs);
    if (Number.isNaN(ms)) return null;
    return {
      isIso: true,
      exactMs: ms,
      berlinCenterMs: null,
      naiveCenterMs: null,
      weight,
    };
  }

  // Legacy IFTTT row (e.g. "Date: December 19, 2026 at 09:42AM") has minute
  // precision with no seconds or timezone offset; center on :30s of that minute.
  const cleaned = normalizeWeightTimestamp(rawTs);
  const berlinMs = parseNaiveInBerlinMs(cleaned);
  const naiveUtcMs = Date.parse(`${cleaned} UTC`);
  return {
    isIso: false,
    exactMs: Number.isNaN(Date.parse(cleaned)) ? null : Date.parse(cleaned),
    berlinCenterMs: berlinMs !== null ? berlinMs + 30_000 : null,
    naiveCenterMs: Number.isNaN(naiveUtcMs) ? null : naiveUtcMs + 30_000,
    weight,
  };
}

function isDuplicateMeasurement(
  existing: ExistingMeasurementRef[],
  grpMs: number,
  weightKg: number,
): boolean {
  for (const ref of existing) {
    if (ref.isIso) {
      if (
        ref.exactMs !== null &&
        Math.abs(ref.exactMs - grpMs) <= DEDUPE_WINDOW_MS
      ) {
        return true;
      }
      continue;
    }

    if (
      ref.berlinCenterMs !== null &&
      Math.abs(ref.berlinCenterMs - grpMs) <= DEDUPE_WINDOW_MS
    ) {
      return true;
    }
    if (
      ref.naiveCenterMs !== null &&
      Math.abs(ref.naiveCenterMs - grpMs) <= DEDUPE_WINDOW_MS
    ) {
      return true;
    }
    // Timezone-agnostic check for legacy IFTTT rows if weighed while traveling:
    // within ±14h, minute-of-half-hour within ±90s, and matching weight.
    if (
      ref.naiveCenterMs !== null &&
      ref.weight !== null &&
      Math.abs(ref.naiveCenterMs - grpMs) <= 14 * 3_600_000 &&
      Math.abs(ref.weight - weightKg) <= 0.15
    ) {
      const halfHour = 30 * 60_000;
      const mod =
        (((ref.naiveCenterMs - grpMs) % halfHour) + halfHour) % halfHour;
      if (mod <= DEDUPE_WINDOW_MS || mod >= halfHour - DEDUPE_WINDOW_MS) {
        return true;
      }
    }
  }
  return false;
}

function formatMetric(value: number | undefined, decimals: number): string {
  if (value === undefined || !Number.isFinite(value)) return "";
  return Number(value.toFixed(decimals)).toString();
}

export async function syncWithingsMeasurements(options?: {
  startdate?: number;
  enddate?: number;
  state?: StoredWithingsState;
}): Promise<{ added: number; state: StoredWithingsState }> {
  const loaded = options?.state ?? (await readWithingsState());
  if (!loaded) {
    throw new Error("Withings account is not connected yet.");
  }

  const state = await ensureFreshWithingsState(loaded);
  const allGroups: WithingsMeasureGroup[] = [];
  let offset: number | undefined;

  for (let page = 0; page < 10; page++) {
    const params = new URLSearchParams({
      action: "getmeas",
      meastypes: "1,5,6,8",
      category: "1",
    });
    if (options?.startdate !== undefined) {
      params.set("startdate", String(Math.floor(options.startdate)));
    }
    if (options?.enddate !== undefined) {
      params.set("enddate", String(Math.floor(options.enddate)));
    }
    if (offset !== undefined) {
      params.set("offset", String(offset));
    }

    const res = await fetch(WITHINGS_MEASURE_URL, {
      method: "POST",
      headers: {
        authorization: `Bearer ${state.access_token}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: params,
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`Withings measure endpoint HTTP ${res.status}`);
    }

    const data = (await res.json()) as WithingsApiEnvelope<WithingsMeasureBody>;
    if (data.status !== 0) {
      throw new Error(
        `Withings getmeas failed (status ${data.status}): ${data.error ?? "unknown"}`,
      );
    }

    if (data.body?.measuregrps?.length) {
      allGroups.push(...data.body.measuregrps);
    }

    if (data.body?.more === 1 && data.body.offset) {
      offset = data.body.offset;
    } else {
      break;
    }
  }

  // Merge by grpid and sort oldest -> newest.
  const byGroupId = new Map<
    number,
    {
      date: number;
      weightKg?: number;
      fatMassKg?: number;
      fatRatioPct?: number;
      fatFreeMassKg?: number;
    }
  >();

  for (const grp of allGroups) {
    if (grp.category !== undefined && grp.category !== 1) continue;
    const current = byGroupId.get(grp.grpid) ?? { date: grp.date };
    for (const m of grp.measures ?? []) {
      const val = m.value * Math.pow(10, m.unit);
      if (m.type === 1) current.weightKg = val;
      else if (m.type === 8) current.fatMassKg = val;
      else if (m.type === 6) current.fatRatioPct = val;
      else if (m.type === 5) current.fatFreeMassKg = val;
    }
    byGroupId.set(grp.grpid, current);
  }

  const sortedGroups = [...byGroupId.values()]
    .filter(
      (g): g is typeof g & { weightKg: number } =>
        g.weightKg !== undefined &&
        Number.isFinite(g.weightKg) &&
        g.weightKg > 0,
    )
    .sort((a, b) => a.date - b.date);

  const existingRows = await readRows(SHEET_ID, MEASUREMENTS_READ_RANGE);
  const existingRefs = existingRows
    .map(parseExistingRowRef)
    .filter((r): r is ExistingMeasurementRef => r !== null);

  const rowsToAppend: string[][] = [];
  for (const grp of sortedGroups) {
    const grpMs = grp.date * 1000;
    if (isDuplicateMeasurement(existingRefs, grpMs, grp.weightKg)) continue;

    const isoTimestamp = new Date(grpMs).toISOString();
    rowsToAppend.push([
      isoTimestamp,
      formatMetric(grp.weightKg, 2),
      formatMetric(grp.fatMassKg, 2),
      formatMetric(grp.fatRatioPct, 2),
      formatMetric(grp.fatFreeMassKg, 3),
    ]);

    existingRefs.push({
      isIso: true,
      exactMs: grpMs,
      berlinCenterMs: null,
      naiveCenterMs: null,
      weight: grp.weightKg,
    });
  }

  if (rowsToAppend.length > 0) {
    await appendRows(SHEET_ID, MEASUREMENTS_APPEND_RANGE, rowsToAppend);
  }

  const updatedState: StoredWithingsState = {
    ...state,
    last_sync: Date.now(),
  };
  await writeWithingsState(updatedState);

  return { added: rowsToAppend.length, state: updatedState };
}
