# kidoobi backend

Server side of kidoobi.io. First part: the **PLO board-tree DB** and a small JSON API over it.
No npm dependencies (Node ≥ 22.15, uses built-in zstd).

## Board-tree DB (`boardtree/`)

For PLO every flop is one of **1,755** classes under suit permutation (22,100 raw flops).
For each canonical flop the DB holds the full tree of the remaining board:
**1,176 turn+river runouts × 1,326 two-card pairs**. For each runout and pair it stores the
pair's rank among all pairs (0 = nuts on that runout, 255 = pair blocked by the board),
plus the list of distinct 5-card values per runout, so the exact hand value is recoverable.

A 4-card Omaha hand's value on a runout is the best of its 6 pair ranks, so exact equities,
the hand's "fan" (nut ladder, nut outs, pair-load entropy, redundancy) and any per-hand
tree are derived on the fly in about a millisecond. Per-hand trees are not stored.

| | |
|---|---|
| Files | `index.json` + `flops/<canonical flop>.kbt.zst` (format KBT1, see `boardtree/format.mjs`) |
| Size | 168 MB compressed (≈ 2.7 GB raw); 50–110 KB per flop, ≈ 1.5 MB decoded |
| Build | `npm run build-db` (4 workers, ≈ 14 min on 4 cores) |
| Check | `npm run verify`: DB equities equal brute-force `omaha()` enumeration (max diff 2e-16 over 200 random spots) |
| Release | GitHub release `boardtrees-v1` of this repository (`boardtrees-v1.tar`) |

Any real flop is mapped to its canonical flop by `canonical()` in `boardtree/canon.mjs`;
`BoardTreeDB` in `boardtree/lib.mjs` applies the same suit map to the hands.

## API (`server.mjs`, served at `https://kidoobi.io/api/`)

| Endpoint | Returns |
|---|---|
| `GET /api/health` | status |
| `GET /api/boardtree` | DB metadata |
| `GET /api/boardtree/canonical?flop=AsKd7h` | canonical flop and its file entry |
| `GET /api/boardtree/equity?flop=AsKd7h&hands=AhKhQs2d,7c7d5s4s[&turn=2c]` | exact all-in equity of 2–6 hands on the flop (or turn) |
| `GET /api/boardtree/fan?flop=AsKd7h&hand=QhJhTc9c` | the hand's fan over all runouts |
| `GET /api/boardtree/raw/7sKhAd` | the compressed tree file of a canonical flop, for analysis clients |

Run locally: `BOARDTREE_DIR=./db npm start`. In production it runs as the `kidoobi-api`
container on the CSDT node (see SolidarityLab/infra, `nodes/l-euro-pilot/`).
