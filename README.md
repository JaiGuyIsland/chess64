# chess64

A free, chess.com-style chess site that runs **entirely in the browser**. There is no server, so it hosts for free on GitHub Pages and works offline once loaded.

## Features

**Play**
- Play against 8 bots (about 500 to 2800) with clocks, resign, draw offers, takebacks (unrated games) and **premoves**
- **Tournaments**: an 8-player knockout (Rookie Cup / Master Cup), with the other matches simulated from the bots' ratings
- **Chess960** (Fischer random) with random starting positions
- **Position editor** and **play from any position**, plus endgame drills and handicap presets
- Glicko-2 ratings per time control (bullet / blitz / rapid), stored in your browser

**Learn and improve**
- **Analysis**: Stockfish review of any game or PGN with an eval bar, eval graph, move classification, accuracy and opening names
- **Coach**: lists your biggest mistakes and lets you practice finding the better move
- **Puzzles**: about 1,800 rated Lichess puzzles with themes and hints, plus a **daily puzzle** and **Puzzle Rush**
- **Lessons**: interactive lessons on piece movement, checkmates, tactics, opening principles and endgames
- **Opening trainer**: 11 main lines, playable as either color

**Progress**
- 19 achievements, XP and levels, board themes, statistics (rating charts, results by opponent, color and opening), sounds and animations
- Right-click and drag on the board to **draw arrows**
- Installable as an app (PWA) and fully playable offline

## Deploy to GitHub Pages

The built site is committed in `docs/`.

1. Push this repo to GitHub.
2. Repo **Settings → Pages → Build and deployment → Deploy from a branch**.
3. Choose your branch and the **`/docs`** folder, then Save.
4. Your site appears at `https://<you>.github.io/<repo>/`.

If you change the source, run `pnpm build` and commit the updated `docs/` folder to redeploy.

## Develop

Requires Node 22+ and pnpm.

```bash
pnpm install
pnpm dev          # local dev server
pnpm check        # typecheck + tests + production build
```

The service worker (offline support) only runs in the production build: use `pnpm --filter @chess64/web preview` to try it.

### Layout

| Path | What it is |
| --- | --- |
| `apps/web` | The Vite + React app (pages, components, store, engine wrapper) |
| `packages/chess-core` | Rules helpers shared by the app: Glicko-2, move classification, puzzle logic, and a `ChessLike` interface covering both chess.js (standard) and chessops (Chess960) |
| `scripts/build-puzzles.mjs` | Builds the bundled puzzle set from a Lichess puzzle CSV |
| `docs/` | The built site that GitHub Pages serves |

To refresh the puzzle set: download a sample of `lichess_db_puzzle.csv` from <https://database.lichess.org/#puzzles> and run `node scripts/build-puzzles.mjs <csv> apps/web/src/lib/puzzles.json`.

## Notes

- All data (ratings, games, progress, tournament) lives in `localStorage`. Use **Profile → Download backup** to move it between devices.
- Bot ratings are approximate. The weaker bots mix engine moves with random ones.
- The bundled Stockfish is the small "lite" build, so the top bot plays below full-size Stockfish.
- Real-time multiplayer needs a server and isn't included.

## Credits and license

GPL-3.0-or-later, see `LICENSE`.

- Engine: [stockfish.js](https://github.com/nmrugg/stockfish.js) (Stockfish, GPL-3.0)
- Board: [Chessground](https://github.com/lichess-org/chessground) (GPL-3.0)
- Rules: [chess.js](https://github.com/jhlywa/chess.js) and [chessops](https://github.com/niklasf/chessops) (GPL-3.0)
- Puzzles: [Lichess puzzle database](https://database.lichess.org/#puzzles) (CC0)
