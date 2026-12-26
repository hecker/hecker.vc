import { google } from "googleapis";
import { getCredentialsFromEnv } from "./google-sheets";

// File: https://docs.google.com/spreadsheets/d/12kHjNl0sjaZzCweM0pXahO8ij_wljivv3cnSMeypFaM/edit?gid=0#gid=0

interface Credentials {
  client_email: string;
  private_key: string;
}

export interface WeightEntry {
  timestamp: string;
  weight: number;
  fatMassPercent: string;
}

async function getSheets() {
  const credentialsJson: string = getCredentialsFromEnv();
  let credentials: Credentials;

  try {
    credentials = JSON.parse(credentialsJson);
  } catch (error) {
    console.error("Error parsing service account credentials JSON:", error);
    throw error;
  }

  credentials.private_key = credentials.private_key.replace(/\\n/g, "\n");

  const auth = new google.auth.JWT({
    email: credentials.client_email,
    key: credentials.private_key,
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });

  return google.sheets({ version: "v4", auth });
}

async function fetchWeights(): Promise<WeightEntry[]> {
  const sheets = await getSheets();
  const spreadsheetId = "12kHjNl0sjaZzCweM0pXahO8ij_wljivv3cnSMeypFaM";

  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Measurements!A:D",
    });

    const rows = res.data.values;

    if (!rows || rows.length <= 1) {
      console.error("No data found in the sheet.");
      return [];
    }

    // Skip header row and process all entries
    return rows
      .slice(1)
      .map((row) => {
        const [timestamp, weightStr, , fatMassPercentStr] = row;
        const weight = parseFloat(weightStr.replace(/^Weight:\s*/, "").trim());
        const fatMassPercent = fatMassPercentStr
          .replace(/^Fat mass percent:\s*/, "")
          .trim();

        if (isNaN(weight)) {
          console.warn(`Invalid weight value found: ${weightStr}`);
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

// Caching happens via ISR on the pages that call this (`revalidate`),
// so no in-memory cache is needed here.
export async function getAllWeights(): Promise<WeightEntry[]> {
  return fetchWeights();
}
