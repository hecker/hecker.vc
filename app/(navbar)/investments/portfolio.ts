/* The list lives in the "Investments" tab of the access-log sheet, not in
   this public repo. Columns: section, name, url, logo (image URL or data
   URI), note, stage, year. Server only; read after the visitor is in. */

import { connection } from "next/server";
import { readRows } from "lib/google-sheets";
import { SHEET_ID } from "./access";

export type Holding = {
  name: string;
  href: string;
  logo: string;
  note: string;
  stage: string;
  year: string;
};

/* Google takes 200 to 900 ms per read, so each server instance keeps the list
   in its own memory for a day; it changes about once a week. Not "use cache": that could store the
   list outside the server. Call it only after the access check. */
const MAX_AGE = 24 * 60 * 60 * 1000;
let cached: { at: number; sections: Map<string, Holding[]> } | undefined;

export async function getPortfolio() {
  // Only for a real visit, never in a prerender or prefetch.
  await connection();
  if (cached && Date.now() - cached.at < MAX_AGE) return cached.sections;

  const rows = await readRows(SHEET_ID, "Investments!A2:G");
  const sections = new Map<string, Holding[]>();
  for (const [section, name, href, logo, note, stage, year] of rows) {
    if (!section || !name) continue;
    const items = sections.get(section) ?? [];
    items.push({ name, href, logo, note, stage, year });
    sections.set(section, items);
  }
  cached = { at: Date.now(), sections };
  return sections;
}
