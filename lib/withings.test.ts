/* Runs the real sync and routes against an in-memory Withings and Google
   Sheets. All numbers are invented. */

import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { beforeEach, test } from "node:test";

const root = new URL("../", import.meta.url);
const source = (code: string) => ({
  url: `data:text/javascript,${encodeURIComponent(code)}`,
  shortCircuit: true,
});
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/cache") {
      return source(
        "export const cacheLife=()=>{},cacheTag=()=>{},revalidateTag=()=>{};",
      );
    }
    if (specifier === "next/server") {
      return source(
        "export const connection=async()=>{};export const NextResponse=Response;",
      );
    }
    if (/^lib\//.test(specifier)) {
      return next(new URL(`${specifier}.ts`, root).href, context);
    }
    if (
      /^\.\.?\/[\w/-]+$/.test(specifier) &&
      context.parentURL?.startsWith(new URL("lib/", root).href)
    ) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  },
});

process.env.WITHINGS_CLIENT_ID = "test-client";
process.env.WITHINGS_CLIENT_SECRET = "test-secret";
process.env.CRON_SECRET = "test-cron";
process.env.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS = JSON.stringify({
  client_email: "test@example.com",
  private_key: generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  }).privateKey,
});

const withings = await import("./withings");
const { cachedWeights } = await import("./weight-metrics");
const cron = await import("../app/api/withings/cron/route");
const webhook = await import("../app/api/withings/webhook/route");

const HEADER = ["Date", "Weight", "Fat mass", "Fat ratio", "Fat free mass"];
const EXTRA_HEADER = [
  "Muscle mass (kg)",
  "Hydration (kg)",
  "Visceral fat",
  "Heart pulse (bpm)",
  "Bone mass (kg)",
];
const DATE = Math.floor(Date.now() / 1000) - 3600;
const ISO = new Date(DATE * 1000).toISOString();
const LEGACY = ["Date: March 3, 2020 at 08:15AM", "Weight: 111.1 kg"];
const BASE = [
  { type: 1, value: 111110, unit: -3 },
  { type: 8, value: 2222, unit: -2 },
  { type: 6, value: 20, unit: 0 },
  { type: 5, value: 88888, unit: -3 },
];
const EXTRAS = [
  { type: 76, value: 8642, unit: -2 },
  { type: 77, value: 6531, unit: -2 },
  { type: 170, value: 97, unit: -1 },
  { type: 11, value: 173, unit: 0 },
  { type: 88, value: 753, unit: -2 },
];
const BASE_ROW = [ISO, "111.11", "22.22", "20", "88.888"];
const EXTRA_ROW = ["86.42", "65.31", "9.7", "173", "7.53"];

interface Group {
  grpid: number;
  date: number;
  deviceid?: string;
  category?: number;
  measures: { type: number; value: number; unit: number }[];
}

let grid: string[][];
let columns: number;
let groups: Group[];
let stateCell: string;
let reads: string[];
let writes: string[];
let logs: string[];
let meastypes: string | null;
let failWrites: RegExp | null;

const json = (body: unknown, status = 200) => Response.json(body, { status });

function parseRange(range: string) {
  const match = /^Measurements!([A-Z])(\d*):([A-Z])(\d*)$/.exec(range);
  assert.ok(match, `unexpected range ${range}`);
  const column = (letter: string) => letter.charCodeAt(0) - 65;
  return {
    left: column(match[1]),
    right: column(match[3]),
    top: Number(match[2] || 1) - 1,
    bottom: match[4] ? Number(match[4]) : grid.length,
  };
}

function sheets(url: URL, init: RequestInit) {
  const path = decodeURIComponent(url.pathname).split("/").slice(4).join("/");
  const body = init.body ? JSON.parse(String(init.body)) : null;
  const write = init.method === "POST" || init.method === "PUT";

  if (path === "values/_Withings!A1") {
    if (write) stateCell = body.values[0][0];
    return json({ values: [[stateCell]] });
  }
  if (write && failWrites?.test(path)) return json({}, 500);
  if (path === "values:batchUpdate") {
    for (const { range, values } of body.data) {
      const { left, right, top } = parseRange(range);
      if (right >= columns) return json({}, 400);
      writes.push(range);
      (values[0] as (string | null)[]).forEach((value, i) => {
        grid[top] ??= [];
        if (value !== null) grid[top][left + i] = value;
      });
    }
    return json({});
  }
  if (path === "values/Measurements!A:E:append") {
    writes.push("append");
    grid.push(...body.values);
    return json({});
  }
  if (path.startsWith("values/")) {
    const range = path.slice("values/".length);
    reads.push(range);
    const { left, right, top, bottom } = parseRange(range);
    if (right >= columns) return json({}, 400);
    return json({
      values: grid
        .slice(top, bottom)
        .map((row) => Array.from(row.slice(left, right + 1), (c) => c ?? "")),
    });
  }
  if (url.pathname.endsWith(":batchUpdate")) {
    columns += body.requests[0].appendDimension.length;
    return json({});
  }
  return json({
    sheets: [
      {
        properties: {
          sheetId: 7,
          title: "Measurements",
          gridProperties: { columnCount: columns },
        },
      },
    ],
  });
}

globalThis.fetch = async (input, init = {}) => {
  const url = new URL(String(input));
  if (url.hostname === "sheets.googleapis.com") return sheets(url, init);
  if (url.href === "https://wbsapi.withings.net/measure") {
    meastypes = (init.body as URLSearchParams).get("meastypes");
    return json({ status: 0, body: { measuregrps: groups } });
  }
  if (url.href === "https://wbsapi.withings.net/notify") {
    return json({ status: 0 });
  }
  throw new Error(`Unexpected request to ${url.hostname}`);
};

