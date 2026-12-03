// Chainweave: the screenshot scenes behind ?shot=start|play|end. Each one plays
// the real rules forward from a fresh board with the same solver the hint button
// uses, so every frame is what a real round looks like and one seed always gives
// the same frame.
import { MIN_WORD, TARGET_SCORE } from './config.js';
import { findWord } from './grid.js';
import { PHASE_OVER, PHASE_PLAY, rethread, submitWord, tick } from './rules.js';

/** Play one solver word on `state`; resets the chain when no word fits it. */
function playOneWord(state) {
  let path = findWord(state.board, state.lastLetter, MIN_WORD, state.usedWords);
  if (path.length === 0 && state.lastLetter !== null) {
    state.lastLetter = null;
    state.chain = 0;
    path = findWord(state.board, null, MIN_WORD, state.usedWords);
  }
  if (path.length === 0) {
    rethread(state);
    path = findWord(state.board, null, MIN_WORD, state.usedWords);
  }
  if (path.length === 0) return false;
  const word = path.map((i) => state.board[i]).join('');
  return submitWord(state, word, path);
}

/**
 * Set `state` to the named scene and return the drag trace to show over it
 * (a word half-spelled on the play scene, none elsewhere).
 */
export function stageShot(name, state) {
  state.phase = PHASE_PLAY;
  state.timeLeft = 96;
  if (name !== 'play' && name !== 'end') {
    state.phase = 'title';
    return { trace: [] };
  }
  if (name === 'play') {
    let played = 0;
    while (played < 4 && state.phase === PHASE_PLAY && playOneWord(state)) played += 1;
    state.timeLeft = 64;
    // Leave a word half-dragged, as a player mid-thought.
    const path = findWord(state.board, state.lastLetter, MIN_WORD);
    const trace = path.length >= 3 ? path.slice(0, 3) : path;
    return { trace };
  }
  // End scene: play to the win, then stop the clock on the victory screen.
  let guard = 0;
  while (state.phase === PHASE_PLAY && state.score < TARGET_SCORE && guard < 80) {
    if (!playOneWord(state)) break;
    guard += 1;
  }
  if (state.phase === PHASE_PLAY) {
    // The board ran dry of words: end on time instead of hanging.
    state.timeLeft = 0;
    tick(state, 0.01);
  } else {
    // A win that came fast still reads as a played round, not a fresh clock.
    state.timeLeft = 41;
  }
  return { trace: [] };
}

export { PHASE_OVER, PHASE_PLAY };
