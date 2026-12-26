"use server";

import { headers } from "next/headers";
import { updateTag } from "next/cache";
import {
  MAX_BODY_LENGTH,
  MAX_NAME_LENGTH,
  MIN_SUBMIT_MS,
  checkRateLimitAndSave,
  commentsTag,
  hashIp,
  isCommentsEnabled,
  isValidPostSlug,
  normalizeBody,
  normalizeName,
  type CommentStatus,
} from "lib/comments";

export type SubmitCommentResult =
  { ok: true; status: CommentStatus } | { ok: false; error: string };

export async function submitComment(input: {
  slug: string;
  name: string;
  body: string;
  website: string;
  elapsedMs: number;
}): Promise<SubmitCommentResult> {
  if (!isCommentsEnabled()) {
    return { ok: false, error: "Comments are not available right now." };
  }

  if (
    !input ||
    typeof input.slug !== "string" ||
    !isValidPostSlug(input.slug)
  ) {
    return { ok: false, error: "Unknown post." };
  }

  // Honeypot filled by automated bots: pretend it worked without storing.
  if (typeof input.website === "string" && input.website.trim().length > 0) {
    return { ok: true, status: "approved" };
  }

  if (
    typeof input.elapsedMs !== "number" ||
    !Number.isFinite(input.elapsedMs) ||
    input.elapsedMs < MIN_SUBMIT_MS
  ) {
    return { ok: false, error: "Give it a moment and try again." };
  }

  const name = normalizeName(typeof input.name === "string" ? input.name : "");
  const body = normalizeBody(typeof input.body === "string" ? input.body : "");

  if (!name || !body) {
    return { ok: false, error: "Please enter your name and a comment." };
  }
  if (name.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: `Name must be ${MAX_NAME_LENGTH} characters or fewer.`,
    };
  }
  if (body.length > MAX_BODY_LENGTH) {
    return {
      ok: false,
      error: `Comment must be ${MAX_BODY_LENGTH} characters or fewer.`,
    };
  }

  const reqHeaders = await headers();
  const forwarded =
    reqHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    reqHeaders.get("x-real-ip")?.trim() ||
    "local";
  const ipHash = hashIp(forwarded);

  try {
    const result = await checkRateLimitAndSave({
      slug: input.slug,
      name,
      body,
      ipHash,
    });
    if (result.ok && result.status === "approved") {
      updateTag(commentsTag(input.slug));
    }
    return result;
  } catch (error) {
    console.error("Failed to save blog comment:", error);
    return {
      ok: false,
      error: "Could not save your comment right now. Please try again.",
    };
  }
}
