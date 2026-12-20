// Reader for the Kidoobi board-tree DB (KBT1 files). Works for any real flop:
// the flop and hands are mapped by a suit permutation onto the canonical flop of their class.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { decode, PIDX } from './format.mjs'
import { canonical } from './canon.mjs'

const R = '23456789TJQKA', S = 'shdc'
export const parseCards = str => { const s = str.replace(/[\s,]/g, ''), out = []
  for (let i = 0; i < s.length; i += 2) { const r = R.indexOf(s[i].toUpperCase()), u = S.indexOf(s[i + 1].toLowerCase()); if (r < 0 || u < 0) throw new Error('bad card ' + s.slice(i, i + 2)); out.push(r * 4 + u) }
  return out }
export const cardName = c => R[c >> 2] + S[c & 3]
const HP = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]

export class BoardTreeDB {
  constructor(dir, cacheSize = 64) { this.dir = dir; this.cache = new Map(); this.cacheSize = cacheSize
    this.index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')); this.byName = new Map(this.index.flops.map(f => [f.flop, f])) }
  tree(name) {
    let T = this.cache.get(name); if (T) { this.cache.delete(name); this.cache.set(name, T); return T }
    const f = this.byName.get(name); if (!f) throw new Error('no tree for ' + name)
    T = decode(readFileSync(join(this.dir, f.file))); this.cache.set(name, T)
    if (this.cache.size > this.cacheSize) this.cache.delete(this.cache.keys().next().value)
    return T
  }
  // map a real flop (and later cards) into the canonical tree
  view(flop) {
    const { canon, perm } = canonical(flop), map = c => (c & ~3) | perm[c & 3]
    return { T: this.tree(canon.map(cardName).join('')), map, canon }
  }
  // exact all-in equity on the flop for 2+ four-card hands; optional turn card
  equity(flop, hands, turn = null) {
    const { T, map } = this.view(flop), H = hands.map(h => h.map(map)), tt = turn == null ? null : map(turn)
    const used = new Set(H.flat())
    const ps = H.map(h => HP.map(([i, j]) => PIDX[h[i] * 52 + h[j]]))
    const eq = H.map(() => 0); let n = 0
    for (let r = 0; r < T.runs.length; r++) {
      const [t, rv] = T.runs[r]
      if (tt == null) { if (used.has(t) || used.has(rv)) continue }
      else { const other = t === tt ? rv : rv === tt ? t : -1; if (other < 0 || used.has(other)) continue }
      const base = r * 1326, best = ps.map(p => { let b = 255; for (const x of p) { const k = T.rank[base + x]; if (k < b) b = k } return b })
      const m = Math.min(...best), w = best.filter(x => x === m).length
      best.forEach((x, i) => { if (x === m) eq[i] += 1 / w }); n++
    }
    return { equity: eq.map(x => x / n), runouts: n }
  }
  // the "fan" of one hand: nut ladder over all runouts, nut outs, pair-load entropy, redundancy
  fan(flop, hand) {
    const { T, map } = this.view(flop), h = hand.map(map), hs = new Set(h), ps = HP.map(([i, j]) => PIDX[h[i] * 52 + h[j]])
    const ladder = [0, 0, 0, 0, 0], carry = [0, 0, 0, 0, 0, 0], turnNut = new Map(); let n = 0, redund = 0
    for (let r = 0; r < T.runs.length; r++) {
      const [t, rv] = T.runs[r]; if (hs.has(t) || hs.has(rv)) continue
      const base = r * 1326; let best = 1e9, who = -1, top = 0
      for (let k = 0; k < 6; k++) { const rk = T.rank[base + ps[k]]; if (rk < best) { best = rk; who = k } if (rk <= 2) top++ }
      ladder[best === 0 ? 0 : best === 1 ? 1 : best === 2 ? 2 : best <= 9 ? 3 : 4]++; carry[who]++; if (top >= 2) redund++; n++
      for (const c of [t, rv]) { const x = turnNut.get(c) || [0, 0]; x[1]++; if (best === 0) x[0]++; turnNut.set(c, x) }
    }
    const share = carry.map(x => x / n), inv = [0, 1, 2, 3].map(s => perminv(map, s))
    const unmap = c => (c & ~3) | inv[c & 3]
    return { ladder: ladder.map(x => x / n), entropy: -share.reduce((u, x) => u + (x > 0 ? x * Math.log2(x) : 0), 0),
      redund: redund / n, nutOuts: [...turnNut].filter(([, [a, b]]) => a / b >= 0.5).map(([c]) => cardName(unmap(c))).sort(), runouts: n }
  }
}
function perminv(map, s) { for (let u = 0; u < 4; u++) if ((map(u) & 3) === s) return u }
