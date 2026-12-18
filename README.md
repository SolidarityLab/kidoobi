# kidoobi.io

Static games site: Chess, Go, Backgammon, Solitaire.

- `src/` — game code (ES modules)
- `dist/` — the built site, served as-is from `/srv/kidoobi` on the server
- `npm ci && npm run build` rebuilds `dist/app.js`; commit `dist/` with every change

Deploy: the infra repo pins a commit of this repo in `nodes/l-euro-pilot/KIDOOBI_COMMIT`; the server copies `dist/` from that commit.

Games: chess, go, backgammon, solitaire, tic-tac-toe, PLO Sit & Go (play money, bots in src/plo-engine.js, worker src/plo-worker.js).

Libraries (all permissive): chess.js (BSD-2), cm-chessboard (MIT), tenuki (MIT), boardgame.io (MIT), lucide-static (ISC), Manrope (OFL), card faces generated with cards-lite (MIT), `npm run cards`.
