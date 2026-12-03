// Chainweave: everything the player sees, drawn on one canvas. The layout is a
// fixed 1280x720 stage scaled to the window, so a screenshot always frames the
// same game. hitRegions() names the buttons input.js needs to click.
import { GRID, MAX_STRIKES, MIN_WORD, ROUND_SECONDS, TARGET_SCORE } from './config.js';
import { PHASE_OVER, PHASE_PLAY, PHASE_TITLE } from './rules.js';
import { cellsWithLetter, neighbours } from './grid.js';

const W = 1280;
const H = 720;
const BOARD_X = 150;
const BOARD_Y = 150;
const CELL = 96;
const GAP = 10;

const INK = '#2b2118';
const CREAM = '#fdf6e3';
const TEAL = '#0f5257';
const TEAL_DARK = '#0a3a3e';
const GOLD = '#e9a319';
const GOOD = '#2e7d32';
const BAD = '#b3261e';
const TILE = '#fff8e1';
const TILE_EDGE = '#d9c48a';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Board cell centre for cell `index`, in stage coordinates. */
export function cellCentre(index) {
  const row = Math.floor(index / GRID);
  const col = index % GRID;
  return { x: BOARD_X + col * (CELL + GAP) + CELL / 2, y: BOARD_Y + row * (CELL + GAP) + CELL / 2 };
}

/** Which cell (if any) sits under stage point (x, y). */
export function cellAt(x, y) {
  for (let i = 0; i < GRID * GRID; i += 1) {
    const c = cellCentre(i);
    if (Math.abs(x - c.x) <= CELL / 2 && Math.abs(y - c.y) <= CELL / 2) return i;
  }
  return -1;
}

/** Buttons and clickable zones for the current screen, in stage coordinates. */
export function hitRegions(state) {
  if (state.phase === PHASE_TITLE) {
    return [{ id: 'start', x: 440, y: 590, w: 400, h: 64 }];
  }
  if (state.phase === PHASE_OVER) {
    return [{ id: 'again', x: 440, y: 560, w: 400, h: 64 }];
  }
  return [
    { id: 'submit', x: 830, y: 560, w: 160, h: 52 },
    { id: 'clear', x: 1000, y: 560, w: 150, h: 52 },
    { id: 'hint', x: 830, y: 170, w: 150, h: 44 },
    { id: 'help', x: 1000, y: 170, w: 150, h: 44 },
  ];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function button(ctx, region, label, accent, fontSize = 24) {
  ctx.fillStyle = accent ? GOLD : '#ffffff';
  roundRect(ctx, region.x, region.y, region.w, region.h, 12);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = `bold ${fontSize}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, region.x + region.w / 2, region.y + region.h / 2 + 1);
}

function topBar(ctx, state) {
  ctx.fillStyle = TEAL_DARK;
  ctx.fillRect(0, 0, W, 92);
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CHAINWEAVE', 40, 48);
  ctx.font = '22px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Score ${state.score} / ${TARGET_SCORE}`, 760, 38);
  ctx.fillText(`Chain ×${state.chain}`, 760, 68);
  // Timer bar.
  const frac = Math.max(0, state.timeLeft / ROUND_SECONDS);
  ctx.fillStyle = '#123f43';
  roundRect(ctx, 800, 30, 300, 32, 8);
  ctx.fill();
  ctx.fillStyle = frac > 0.25 ? GOLD : BAD;
  if (frac > 0) {
    roundRect(ctx, 800, 30, 300 * frac, 32, 8);
    ctx.fill();
  }
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.ceil(state.timeLeft)}s`, 950, 47);
  // Strikes.
  ctx.textAlign = 'left';
  ctx.font = '26px Georgia, serif';
  let marks = '';
  for (let i = 0; i < MAX_STRIKES; i += 1) marks += i < state.strikes ? '✕ ' : '○ ';
  ctx.fillStyle = state.strikes > 0 ? '#ff8a80' : CREAM;
  ctx.fillText(marks, 1130, 48);
}

function drawBoard(ctx, state, ui) {
  const need = state.lastLetter;
  const glow = need ? new Set(cellsWithLetter(state.board, need)) : null;
  const traced = new Set(ui.trace);
  const hinted = new Set(state.hintCells);
  for (let i = 0; i < GRID * GRID; i += 1) {
    const c = cellCentre(i);
    const x = c.x - CELL / 2;
    const y = c.y - CELL / 2;
    ctx.fillStyle = hinted.has(i) ? '#ffe082' : traced.has(i) ? GOLD : TILE;
    roundRect(ctx, x, y, CELL, CELL, 14);
    ctx.fill();
    ctx.lineWidth = glow && glow.has(i) ? 5 : 2;
    ctx.strokeStyle = glow && glow.has(i) ? GOOD : TILE_EDGE;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.board[i], c.x, c.y + 2);
    if (glow && glow.has(i)) {
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillStyle = GOOD;
      ctx.fillText('START', c.x, c.y + 30);
    }
  }
  // The traced path, drawn over the tiles.
  if (ui.trace.length > 1) {
    ctx.strokeStyle = '#7a4a00';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ui.trace.forEach((cell, i) => {
      const c = cellCentre(cell);
      if (i === 0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();
  }
}

function sidePanel(ctx, state, ui) {
  const x = 830;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, x, 230, 320, 310, 14);
  ctx.fill();
  ctx.strokeStyle = TILE_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Your word', x + 20, 268);
  ctx.font = 'bold 40px Georgia, serif';
  const word = ui.trace.map((i) => state.board[i]).join('');
  ctx.fillStyle = word.length > 0 ? INK : '#9a8a6a';
  ctx.fillText(word.length > 0 ? word : '— drag letters —', x + 20, 316);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = INK;
  const need = state.lastLetter;
  ctx.fillText(need ? `Must start with “${need}”` : 'First word: any start', x + 20, 352);
  ctx.fillText(`Words need ${MIN_WORD}+ letters`, x + 20, 382);
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Woven words', x + 20, 424);
  ctx.font = '20px Georgia, serif';
  if (state.played.length === 0) {
    ctx.fillStyle = '#9a8a6a';
    ctx.fillText('None yet — weave your first!', x + 20, 454);
  } else {
    state.played.slice(0, 4).forEach((entry, i) => {
      ctx.fillStyle = INK;
      ctx.fillText(`${entry.word}  +${entry.points}`, x + 20, 454 + i * 26);
    });
  }
  const regions = hitRegions(state);
  button(ctx, regions[0], 'Weave (Enter)', true, 20);
  button(ctx, regions[1], 'Clear (Esc)', false, 20);
  button(ctx, regions[2], `Hint (${state.hintsLeft})`, false, 20);
  button(ctx, regions[3], '? How to play', false, 20);
  // The message line under the board.
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = state.messageKind === 'bad' ? BAD : state.messageKind === 'good' ? GOOD : '#5d4a2a';
  const msg = state.message || 'Drag across touching letters to spell a word, then Weave it.';
  ctx.fillText(msg.slice(0, 90), 40, 690);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = TEAL;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = CREAM;
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('CHAINWEAVE', W / 2, 130);
  ctx.font = 'italic 28px Georgia, serif';
  ctx.fillText('Weave words. Chain them. Beat the clock.', W / 2, 178);
  // How-to-play panel.
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 240, 210, 800, 350, 18);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('How to play — 30 seconds to learn', 280, 258);
  ctx.font = '22px Georgia, serif';
  const lines = [
    '1.  Drag across touching letters (up, down, sideways, diagonal) to spell a word.',
    '2.  THE TWIST — every new word must start with the last letter of the',
    '      word you just wove. Green START tiles show where you may begin.',
    '3.  A woven word vanishes: its letters are used up and fresh ones fall in.',
    '4.  Longer words score more (length²), and every link in the chain adds +10.',
    `5.  Reach ${TARGET_SCORE} points in ${ROUND_SECONDS / 60} minutes to win. 3 bad guesses end the round.`,
    'Controls: mouse or touch to drag · Enter to weave · Esc to clear · H for a hint.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 280, 296 + i * 32));
  const regions = hitRegions(state);
  button(ctx, regions[0], '▶  Start weaving  (Enter)', true);
  if (state.best > 0) {
    ctx.fillStyle = CREAM;
    ctx.font = '22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Best score so far: ${state.best}`, W / 2, 690);
  }
}

