// Random real flops (any suits) and hands: DB equity must equal brute-force equity from engine.omaha.
import { BoardTreeDB } from './lib.mjs'
import { omaha } from '../../src/plo-engine.js'
const db = new BoardTreeDB(process.argv[2]); let seed = 12345
const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n }
let worst = 0, cases = 0
for (let k = 0; k < +(process.argv[3] || 40); k++) {
  const deck = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = rnd(i + 1); [deck[i], deck[j]] = [deck[j], deck[i]] }
  const np = 2 + rnd(3), flop = deck.slice(0, 3), hands = []; for (let p = 0; p < np; p++) hands.push(deck.slice(3 + 4 * p, 7 + 4 * p))
  const rest = deck.slice(3 + 4 * np), turn = k % 4 === 3 ? rest[0] : null
  const got = db.equity(flop, hands, turn).equity
  const eq = hands.map(() => 0); let n = 0
  const pool = turn == null ? rest : rest.slice(1)
  for (let i = 0; i < pool.length; i++) for (let j = turn == null ? i + 1 : 0; j < (turn == null ? pool.length : 1); j++) {
    const board = turn == null ? [...flop, pool[i], pool[j]] : [...flop, turn, pool[i]]
    const v = hands.map(h => omaha(h, board)), m = Math.max(...v), w = v.filter(x => x === m).length
    v.forEach((x, q) => { if (x === m) eq[q] += 1 / w }); n++
  }
  hands.forEach((_, q) => { worst = Math.max(worst, Math.abs(eq[q] / n - got[q])) }); cases++
}
console.log('cases', cases, 'max |diff|', worst)
