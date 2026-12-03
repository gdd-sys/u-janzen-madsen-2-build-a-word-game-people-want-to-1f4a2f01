// Chainweave: the rules of one round. Pure state, no drawing, no input: a word
// goes in, points, strikes and the end of the round come out.
import { CHAIN_BONUS, GRID, HINTS, MAX_STRIKES, MIN_WORD, ROUND_SECONDS, SEED_DEFAULT, TARGET_SCORE } from './config.js';
import { LETTER_BAG, consume, dealBoard, findWord } from './grid.js';
import { pick } from './random.js';
import { isWord } from './words.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_OVER = 'over';

/** A fresh round, dealt from `seed`. */
export function newRound(seed = SEED_DEFAULT) {
  const dealt = dealBoard(seed);
  return {
    phase: PHASE_TITLE,
    board: dealt.letters,
    rand: dealt.rand,
    seed,
    score: 0,
    chain: 0, // links in the current chain; the next word must start with lastLetter
    lastLetter: null,
    strikes: 0,
    hintsLeft: HINTS,
    timeLeft: ROUND_SECONDS,
    played: [], // { word, points } newest first, for the word log
    usedWords: new Set(),
    message: '',
    messageKind: 'info', // info | good | bad
    won: false,
    hintCells: [],
    best: 0,
  };
}

/** Points for a word of `len` letters at chain length `chain`. */
export function pointsFor(len, chain) {
  return len * len + CHAIN_BONUS * chain;
}

/**
 * Try to play `word` spelled on `path` (cell indexes). Returns true when the word
 * counted. Otherwise records a strike and a message saying why it did not.
 */
export function submitWord(state, word, path) {
  const w = word.toLowerCase();
  const fail = (message) => {
    state.strikes += 1;
    state.message = message;
    state.messageKind = 'bad';
    if (state.strikes >= MAX_STRIKES) endRound(state, false);
    return false;
  };
  if (state.phase !== PHASE_PLAY) return false;
  if (w.length < MIN_WORD) return fail(`Too short — words need ${MIN_WORD}+ letters. Strike ${state.strikes + 1}/${MAX_STRIKES}.`);
  if (state.lastLetter !== null && w[0] !== state.lastLetter.toLowerCase()) {
    return fail(`Chain broken — the word must start with “${state.lastLetter}”. Strike ${state.strikes + 1}/${MAX_STRIKES}.`);
  }
  if (state.usedWords.has(w)) return fail(`“${w.toUpperCase()}” was already woven. Strike ${state.strikes + 1}/${MAX_STRIKES}.`);
  if (!isWord(w, MIN_WORD)) return fail(`“${w.toUpperCase()}” is not in the word list. Strike ${state.strikes + 1}/${MAX_STRIKES}.`);
  const points = pointsFor(w.length, state.chain);
  state.score += points;
  state.chain += 1;
  state.lastLetter = w[w.length - 1].toUpperCase();
  state.usedWords.add(w);
  state.played.unshift({ word: w.toUpperCase(), points });
  if (state.played.length > 6) state.played.pop();
  state.board = consume(state.board, path, state.rand);
  state.hintCells = [];
  state.message = `+${points} — “${w.toUpperCase()}” woven! Chain ×${state.chain}. Next word starts with “${state.lastLetter}”.`;
  state.messageKind = 'good';
  if (state.score >= TARGET_SCORE) endRound(state, true);
  return true;
}

/** Spend one hint: highlight a word the board holds right now. */
export function useHint(state) {
  if (state.phase !== PHASE_PLAY || state.hintsLeft <= 0) return false;
  state.hintsLeft -= 1;
  const start = state.lastLetter;
  let path = findWord(state.board, start, MIN_WORD, state.usedWords);
  if (path.length === 0 && start !== null) {
    // No word starts with the chain letter: the chain resets instead of stranding.
    state.lastLetter = null;
    state.chain = 0;
    path = findWord(state.board, null, MIN_WORD, state.usedWords);
    state.message = 'No word starts with that letter — chain reset, any word goes!';
    state.messageKind = 'info';
  }
  if (path.length === 0) {
    // No word anywhere: re-thread the whole board so the round never dead-ends.
    rethread(state);
    path = findWord(state.board, null, MIN_WORD, state.usedWords);
    state.message = 'No word on the board — the loom re-threaded fresh letters!';
    state.messageKind = 'info';
  }
  if (path.length === 0) return false;
  state.hintCells = path;
  if (state.messageKind !== 'info') {
    state.message = `Hint: a ${path.length}-letter word starts here — follow the glow.`;
    state.messageKind = 'info';
  }
  return true;
}

/** Deal fresh letters across the whole board (keeps score, resets the chain). */
export function rethread(state) {
  let board = state.board;
  let tries = 0;
  do {
    board = board.map(() => pick(state.rand, LETTER_BAG));
    tries += 1;
  } while (findWord(board, null, MIN_WORD).length === 0 && tries < 50);
  state.board = board;
  state.lastLetter = null;
  state.chain = 0;
  state.hintCells = [];
}

/** Tick the clock by `dt` seconds; time out ends the round. */
export function tick(state, dt) {
  if (state.phase !== PHASE_PLAY) return;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endRound(state, state.score >= TARGET_SCORE);
  }
}

function endRound(state, won) {
  state.phase = PHASE_OVER;
  state.won = won;
  state.best = Math.max(state.best, state.score);
  state.message = won
    ? `You wove ${TARGET_SCORE} points — the loom is yours!`
    : `Time or strikes ran out at ${state.score} points — the loom wins this round.`;
  state.messageKind = won ? 'good' : 'bad';
}

/** The letter the next word must start with, or null for a free start. */
export function needLetter(state) {
  return state.lastLetter;
}

export { GRID, MAX_STRIKES, MIN_WORD, ROUND_SECONDS, TARGET_SCORE };
