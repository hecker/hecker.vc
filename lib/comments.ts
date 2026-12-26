/* Blog comments storage: Google Sheets in production when
   BLOG_COMMENTS_SHEET_ID is configured, and a gitignored local JSON file in
   development so comments can be tested without cloud credentials.
   Server only. */

import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag } from "next/cache";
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
  | { kind: "local" }
  | { kind: "disabled" };

function storageBackend(): StorageBackend {
  const sheetId = process.env.BLOG_COMMENTS_SHEET_ID?.trim();
  if (sheetId) return { kind: "sheets", sheetId };

  // Never serve local seed comments on production deployments.
  if (
    process.env.NODE_ENV !== "production" ||
    (process.env.BLOG_COMMENTS_DEMO === "1" &&
      process.env.VERCEL_ENV !== "production")
  ) {
    return { kind: "local" };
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

async function readLocalStore(): Promise<StoredComment[]> {
  try {
    const raw = await readFile(LOCAL_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as { comments?: StoredComment[] };
    if (Array.isArray(parsed.comments)) return parsed.comments;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "ENOENT") {
      console.error("Failed to read local comments store:", error);
    }
  }

  await mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await writeFile(
    LOCAL_STORE_PATH,
    JSON.stringify({ comments: SEED_COMMENTS }, null, 2),
    "utf8",
  );
  return [...SEED_COMMENTS];
}

async function appendLocalStore(comment: StoredComment): Promise<void> {
  const comments = await readLocalStore();
  comments.push(comment);
  await mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await writeFile(
    LOCAL_STORE_PATH,
    JSON.stringify({ comments }, null, 2),
    "utf8",
  );
}

function parseSheetRows(rows: string[][]): StoredComment[] {
  const out: StoredComment[] = [];
  for (const row of rows) {
    const [id, slug, name, body, createdAt, status, ipHash = ""] = row;
    if (!id || !slug || !name || !body || !createdAt) continue;
    if (id === "id" && slug === "slug") continue;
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

async function readAllStoredComments(): Promise<StoredComment[]> {
  const backend = storageBackend();
  if (backend.kind === "disabled") return [];
  if (backend.kind === "local") return readLocalStore();
  const rows = await readRows(backend.sheetId, SHEET_RANGE);
  return parseSheetRows(rows);
}

async function appendStoredComment(comment: StoredComment): Promise<void> {
  const backend = storageBackend();
  if (backend.kind === "disabled") {
    throw new Error("Blog comments are not configured.");
  }
  if (backend.kind === "local") {
    await appendLocalStore(comment);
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
