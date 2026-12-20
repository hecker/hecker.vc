"use server";

import { cookies } from "next/headers";
import { isUnlockingGame, UNLOCK_COOKIE } from "lib/ttt";
import { currentReader, logAccess } from "./access";

/* The cookie holds the winning moves, not a token: the page replays them
   on every visit, so no secret is needed and a forged cookie only works
   if it is a real win. */
export async function unlock(moves: number[]) {
  if (!Array.isArray(moves) || !isUnlockingGame(moves)) return false;
  (await cookies()).set(UNLOCK_COOKIE, moves.join(""), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/investments",
    maxAge: 60 * 60 * 24 * 365,
  });
  return true;
}

export async function logView() {
  const reader = await currentReader();
  if (reader) await logAccess("view", reader);
}
