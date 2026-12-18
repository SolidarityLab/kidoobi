// PLO bots think here, off the main thread: state in, decision out.
import { botDecide, equity } from "./plo-engine.js"

self.onmessage = e => {
  const { id, kind, s, hole, board, opps, samples } = e.data
  const out = kind === "equity" ? { eq: equity(hole, board, opps, samples) } : botDecide(s)
  self.postMessage({ id, out })
}
