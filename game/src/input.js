// Chainweave: mouse, touch and keyboard. Pointer drags spell words on the board;
// buttons and keys run the round. Coordinates are converted back into the fixed
// 1280x720 stage render.js draws, so clicks land where the player sees them.
import { cellAt, hitRegions } from './render.js';
import { GRID } from './config.js';
import { neighbours } from './grid.js';

const STAGE_W = 1280;
const STAGE_H = 720;

/** Convert a pointer event to stage coordinates for `canvas`. */
function toStage(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / STAGE_W, rect.height / STAGE_H);
  const ox = (rect.width - STAGE_W * scale) / 2;
  const oy = (rect.height - STAGE_H * scale) / 2;
  return {
    x: (event.clientX - rect.left - ox) / scale,
    y: (event.clientY - rect.top - oy) / scale,
  };
}

/**
 * Wire up input. `actions` is what the game does: start, submitTrace, clearTrace,
 * hint, toggleHelp, again. `getState`/`getUi` read the live game, so a shot scene
 * staged before input starts still answers clicks correctly.
 */
export function bindInput(canvas, actions, getState, getUi) {
  let dragging = false;

  function buttonAt(x, y) {
    for (const region of hitRegions(getState())) {
      if (x >= region.x && x <= region.x + region.w && y >= region.y && y <= region.y + region.h) return region.id;
    }
    return null;
  }

  function addCell(cell) {
    const ui = getUi();
    const state = getState();
    if (state.phase !== 'play' || ui.help) return;
    if (cell < 0 || cell >= GRID * GRID) return;
    const trace = ui.trace;
    if (trace.length === 0) {
      trace.push(cell);
      return;
    }
    const last = trace[trace.length - 1];
    if (cell === last) return;
    // Dragging back over the previous tile undoes the last letter.
    if (trace.length >= 2 && cell === trace[trace.length - 2]) {
      trace.pop();
      return;
    }
    if (trace.includes(cell)) return;
    if (!neighbours(last).includes(cell)) return;
    trace.push(cell);
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const { x, y } = toStage(canvas, event);
    const pressed = buttonAt(x, y);
    if (pressed) {
      if (pressed === 'start') actions.start();
      else if (pressed === 'again') actions.again();
      else if (pressed === 'submit') actions.submitTrace();
      else if (pressed === 'clear') actions.clearTrace();
      else if (pressed === 'hint') actions.hint();
      else if (pressed === 'help') actions.toggleHelp();
      return;
    }
    const cell = cellAt(x, y);
    if (cell >= 0) {
      dragging = true;
      getUi().trace = [];
      addCell(cell);
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const { x, y } = toStage(canvas, event);
    addCell(cellAt(x, y));
  });

  function endDrag() {
    dragging = false;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', endDrag);

  window.addEventListener('keydown', (event) => {
    const state = getState();
    if (event.key === 'Enter') {
      if (state.phase === 'title') actions.start();
      else if (state.phase === 'over') actions.again();
      else actions.submitTrace();
    } else if (event.key === 'Escape') {
      actions.clearTrace();
    } else if (event.key === 'r' || event.key === 'R') {
      if (state.phase === 'over') actions.again();
    } else if (event.key === 'h' || event.key === 'H') {
      if (state.phase === 'play') actions.hint();
    } else if (event.key === '?') {
      if (state.phase === 'play') actions.toggleHelp();
    }
  });
}
