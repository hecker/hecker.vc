"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Page from "components/page";
import { WRAPPED_LINES, replay } from "lib/ttt";
import { unlock } from "./actions";

const isWrapped = (line: number[]) =>
  WRAPPED_LINES.some((l) => l.every((i) => line.includes(i)));

export default function Game() {
  const router = useRouter();
  const [moves, setMoves] = useState<number[]>([]);
  const [games, setGames] = useState(0);
  const [entering, startEntering] = useTransition();

  const { board, outcome } = replay(moves)!;
  const over = outcome.kind !== "playing";
  const line = "line" in outcome ? outcome.line : [];

  function play(i: number) {
    if (over || board[i] || entering) return;
    const next = [...moves, i];
    setMoves(next);
    const result = replay(next)!.outcome;
    if (result.kind !== "playing") setGames((g) => g + 1);
    if (result.kind === "won") {
      startEntering(async () => {
        if (await unlock(next)) router.refresh();
      });
    }
  }

  let status = "Win to come in. You start.";
  if (outcome.kind === "lost") {
    status = isWrapped(outcome.line)
      ? "I win. Look closely at that line."
      : "I win.";
  } else if (outcome.kind === "draw") status = "Draw.";
  else if (outcome.kind === "straight") status = "You win. But not like that.";
  else if (outcome.kind === "won") status = "That’s the way in.";

  return (
    <Page title="Private">
      <div className="space-y-para">
        <p
          key={status}
          className="text-neutral-800 dark:text-neutral-200"
          aria-live="polite"
        >
          {status}
        </p>

        <div
          role="grid"
          aria-label="Tic-tac-toe"
          className="grid w-fit grid-cols-3 gap-row select-none"
        >
          {board.map((cell, i) => (
            <button
              key={i}
              type="button"
              aria-label={cell ?? `Square ${i + 1}`}
              onClick={() => play(i)}
              disabled={over || !!cell}
              className={clsx(
                "size-20 sm:size-24 rounded-lg text-4xl transition-[background-color,opacity,scale] duration-150 ease-out",
                "bg-neutral-100 dark:bg-neutral-900",
                !over &&
                  !cell &&
                  "hover:bg-neutral-200 active:scale-[0.97] dark:hover:bg-neutral-800",
                line.includes(i) &&
                  (outcome.kind === "won"
                    ? "!bg-neutral-900 text-white dark:!bg-neutral-100 dark:text-neutral-900"
                    : "!bg-neutral-300 dark:!bg-neutral-700"),
                over && !line.includes(i) && "opacity-40",
              )}
            >
              {cell}
            </button>
          ))}
        </div>

        <div className="h-12 text-sm text-neutral-500">
          {over && outcome.kind !== "won" && (
            <button
              type="button"
              onClick={() => setMoves([])}
              className="underline underline-offset-2 decoration-neutral-400 dark:decoration-neutral-600 hover:text-neutral-800 dark:hover:text-neutral-200"
            >
              Again
            </button>
          )}
          {games >= 3 && outcome.kind !== "won" && (
            <p className="mt-row">This board has no edges.</p>
          )}
        </div>
      </div>
    </Page>
  );
}
