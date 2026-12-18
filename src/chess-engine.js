// Собствен прост шахматен противник (минимакс с алфа-бета).

const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
// малки бонуси за централизация (за бял; за черен огледално)
const CENTER = [0, 1, 2, 3, 3, 2, 1, 0]

function evaluate(chess) {
  let s = 0
  const b = chess.board()
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const p = b[r][f]
    if (!p) continue
    let v = VAL[p.type]
    if (p.type === "n" || p.type === "b") v += (CENTER[r] + CENTER[f]) * 4
    if (p.type === "p") v += (p.color === "w" ? 6 - r : r - 1) * (f > 1 && f < 6 ? 6 : 2)
    s += p.color === "w" ? v : -v
  }
  return s
}

function order(moves) {
  return moves.sort((a, b) => (b.captured ? VAL[b.captured] - VAL[b.piece] / 10 : 0) - (a.captured ? VAL[a.captured] - VAL[a.piece] / 10 : 0))
}

function search(chess, depth, alpha, beta, color) {
  if (chess.isCheckmate()) return -100000 - depth
  if (chess.isDraw() || chess.isStalemate()) return 0
  if (depth === 0) return color * evaluate(chess)
  let best = -Infinity
  for (const m of order(chess.moves({ verbose: true }))) {
    chess.move(m)
    const v = -search(chess, depth - 1, -beta, -alpha, -color)
    chess.undo()
    if (v > best) best = v
    if (v > alpha) alpha = v
    if (alpha >= beta) break
  }
  return best
}

export function bestMove(chess, depth) {
  const color = chess.turn() === "w" ? 1 : -1
  let best = null, bestV = -Infinity
  const moves = order(chess.moves({ verbose: true }))
  for (const m of moves) {
    chess.move(m)
    const v = -search(chess, depth - 1, -Infinity, Infinity, -color) + Math.random() * 6
    chess.undo()
    if (v > bestV) { bestV = v; best = m }
  }
  return best
}

