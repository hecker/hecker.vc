/* A minimal Google Sheets client. The googleapis package takes hundreds of
   milliseconds to load on a cold start and swaps the key for an access token
   before the first call. Google also accepts a JWT signed with the service
   account's own key (https://google.aip.dev/auth/4111), so one request is
   enough. Server only. */

import { createSign } from "node:crypto";

const API = "https://sheets.googleapis.com/v4/spreadsheets";
const SCOPE = "https://www.googleapis.com/auth/spreadsheets";

// "hecker.vc" in Jan's Drive, shared with the service account as editor.
// Visible tabs: Measurements, Investments, Log, Comments (plus hidden _Withings).
export const SHEET_ID = "14DenqZXPU0nAnZHAOtyHbZY3oGpW9Sx2U54pA-METnI";

export function getCredentialsFromEnv(): string {
  const credentialsEnvVar = process.env.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS;

  if (!credentialsEnvVar) {
    throw new Error(
      "Service account credentials not found in environment variables.",
    );
  }

  let credentialsJson = credentialsEnvVar;

  if (credentialsJson.startsWith('"') && credentialsJson.endsWith('"')) {
    credentialsJson = credentialsJson.substring(1, credentialsJson.length - 1);
  }

  // dotenv in Next 16 expands \n inside double-quoted values to real
  // newlines, turning \\n into `\` + newline, which breaks JSON.parse.
  credentialsJson = credentialsJson.replace(/\\\r?\n/g, "\\n");

  return credentialsJson;
}

function bearer(scope: string) {
  const { client_email, private_key } = JSON.parse(getCredentialsFromEnv());
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const iat = Math.floor(Date.now() / 1000);
  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: client_email,
    sub: client_email,
    scope,
    iat,
    exp: iat + 3600,
  })}`;
  const signature = createSign("RSA-SHA256")
    .update(unsigned)
    .sign(private_key.replace(/\\n/g, "\n"), "base64url");
  return `Bearer ${unsigned}.${signature}`;
}

async function request(url: string, scope: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      authorization: bearer(scope),
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
    // Never let Next store a response: the sheets hold private data.
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google Sheets answered ${res.status}.`);
  return res.json();
}

export async function readRows(
  spreadsheetId: string,
  range: string,
): Promise<string[][]> {
  const url = `${API}/${spreadsheetId}/values/${encodeURIComponent(range)}`;
  const read = () => request(url, `${SCOPE}.readonly`);
  // One retry, as Google now and then answers a read with a 5xx.
  const data = await read().catch(read);
  return data.values ?? [];
}

export async function appendRows(
  spreadsheetId: string,
  range: string,
  rows: string[][],
) {
  if (rows.length === 0) return;
  const url = `${API}/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=RAW`;
  await request(url, SCOPE, {
    method: "POST",
    body: JSON.stringify({ values: rows }),
  });
}

export async function appendRow(
  spreadsheetId: string,
  range: string,
  row: string[],
) {
  await appendRows(spreadsheetId, range, [row]);
}

export async function writeCell(
  spreadsheetId: string,
  range: string,
  value: string,
) {
  const url = `${API}/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=RAW`;
  await request(url, SCOPE, {
    method: "PUT",
    body: JSON.stringify({ values: [[value]] }),
  });
}

// Several ranges in one request. Google skips a null, so that cell keeps its
// value.
export async function writeRanges(
  spreadsheetId: string,
  data: { range: string; values: (string | null)[][] }[],
) {
  if (data.length === 0) return;
  await request(`${API}/${spreadsheetId}/values:batchUpdate`, SCOPE, {
    method: "POST",
    body: JSON.stringify({ valueInputOption: "RAW", data }),
  });
}

// Google refuses ranges outside the grid, so a narrow tab has to grow first.
export async function ensureColumnCount(
  spreadsheetId: string,
  title: string,
  count: number,
) {
  const url = `${API}/${spreadsheetId}`;
  const { sheets } = await request(
    `${url}?fields=sheets.properties(sheetId,title,gridProperties.columnCount)`,
    `${SCOPE}.readonly`,
  );
  const tab = sheets?.find(
    (sheet: { properties: { title: string } }) =>
      sheet.properties.title === title,
  )?.properties;
  if (!tab) throw new Error(`Google Sheets has no tab ${title}.`);
  const missing = count - tab.gridProperties.columnCount;
  if (missing <= 0) return;
  await request(`${url}:batchUpdate`, SCOPE, {
    method: "POST",
    body: JSON.stringify({
      requests: [
        {
          appendDimension: {
            sheetId: tab.sheetId,
            dimension: "COLUMNS",
            length: missing,
          },
        },
      ],
    }),
  });
}
