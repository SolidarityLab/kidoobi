// PLO bots think here, off the main thread: state in, decision out.
import { botDecide, equity } from "./plo-engine.js"
import { botDecide1 } from "./plo-bot1.js"
// Easy keeps the simple v0 bots; Normal and Hard use v1.
const decide = s => s.difficulty === "easy" ? botDecide(s) : botDecide1(s)

self.onmessage = e => {
  const { id, kind, s, hole, board, opps, samples } = e.data
  const out = kind === "equity" ? { eq: equity(hole, board, opps, samples) } : decide(s)
  self.postMessage({ id, out })
}
