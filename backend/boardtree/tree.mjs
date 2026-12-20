// Board tree for PLO: for a flop, every turn+river runout x every 2-card pair -> 5-card value (best of the 10 board triples).
// A 4-card hand's value on a runout = max of its 6 pair lookups. Gives exact equities and the hand's "fan".
import { eval5 } from '../../src/plo-engine.js'

const T3 = [[0, 1, 2], [0, 1, 3], [0, 1, 4], [0, 2, 3], [0, 2, 4], [0, 3, 4], [1, 2, 3], [1, 2, 4], [1, 3, 4], [2, 3, 4]]
const PIDX = new Int16Array(52 * 52).fill(-1)
const PAIRS = []
for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) { PIDX[a * 52 + b] = PIDX[b * 52 + a] = PAIRS.length; PAIRS.push([a, b]) }
const NP = PAIRS.length // 1326

export function buildTree(flop) {
  const fs = new Set(flop), rest = []; for (let c = 0; c < 52; c++) if (!fs.has(c)) rest.push(c)
  const runs = [] // [turn, river]
  for (let i = 0; i < rest.length; i++) for (let j = i + 1; j < rest.length; j++) runs.push([rest[i], rest[j]])
  const val = new Int32Array(runs.length * NP) // 0 = impossible
  const rank = new Int16Array(runs.length * NP) // 0 = nuts on this runout (by distinct value)
  const bd = [0, 0, 0, 0, 0]
  for (let r = 0; r < runs.length; r++) {
    bd[0] = flop[0]; bd[1] = flop[1]; bd[2] = flop[2]; bd[3] = runs[r][0]; bd[4] = runs[r][1]
    const used = new Set(bd), vs = []
    const base = r * NP
    for (let p = 0; p < NP; p++) {
      const [a, b] = PAIRS[p]
      if (used.has(a) || used.has(b)) continue
      let best = 0
      for (const t of T3) { const v = eval5(a, b, bd[t[0]], bd[t[1]], bd[t[2]]) + 1; if (v > best) best = v }
      val[base + p] = best; vs.push(best)
    }
    const uniq = [...new Set(vs)].sort((x, y) => y - x), pos = new Map(uniq.map((v, k) => [v, k]))
    for (let p = 0; p < NP; p++) if (val[base + p]) rank[base + p] = pos.get(val[base + p])
  }
  return { flop, runs, val, rank }
}

const pairsOf = h => [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].map(([i, j]) => PIDX[h[i] * 52 + h[j]])

// value of a 4-card hand on runout r, and which of its pairs carries it
export function handOn(T, h, r) {
  const base = r * NP; let best = 0, who = -1, ps = pairsOf(h)
  for (let k = 0; k < 6; k++) { const v = T.val[base + ps[k]]; if (v > best) { best = v; who = k } }
  return [best, who]
}

// exact equity of hands (array of 4-card hands) over all runouts free of their cards
export function equities(T, hands) {
  const used = new Set(hands.flat()), eq = hands.map(() => 0), pss = hands.map(pairsOf); let n = 0
  for (let r = 0; r < T.runs.length; r++) {
    const [t, rv] = T.runs[r]; if (used.has(t) || used.has(rv)) continue
    const base = r * NP
    const v = pss.map(ps => { let b = 0; for (const p of ps) { const x = T.val[base + p]; if (x > b) b = x } return b })
    const m = Math.max(...v), w = v.filter(x => x === m).length
    v.forEach((x, k) => { if (x === m) eq[k] += 1 / w }); n++
  }
  return eq.map(x => x / n)
}

// the fan of a hand: ladder (share of runouts where its best pair is nuts / 2nd / 3rd / 4-10 / worse),
// turn outs to the nuts, which pair carries it (share per pair, and how many pairs share the load), redundancy.
export function fan(T, h) {
  const hs = new Set(h), ps = pairsOf(h)
  const ladder = [0, 0, 0, 0, 0], carry = [0, 0, 0, 0, 0, 0]; let n = 0, redund = 0
  const turnNut = new Map()
  for (let r = 0; r < T.runs.length; r++) {
    const [t, rv] = T.runs[r]; if (hs.has(t) || hs.has(rv)) continue
    const base = r * NP
    let best = 1e9, who = -1, top = 0
    for (let k = 0; k < 6; k++) { const rk = T.rank[base + ps[k]]; if (rk < best) { best = rk; who = k } if (rk <= 2) top++ }
    ladder[best === 0 ? 0 : best === 1 ? 1 : best === 2 ? 2 : best <= 9 ? 3 : 4]++
    carry[who]++; if (top >= 2) redund++; n++
    for (const c of [t, rv]) { const x = turnNut.get(c) || [0, 0]; x[1]++; if (best === 0) x[0]++; turnNut.set(c, x) }
  }
  const share = carry.map(x => x / n)
  const entropy = -share.reduce((u, x) => u + (x > 0 ? x * Math.log2(x) : 0), 0) // 0..2.58: how many pairs share the load
  const nutOuts = [...turnNut.values()].filter(([a, b]) => a / b >= 0.5).length // cards that make it the nuts at least half the time
  return { ladder: ladder.map(x => x / n), entropy, redund: redund / n, nutOuts }
}
