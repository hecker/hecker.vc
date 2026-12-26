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

export async function getPortfolio() {
  // Only for a real visit, never in a prerender or prefetch.
  await connection();
  const rows = await readRows(SHEET_ID, "Investments!A2:G");
  const sections = new Map<string, Holding[]>();
  for (const [section, name, href, logo, note, stage, year] of rows) {
    if (!section || !name) continue;
    const items = sections.get(section) ?? [];
    items.push({ name, href, logo, note, stage, year });
    sections.set(section, items);
  }
  return sections;
}
