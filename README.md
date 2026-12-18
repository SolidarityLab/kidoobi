# kidoobi.io

Static games site: Chess, Go, Backgammon, Solitaire.

- `src/` — game code (ES modules)
- `dist/` — the built site, served as-is from `/srv/kidoobi` on the server
- `npm ci && npm run build` rebuilds `dist/app.js`; commit `dist/` with every change

Deploy: the infra repo pins a commit of this repo in `nodes/l-euro-pilot/KIDOOBI_COMMIT`; the server copies `dist/` from that commit.

Games: chess, go, backgammon, solitaire, tic-tac-toe, PLO Sit & Go (play money, bots in src/plo-engine.js, worker src/plo-worker.js).

Libraries (all permissive): chess.js (BSD-2), cm-chessboard (MIT), tenuki (MIT), boardgame.io (MIT), lucide-static (ISC), Manrope (OFL), card faces generated with cards-lite (MIT), `npm run cards`.

Wave 1 games and data:
- Logic / Puzzles: Simon Tatham's Portable Puzzle Collection (MIT), prebuilt js+wasm in dist/puzzles/ (LICENCE.txt kept), own shell play.html.
- Pieces / Chess Puzzles: Lichess puzzle database (CC0), 1800 puzzles in dist/data/chess-puzzles.json.
- Quiz / Trivia: Open Trivia Database questions (CC BY-SA 4.0), kept as a separate data file dist/data/quiz.json with visible credit.
- Board / Ludo: own rules on boardgame.io (MIT).
- Racing / Night Racer: road engine adapted from javascript-racer by Jake Gordon (MIT). Its sprites (borrowed placeholder art) and music (project-only licence) are not used; all graphics are drawn in code.
