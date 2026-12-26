/* Blog comments storage:
   - Production: Google Sheets ("Comments!A:G" on BLOG_COMMENTS_SHEET_ID or the
     shared hecker.vc spreadsheet).
   - Vercel Preview (when BLOG_COMMENTS_SHEET_ID is unset): /tmp JSON demo store
     seeded with sample comments so previews are interactive without writing to
     the production sheet.
   - Local development: gitignored .next/cache/blog-comments.local.json seeded
     with sample comments.
   Server only. */

import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag } from "next/cache";
import { SHEET_ID as HECKER_SHEET_ID } from "app/(navbar)/investments/access";
import { appendRow, readRows } from "lib/google-sheets";
import { posts } from "lib/posts";

export type CommentStatus = "approved" | "pending";

export type BlogComment = {
  id: string;
  slug: string;
  name: string;
  body: string;
  createdAt: string;
};

export type StoredComment = BlogComment & {
  status: CommentStatus;
  ipHash: string;
};

export const MAX_NAME_LENGTH = 60;
export const MAX_BODY_LENGTH = 1500;
export const MIN_SUBMIT_MS = 2000;

const SHEET_RANGE = "Comments!A:G";
const PREVIEW_STORE_PATH = "/tmp/blog-comments.preview.json";
const LOCAL_STORE_PATH = path.join(
  process.cwd(),
  ".next",
  "cache",
  "blog-comments.local.json",
);

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_COMMENTS = 4;

type StorageBackend =
  | { kind: "sheets"; sheetId: string }
  | { kind: "file"; filePath: string }
  | { kind: "disabled" };

function storageBackend(): StorageBackend {
  const explicitSheetId = process.env.BLOG_COMMENTS_SHEET_ID?.trim();
  if (explicitSheetId === "disabled") return { kind: "disabled" };
  if (explicitSheetId) return { kind: "sheets", sheetId: explicitSheetId };

  // Production on Vercel always uses Google Sheets, never sample comments.
  if (process.env.VERCEL_ENV === "production") {
    return process.env.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS?.trim()
      ? { kind: "sheets", sheetId: HECKER_SHEET_ID }
      : { kind: "disabled" };
  }

  // Interactive demo store on Vercel Preview deployments.
  if (process.env.VERCEL_ENV === "preview") {
    return { kind: "file", filePath: PREVIEW_STORE_PATH };
  }

  // Local development (and local demo builds).
  if (
    process.env.NODE_ENV !== "production" ||
    process.env.BLOG_COMMENTS_DEMO === "1"
  ) {
    return { kind: "file", filePath: LOCAL_STORE_PATH };
  }

  if (process.env.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS?.trim()) {
    return { kind: "sheets", sheetId: HECKER_SHEET_ID };
  }

  return { kind: "disabled" };
}

export function isCommentsEnabled(): boolean {
  return storageBackend().kind !== "disabled";
}

export function commentsTag(slug: string): string {
  return `blog-comments:${slug}`;
}

export function isValidPostSlug(slug: string): boolean {
  return posts.some((post) => post.slug === slug);
}

const SEED_COMMENTS: StoredComment[] = [
  {
    id: "seed-1",
    slug: "nobody-put-the-lid-down",
    name: "Lukas Weber",
    body: "I have that exact Mepal cup in grey on my desk right now. Every morning the top rolls half a turn toward my keyboard and leaves a ring of yoghurt on the table.",
    createdAt: "2026-12-25T14:18:00.000Z",
    status: "approved",
    ipHash: "seed",
  },
  {
    id: "seed-2",
    slug: "nobody-put-the-lid-down",
    name: "Hannah Brandt",
    body: "My parents still have a whole shelf of those 1982 Modular Mates in their pantry. Forty years of dishwashers and every flap still snaps shut.",
    createdAt: "2026-12-26T09:42:00.000Z",
    status: "approved",
    ipHash: "seed",
  },
  {
    id: "seed-3",
    slug: "nobody-put-the-lid-down",
    name: "Moritz",
    body: "The Wagenfeld quote hits hard for software too. Half of my week is filing down little rounded lids that nobody noticed because we only clicked through with test data.",
    createdAt: "2026-12-26T16:05:00.000Z",
    status: "approved",
    ipHash: "seed",
  },
];

async function readFileStore(
  filePath: string,
  fallbackExtra: BlogComment[] = [],
): Promise<StoredComment[]> {
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as { comments?: StoredComment[] };
    if (Array.isArray(parsed.comments)) return parsed.comments;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "ENOENT") {
      console.error(`Failed to read comments file (${filePath}):`, error);
    }
  }

  const byId = new Map<string, StoredComment>(
    SEED_COMMENTS.map((c) => [c.id, c]),
  );
  for (const extra of fallbackExtra) {
    if (!byId.has(extra.id)) {
      byId.set(extra.id, { ...extra, status: "approved", ipHash: "cached" });
    }
  }
  const seeded = [...byId.values()];

  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(
    filePath,
    JSON.stringify({ comments: seeded }, null, 2),
    "utf8",
  );
  return seeded;
}

