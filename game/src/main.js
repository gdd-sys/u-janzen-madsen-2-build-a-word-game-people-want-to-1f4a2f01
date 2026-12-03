// Chainweave: the wiring. Owns the round state, the animation loop and the
// ?shot= scenes, and hands input its actions. The clock only runs while a round
// is being played, never on a staged screenshot.
import { SEED_DEFAULT } from './config.js';
import { bindInput } from './input.js';
import { draw } from './render.js';
import { PHASE_OVER, PHASE_PLAY, PHASE_TITLE, newRound, submitWord, tick, useHint } from './rules.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || SEED_DEFAULT) || SEED_DEFAULT;
const shot = params.get('shot');

let state = newRound(seed);
let best = 0;
try {
  best = Number(window.localStorage.getItem('chainweave-best') || 0) || 0;
} catch {
  best = 0;
}
state.best = best;

const ui = { trace: [], help: false };

function saveBest() {
  try {
    window.localStorage.setItem('chainweave-best', String(state.best));
  } catch {
    // Private mode or no storage: the round still plays.
  }
}

function announce() {
  const phase = state.phase === PHASE_TITLE ? 'Title screen. Press Enter to start.'
    : state.phase === PHASE_OVER ? `${state.won ? 'You won' : 'Round over'}. Score ${state.score}. Press R to play again.`
    : `Score ${state.score} of 200. ${Math.ceil(state.timeLeft)} seconds left. Chain ${state.chain}. ${state.message}`;
  status.textContent = phase;
}

const actions = {
  start() {
    state = newRound(seed + Math.floor(Math.random() * 100000));
    state.best = best;
    ui.trace = [];
    ui.help = false;
    state.phase = PHASE_PLAY;
    announce();
  },
  again() {
    actions.start();
  },
  submitTrace() {
    if (state.phase !== PHASE_PLAY || ui.trace.length === 0) return;
    const word = ui.trace.map((i) => state.board[i]).join('');
    const path = [...ui.trace];
    ui.trace = [];
    submitWord(state, word, path);
    if (state.phase === PHASE_OVER) {
      best = Math.max(best, state.score);
      state.best = best;
      saveBest();
    }
    announce();
  },
  clearTrace() {
    ui.trace = [];
  },
  hint() {
    if (useHint(state)) announce();
  },
  toggleHelp() {
    ui.help = !ui.help;
  },
};

bindInput(canvas, actions, () => state, () => ui);

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

if (shot) {
  const staged = stageShot(shot, state);
  ui.trace = staged.trace;
  state.best = best;
  announce();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shot && state.phase === PHASE_PLAY) tick(state, dt);
  draw(ctx, state, ui, canvas.width, canvas.height);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook: the automated play-through reads the live round through this.
window.__chainweave = { get state() { return state; }, get ui() { return ui; }, actions };
