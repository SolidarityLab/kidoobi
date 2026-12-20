// Canonical flops under suit permutation: 22,100 flops -> 1,755 classes.
export const PERMS = []
;(function gen(a, used) { if (a.length === 4) { PERMS.push(a.slice()); return } for (let s = 0; s < 4; s++) if (!used[s]) { used[s] = 1; a.push(s); gen(a, used); a.pop(); used[s] = 0 } })([], [])
const apply = (cards, p) => cards.map(c => (c & ~3) | p[c & 3]).sort((x, y) => x - y)
const key = cs => cs[0] * 2704 + cs[1] * 52 + cs[2]
// returns { canon: [3 cards sorted], perm: suit map taking the input to canon }
export function canonical(flop) {
  let best = null, bp = null
  for (const p of PERMS) { const c = apply(flop, p); if (!best || key(c) < key(best)) { best = c; bp = p } }
  return { canon: best, perm: bp }
}
export function allCanonical() {
  const m = new Map()
  for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) for (let c = b + 1; c < 52; c++) {
    const { canon } = canonical([a, b, c]); const k = key(canon)
    if (!m.has(k)) m.set(k, { canon, n: 0 }); m.get(k).n++
  }
  return [...m.values()].sort((x, y) => key(x.canon) - key(y.canon))
}
