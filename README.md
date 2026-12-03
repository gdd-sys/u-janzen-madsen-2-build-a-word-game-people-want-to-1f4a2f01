# Chainweave

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/gdd-sys/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/gdd-sys/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word game people want to play, built for the
[make.fun](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
bounty “Build a Word Game People Want to Play”.

## The game

**Chainweave** — weave words on a 5×5 letter loom, chained to each other:

1. Drag across touching letters (up, down, sideways, diagonal) to spell a word.
2. **The twist:** every new word must start with the **last letter** of the word
   you just wove. Green START tiles show where you may begin.
3. A woven word vanishes — its letters are used up and fresh ones fall in.
4. Longer words score more (length²), and every link in the chain adds +10.
5. Reach **200 points in 2 minutes** to win. Three bad guesses end the round.

Stuck? A hint (3 per round) highlights a word on the board — and if no word
starts with your chain letter, the chain resets instead of stranding you. If
the board holds no word at all, the loom re-threads itself with fresh letters,
so a round can never dead-end.

## Play it

Serve `game/` with any static server and open `index.html` — no build step,
no network, keyboard and mouse:

```sh
node serve.ts   # then open http://localhost:8080
```

Controls: mouse or touch to drag · **Enter** to weave · **Esc** to clear ·
**H** for a hint · **?** for the how-to-play panel · **R** to play again.

## Layout

| File | Job |
|---|---|
| `game/index.html` | The page: canvas, status line, nothing else |
| `game/src/main.js` | Wiring: state, clock, input actions, `?shot=` scenes |
| `game/src/rules.js` | The rules of a round: scoring, chain, strikes, win/lose |
| `game/src/grid.js` | The board: dealing, word search, gravity refill |
| `game/src/words.js` | The word list (~900 common words) and prefix index |
| `game/src/render.js` | Everything drawn on the canvas, incl. hit regions |
| `game/src/input.js` | Mouse/touch drag and keyboard |
| `game/src/shots.js` | The three screenshot scenes (real play, seeded) |
| `game/src/config.js` | The numbers that tune a round |
| `game/src/random.js` | Seeded random, so one seed deals one board |
| `main.ts` | Hands `game/` + `screenshots/` in as the entry dossier |
| `shots.json` | How each screenshot in `screenshots/` was staged |

Screenshots are real renders of the game in Chromium, staged by the game's
own solver through `?shot=start|play|end&seed=1` (see `shots.json`).

## License

MIT — see LICENSE.
