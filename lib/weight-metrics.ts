import { readRows, SHEET_ID } from "./google-sheets";

// File: https://docs.google.com/spreadsheets/d/14DenqZXPU0nAnZHAOtyHbZY3oGpW9Sx2U54pA-METnI
const MEASUREMENTS_RANGE = "Measurements!A:D";

export interface WeightEntry {
  timestamp: string;
  weight: number;
  fatMassPercent: string;
}

function normalizeTimestamp(raw: string): string {
  return raw
    .replace(/^Date:\s*/i, "")
    .replace(/\s+at\s+/i, " ")
    .replace(/(\d)\s*(AM|PM)\b/i, "$1 $2")
    .trim();
}

function parseWeight(raw: string): number {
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

        const timestamp = normalizeTimestamp(rawTimestamp);
        const weight = parseWeight(rawWeight);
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

// Caching happens via "use cache" (`cachedWeights` in `components/metrics.tsx`),
// so no in-memory cache is needed here.
export async function getAllWeights(): Promise<WeightEntry[]> {
  return fetchWeights();
}
