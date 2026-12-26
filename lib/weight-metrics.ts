import { cacheLife, cacheTag } from "next/cache";
import { readRows, SHEET_ID } from "./google-sheets";

// File: https://docs.google.com/spreadsheets/d/14DenqZXPU0nAnZHAOtyHbZY3oGpW9Sx2U54pA-METnI
const MEASUREMENTS_RANGE = "Measurements!A:D";
export const WEIGHTS_CACHE_TAG = "weights";

export interface WeightEntry {
  timestamp: string;
  weight: number;
  fatMassPercent: string;
}

export function normalizeWeightTimestamp(raw: string): string {
  return raw
    .replace(/^Date:\s*/i, "")
    .replace(/\s+at\s+/i, " ")
    .replace(/(\d)\s*(AM|PM)\b/i, "$1 $2")
    .trim();
}

export function parseWeightValue(raw: string): number {
  return parseFloat(
    raw
      .replace(/^Weight:\s*/i, "")
      .replace(/\s*kg$/i, "")
      .trim(),
  );
}

function parseFatMassPercent(raw: string): string {
  return raw
    .replace(/^Fat mass percent:\s*/i, "")
    .replace(/%$/, "")
    .trim();
}

async function fetchWeights(): Promise<WeightEntry[]> {
  try {
    const rows = await readRows(SHEET_ID, MEASUREMENTS_RANGE);

    if (rows.length === 0) {
      console.error("No data found in the sheet.");
      return [];
    }

    const dataRows = /^date$/i.test((rows[0]?.[0] ?? "").trim())
      ? rows.slice(1)
      : rows;

    if (dataRows.length === 0) {
      console.error("No data found in the sheet.");
      return [];
    }

    return dataRows
      .map((row) => {
        const [rawTimestamp = "", rawWeight = "", , rawFatPercent = ""] = row;
        if (!rawTimestamp.trim() && !rawWeight.trim()) return null;

        const timestamp = normalizeWeightTimestamp(rawTimestamp);
        const weight = parseWeightValue(rawWeight);
        const fatMassPercent = parseFatMassPercent(rawFatPercent);

        if (!timestamp || Number.isNaN(Date.parse(timestamp))) {
          console.warn(`Invalid timestamp value found: ${rawTimestamp}`);
          return null;
        }

        if (Number.isNaN(weight)) {
          console.warn(`Invalid weight value found: ${rawWeight}`);
          return null;
        }

        return {
          timestamp,
          weight,
          fatMassPercent,
        };
      })
      .filter((entry): entry is WeightEntry => entry !== null);
  } catch (error) {
    console.error("Error fetching weight data:", error);
    return [];
  }
}

export async function getAllWeights(): Promise<WeightEntry[]> {
  return fetchWeights();
}

// Single cache entry for weight data, shared by the home-page number and
// the /weight page stats. Sorted oldest -> newest, tagged for instant
// webhook/cron revalidation via revalidateTag("weights", "max").
export async function cachedWeights(): Promise<WeightEntry[]> {
  "use cache";
  cacheLife("metrics");
  cacheTag(WEIGHTS_CACHE_TAG);
  const weights = await getAllWeights();
  weights.sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  );
  return weights;
}