function drawOver(ctx, state) {
  ctx.fillStyle = state.won ? '#1b5e20' : '#5d1a12';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = CREAM;
  ctx.textAlign = 'center';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.fillText(state.won ? 'You wove the loom!' : 'The loom wins…', W / 2, 180);
  ctx.font = '30px Georgia, serif';
  ctx.fillText(state.message, W / 2, 240);
  ctx.font = '26px Georgia, serif';
  const bestWord = state.played[0];
  ctx.fillText(`Final score: ${state.score}  ·  Target: ${TARGET_SCORE}  ·  Chain reached: ×${state.chain}`, W / 2, 320);
  ctx.fillText(`Words woven: ${state.usedWords.size}${bestWord ? `  ·  Last word: ${bestWord.word} (+${bestWord.points})` : ''}`, W / 2, 362);
  ctx.fillText(`Strikes: ${state.strikes}/${MAX_STRIKES}  ·  Time left: ${Math.ceil(state.timeLeft)}s`, W / 2, 404);
  ctx.font = '22px Georgia, serif';
  ctx.fillText(state.won
    ? 'A fresh board is dealt every round — can you beat your score?'
    : 'Tip: short words keep the chain alive; long words win it. Watch the green START tiles.', W / 2, 470);
  const regions = hitRegions(state);
  button(ctx, regions[0], '↻  Play again  (R)', true);
}

/** Draw the whole game for `state`, with the live drag in `ui.trace`. */
export function draw(ctx, state, ui, width, height) {
  const scale = Math.min(width / W, height / H);
  const ox = (width - W * scale) / 2;
  const oy = (height - H * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  ctx.fillStyle = '#0a3a3e';
  ctx.fillRect(-ox / scale, -oy / scale, width / scale, height / scale);
  if (state.phase === PHASE_TITLE) {
    drawTitle(ctx, state);
  } else if (state.phase === PHASE_OVER) {
    drawOver(ctx, state);
  } else {
    ctx.fillStyle = TEAL;
    ctx.fillRect(0, 0, W, H);
    topBar(ctx, state);
    drawBoard(ctx, state, ui);
    sidePanel(ctx, state, ui);
    if (ui.help) {
      ctx.fillStyle = 'rgba(10, 30, 32, 0.72)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, 290, 170, 700, 380, 18);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.fillText('How to play', 330, 220);
      ctx.font = '22px Georgia, serif';
      const lines = [
        'Drag across touching letters to spell a word of 3+ letters.',
        'Each new word must start with the last letter of the last word.',
        'Green START tiles show where you may begin.',
        'Woven words vanish; fresh letters fall in. Longer word = more points.',
        `Reach ${TARGET_SCORE} points in ${ROUND_SECONDS / 60} minutes. 3 bad guesses end the round.`,
        '',
        'Enter weaves · Esc clears · H hints · click ? to close this panel.',
      ];
      lines.forEach((line, i) => ctx.fillText(line, 330, 262 + i * 34));
    }
  }
}

export { neighbours };