for (const level of ["log", "info", "warn", "error"] as const) {
  console[level] = (...args: unknown[]) => void logs.push(args.join(" "));
}

const sync = () => withings.syncWithingsMeasurements();

beforeEach(() => {
  grid = [HEADER, LEGACY].map((row) => [...row]);
  columns = 26;
  groups = [{ grpid: 1, date: DATE, measures: [...BASE, ...EXTRAS] }];
  reads = [];
  writes = [];
  logs = [];
  meastypes = null;
  failWrites = null;
  stateCell = withings.encryptWithingsState({
    userid: "1",
    access_token: "test",
    refresh_token: "test",
    expires_at: Date.now() + 3_600_000,
    last_sync: 0,
  });
});

test("creates the header and appends the extra values in F:J", async () => {
  assert.equal((await sync()).added, 1);
  assert.equal(meastypes, "1,5,6,8,76,77,170,11,88");
  assert.deepEqual(grid, [
    [...HEADER, ...EXTRA_HEADER],
    LEGACY,
    [...BASE_ROW, ...EXTRA_ROW],
  ]);
});

test("leaves cells empty without a value and fills them once later", async () => {
  groups[0].measures = [...BASE, EXTRAS[0]];
  await sync();
  assert.deepEqual(grid[2], [...BASE_ROW, "86.42", "", "", "", ""]);

  groups[0].measures = [
    { type: 1, value: 99, unit: 0 },
    { type: 76, value: 1, unit: 0 },
    ...EXTRAS.slice(1),
  ];
  writes = [];
  assert.equal((await sync()).added, 0);
  assert.deepEqual(grid[2], [...BASE_ROW, ...EXTRA_ROW]);
  assert.deepEqual(writes, ["Measurements!F3:J3"]);

  writes = [];
  await sync();
  assert.deepEqual(writes, []);
});

test("fills a row from before this feature, never a legacy row", async () => {
  const legacy = [
    `Date: ${new Date(DATE * 1000).toLocaleString("en-US", {
      timeZone: "Europe/Berlin",
      dateStyle: "long",
      timeStyle: "short",
    })}`,
    "Weight: 111.11 kg",
  ];
  grid = [[...HEADER], legacy];
  assert.equal((await sync()).added, 0);
  assert.deepEqual(grid[1], legacy);

  grid = [[...HEADER], [...LEGACY], [...BASE_ROW]];
  assert.equal((await sync()).added, 0);
  assert.deepEqual(grid[2], [...BASE_ROW, ...EXTRA_ROW]);
});

test("takes a detached pulse from the scale, not from another device", async () => {
  const pulse = (grpid: number, deviceid: string, value: number) => ({
    grpid,
    deviceid,
    date: DATE + 20,
    measures: [{ type: 11, value, unit: 0 }],
  });
  groups = [
    pulse(1, "monitor", 199),
    { grpid: 2, date: DATE, deviceid: "scale", measures: BASE },
    pulse(3, "scale", 173),
  ];
  assert.equal((await sync()).added, 1);
  assert.deepEqual(grid[2], [...BASE_ROW, "", "", "", "173", ""]);
});

test("widens a narrow tab", async () => {
  columns = 5;
  await sync();
  assert.equal(columns, 10);
  assert.deepEqual(grid[2], [...BASE_ROW, ...EXTRA_ROW]);
});

test("still writes the weight when F:J is taken or not writable", async () => {
  grid[0][5] = "Notes";
  await sync();
  assert.deepEqual(grid, [[...HEADER, "Notes"], LEGACY, BASE_ROW]);

  grid = [[...HEADER]];
  failWrites = /batchUpdate$/;
  await sync();
  assert.deepEqual(grid, [HEADER, BASE_ROW]);
});

test("keeps the extra values out of the site, the API and the logs", async () => {
  const response = await cron.GET({
    nextUrl: new URL("https://example.com/api/withings/cron"),
    headers: new Headers({ authorization: "Bearer test-cron" }),
  } as never);
  assert.deepEqual(await response.json(), { ok: true, added: 1 });
  assert.deepEqual(grid[2], [...BASE_ROW, ...EXTRA_ROW]);

  const url = new URL("https://example.com/api/withings/webhook");
  url.searchParams.set("token", withings.deriveWithingsToken("webhook"));
  grid.pop();
  const pushed = await webhook.POST({
    nextUrl: url,
    text: async () => `userid=1&appli=1&startdate=${DATE}&enddate=${DATE}`,
  } as never);
  assert.equal(await pushed.text(), "ok");
  assert.deepEqual(grid[2], [...BASE_ROW, ...EXTRA_ROW]);

  reads = [];
  const weights = await cachedWeights();
  assert.deepEqual(reads, ["Measurements!A:D"]);
  assert.deepEqual(weights.at(-1), {
    timestamp: ISO,
    weight: 111.11,
    fatMassPercent: "20",
  });
  assert.deepEqual(logs, []);
});

test("only the sync routes can reach the extra columns", () => {
  const files = globSync("{app,components,lib}/**/*.{ts,tsx}", {
    cwd: root,
  }).filter((file) => !file.endsWith(".test.ts"));
  const using = (pattern: RegExp) =>
    files
      .filter((file) => pattern.test(readFileSync(new URL(file, root), "utf8")))
      .sort();

  assert.deepEqual(using(/Measurements!/), [
    "lib/weight-metrics.ts",
    "lib/withings.ts",
  ]);
  assert.deepEqual(using(/from "(lib|\.|@\/lib)\/withings"/), [
    "app/api/withings/callback/route.ts",
    "app/api/withings/connect/route.ts",
    "app/api/withings/cron/route.ts",
    "app/api/withings/webhook/route.ts",
  ]);
});
