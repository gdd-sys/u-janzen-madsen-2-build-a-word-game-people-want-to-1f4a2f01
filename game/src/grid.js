// Chainweave: the letter board. It deals letters, finds words on the board, and
// refills the holes a played word leaves.
import { GRID } from './config.js';
import { PREFIXES, WORDS } from './words.js';
import { mulberry32, pick } from './random.js';

// Vowels are drawn more often than a flat alphabet would, so boards stay wordy.
const LETTER_BAG = 'AAAAAAABBCCDDDDEEEEEEEEEEFFGGGHHIIIIIIIJKLLLLMMNNNNNNOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';
export { LETTER_BAG };

/** Deal a fresh board from `seed`, re-dealing until it holds at least one word. */
export function dealBoard(seed) {
  let board;
  let attempt = 0;
  do {
    const rand = mulberry32(seed + attempt * 7919);
    board = [];
    for (let i = 0; i < GRID * GRID; i += 1) board.push(pick(rand, LETTER_BAG));
    attempt += 1;
  } while (findWord(board, null, 3).length === 0 && attempt < 200);
  return { letters: board, rand: mulberry32(seed + 99991) };
}

/** The 8 neighbours (up/down/left/right/diagonal) of cell `index`. */
export function neighbours(index) {
  const row = Math.floor(index / GRID);
  const col = index % GRID;
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (r >= 0 && r < GRID && c >= 0 && c < GRID) out.push(r * GRID + c);
    }
  }
  return out;
}

/**
 * Find one playable word on `board` as a list of cell indexes. `startLetter` (or
 * null for any start) is the chain rule: the word must begin with that letter.
 * Words in `exclude` (already woven this round) are never returned. Prefers
 * longer words, then earlier cells, so the autopilot plays sensibly.
 */
export function findWord(board, startLetter, minLen, exclude = null) {
  let best = [];
  const used = new Array(board.length).fill(false);
  const path = [];
  const letters = [];
  function dfs() {
    const word = letters.join('').toLowerCase();
    if (path.length >= minLen && WORDS.has(word) && !(exclude && exclude.has(word)) && path.length > best.length) {
      best = [...path];
      if (best.length >= 7) return true;
    }
    if (path.length >= 7) return false;
    if (word.length > 0 && !PREFIXES.has(word) && !WORDS.has(word)) return false;
    for (const next of neighbours(path[path.length - 1])) {
      if (used[next]) continue;
      used[next] = true;
      path.push(next);
      letters.push(board[next]);
      if (dfs()) return true;
      path.pop();
      letters.pop();
      used[next] = false;
    }
    return false;
  }
  const starts = [];
  for (let i = 0; i < board.length; i += 1) {
    if (startLetter === null || board[i] === startLetter) starts.push(i);
  }
  for (const start of starts) {
    used[start] = true;
    path.push(start);
    letters.push(board[start]);
    dfs();
    path.pop();
    letters.pop();
    used[start] = false;
    if (best.length >= 7) break;
  }
  return best;
}

/** Remove the cells of `path` from the board, then let letters fall and refill. */
export function consume(board, path, rand) {
  const taken = new Set(path);
  const next = [...board];
  for (let col = 0; col < GRID; col += 1) {
    let write = GRID - 1;
    for (let row = GRID - 1; row >= 0; row -= 1) {
      const i = row * GRID + col;
      if (!taken.has(i)) {
        next[write * GRID + col] = board[i];
        write -= 1;
      }
    }
    for (let row = write; row >= 0; row -= 1) {
      next[row * GRID + col] = pick(rand, LETTER_BAG);
    }
  }
  return next;
}

/** All cells whose letter equals `letter`, for highlighting chain starts. */
export function cellsWithLetter(board, letter) {
  const out = [];
  for (let i = 0; i < board.length; i += 1) if (board[i] === letter) out.push(i);
  return out;
}