async function appendFileStore(
  filePath: string,
  comment: StoredComment,
): Promise<void> {
  // On a cold serverless Preview instance where /tmp is empty, carry forward
  // any approved comments already held in the shared Runtime Cache.
  const cached =
    filePath === PREVIEW_STORE_PATH
      ? await getApprovedComments(comment.slug)
      : [];
  const comments = await readFileStore(filePath, cached);
  comments.push(comment);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify({ comments }, null, 2), "utf8");
}

function parseSheetRows(rows: string[][]): StoredComment[] {
  const out: StoredComment[] = [];
  for (const row of rows) {
    const [id, slug, name, body, createdAt, status, ipHash = ""] = row;
    if (!id || id === "id") continue;
    if (!slug || !name || !body || !createdAt) continue;
    out.push({
      id,
      slug,
      name,
      body,
      createdAt,
      status: status === "approved" ? "approved" : "pending",
      ipHash,
    });
  }
  return out;
}

async function readSheetComments(sheetId: string): Promise<StoredComment[]> {
  try {
    const rows = await readRows(sheetId, SHEET_RANGE);
    return parseSheetRows(rows);
  } catch (error) {
    // If the "Comments" tab does not exist yet, Google Sheets answers 400.
    if (error instanceof Error && error.message.includes("400")) {
      return [];
    }
    throw error;
  }
}

async function readAllStoredComments(): Promise<StoredComment[]> {
  const backend = storageBackend();
  if (backend.kind === "disabled") return [];
  if (backend.kind === "file") return readFileStore(backend.filePath);
  return readSheetComments(backend.sheetId);
}

async function appendStoredComment(comment: StoredComment): Promise<void> {
  const backend = storageBackend();
  if (backend.kind === "disabled") {
    throw new Error("Blog comments are not configured.");
  }
  if (backend.kind === "file") {
    await appendFileStore(backend.filePath, comment);
    return;
  }
  await appendRow(backend.sheetId, SHEET_RANGE, [
    comment.id,
    comment.slug,
    comment.name,
    comment.body,
    comment.createdAt,
    comment.status,
    comment.ipHash,
  ]);
}

export async function getApprovedComments(
  slug: string,
): Promise<BlogComment[]> {
  "use cache";
  cacheLife("metrics");
  cacheTag(commentsTag(slug));

  if (!isCommentsEnabled()) return [];

  try {
    const all = await readAllStoredComments();
    return all
      .filter((c) => c.slug === slug && c.status === "approved")
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      )
      .map(({ id, slug: postSlug, name, body, createdAt }) => ({
        id,
        slug: postSlug,
        name,
        body,
        createdAt,
      }));
  } catch (error) {
    console.error(`Failed to load comments for ${slug}:`, error);
    return [];
  }
}

export function hashIp(ip: string): string {
  const salt =
    process.env.BLOG_COMMENTS_IP_SALT ||
    process.env.GOOGLE_OAUTH_CLIENT_SECRET ||
    "hecker.vc-blog-comments-v1";
  return createHash("sha256")
    .update(`${salt}:${ip}`)
    .digest("hex")
    .slice(0, 16);
}

export function containsLink(text: string): boolean {
  return /https?:\/\/|www\./i.test(text);
}

export function normalizeName(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeBody(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Per-isolate sliding window alongside the persisted ipHash check.
const recentByIp = new Map<string, number[]>();

export async function checkRateLimitAndSave(input: {
  slug: string;
  name: string;
  body: string;
  ipHash: string;
}): Promise<
  { ok: true; status: CommentStatus } | { ok: false; error: string }
> {
  const now = Date.now();
  const memHits = (recentByIp.get(input.ipHash) ?? []).filter(
    (ts) => now - ts < RATE_WINDOW_MS,
  );
  if (memHits.length >= RATE_MAX_COMMENTS) {
    return {
      ok: false,
      error: "Too many comments in a short time. Please wait a few minutes.",
    };
  }

  const existing = await readAllStoredComments();
  const recentStored = existing.filter(
    (c) =>
      c.ipHash === input.ipHash &&
      now - new Date(c.createdAt).getTime() < RATE_WINDOW_MS,
  );
  if (recentStored.length >= RATE_MAX_COMMENTS) {
    return {
      ok: false,
      error: "Too many comments in a short time. Please wait a few minutes.",
    };
  }
  if (
    recentStored.some(
      (c) =>
        c.slug === input.slug &&
        c.body.toLowerCase() === input.body.toLowerCase(),
    )
  ) {
    return {
      ok: false,
      error: "That comment was already posted.",
    };
  }

  const status: CommentStatus =
    containsLink(input.name) || containsLink(input.body)
      ? "pending"
      : "approved";

  const comment: StoredComment = {
    id: randomUUID(),
    slug: input.slug,
    name: input.name,
    body: input.body,
    createdAt: new Date(now).toISOString(),
    status,
    ipHash: input.ipHash,
  };

  await appendStoredComment(comment);
  recentByIp.set(input.ipHash, [...memHits, now]);

  return { ok: true, status };
}
