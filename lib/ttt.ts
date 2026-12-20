/* Tic-tac-toe on a torus: the board wraps around, so besides the 8
   straight lines, the 4 diagonals that run off one edge and come back on
   the opposite one also count. Nobody says so; you find out when the
   opponent wins with one. The opponent plays these rules perfectly, but
   the player moves first and that side can always force a win. Only a
   win on a wrapped diagonal opens /investments. Shared by the client game
   and the server, which replays the moves before it shows the page. */

export const UNLOCK_COOKIE = "ttt";

export type Cell = "X" | "O" | null;
export type Board = Cell[];

export const STRAIGHT_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export const WRAPPED_LINES = [
  [1, 5, 6],
  [2, 3, 7],
  [0, 5, 7],
  [1, 3, 8],
];

const ALL_LINES = [...STRAIGHT_LINES, ...WRAPPED_LINES];

// Among equally good moves the opponent takes the first in this order,
// so a game is fully determined by the player's moves.
const PREFERENCE = [4, 0, 2, 6, 8, 1, 3, 5, 7];

function lineOf(board: Board, lines: number[][], who: Cell) {
  return lines.find((l) => l.every((i) => board[i] === who)) ?? null;
}

// Positive is good for X. Faster wins and slower losses score higher.
function score(board: Board, turn: "X" | "O", depth: number): number {
  if (lineOf(board, ALL_LINES, "X")) return 100 - depth;
  if (lineOf(board, ALL_LINES, "O")) return depth - 100;
  if (board.every(Boolean)) return 0;
  const next = turn === "X" ? "O" : "X";
  let best = turn === "X" ? -Infinity : Infinity;
  for (const i of PREFERENCE) {
    if (board[i]) continue;
    board[i] = turn;
    const s = score(board, next, depth + 1);
    board[i] = null;
    best = turn === "X" ? Math.max(best, s) : Math.min(best, s);
  }
  return best;
}

export function opponentMove(board: Board): number {
  let best = -1;
  let bestScore = Infinity;
  for (const i of PREFERENCE) {
    if (board[i]) continue;
    board[i] = "O";
    const s = score(board, "X", 1);
    board[i] = null;
    if (s < bestScore) {
      best = i;
      bestScore = s;
    }
  }
  return best;
}

export type Outcome =
  | { kind: "playing" }
  | { kind: "draw" }
  | { kind: "lost"; line: number[] }
  // Won on a straight line: a win, but not the way in.
  | { kind: "straight"; line: number[] }
  | { kind: "won"; line: number[] };

export function outcome(board: Board): Outcome {
  const wrapped = lineOf(board, WRAPPED_LINES, "X");
  if (wrapped) return { kind: "won", line: wrapped };
  const straight = lineOf(board, STRAIGHT_LINES, "X");
  if (straight) return { kind: "straight", line: straight };
  const lost = lineOf(board, ALL_LINES, "O");
  if (lost) return { kind: "lost", line: lost };
  if (board.every(Boolean)) return { kind: "draw" };
  return { kind: "playing" };
}

/* Replays the player's moves against the opponent. Returns null if a
   move is illegal or comes after the game has ended. */
export function replay(moves: number[]) {
  const board: Board = Array(9).fill(null);
  for (const m of moves) {
    if (outcome(board).kind !== "playing") return null;
    if (!Number.isInteger(m) || m < 0 || m > 8 || board[m]) return null;
    board[m] = "X";
    if (outcome(board).kind !== "playing") break;
    board[opponentMove(board)] = "O";
  }
  return { board, outcome: outcome(board) };
}

export function isUnlockingGame(moves: number[]) {
  return replay(moves)?.outcome.kind === "won";
}
