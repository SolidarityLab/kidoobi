// Изчисляването на хода на компютъра е в отделна нишка, за да не замръзват часовникът и премувът.
import { Chess } from "chess.js"
import { bestMove } from "./chess-engine.js"
onmessage = e => {
  const { id, fen, depth } = e.data
  const m = bestMove(new Chess(fen), depth)
  postMessage({ id, move: m && { from: m.from, to: m.to, promotion: m.promotion } })
}
