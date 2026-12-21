// PLO Dojo model (own code): v1 preflop rules (src/plo-bot1.js) as thresholds on the hand percentile, per seat and line.
// Seats by index: 0 BTN, 1 SB, 2 BB, 3 UTG, 4 MP, 5 CO. Preflop order: UTG, MP, CO, BTN, SB, BB.
const DOJO_ORDER = [3, 4, 5, 0, 1, 2]
const DOJO_BB = 1, DOJO_STACK = 100
const OPEN_TOP = [0.5, 0.40, 0.42, 0.34, 0.26, 0.20]

// state after a list of actions [{seat, type:'fold'|'call'|'raise'}]
function dojoState(line) {
  const s = { bet: [0, .5, 1, 0, 0, 0], chips: [100, 99.5, 99, 100, 100, 100], folded: Array(6).fill(false), acted: Array(6).fill(false),
    curBet: 1, raises: 0, toAct: 3, done: false, hist: [] }
  for (const a of line) { dojoApply(s, a); if (s.done) break }
  return s
}
const dojoPot = s => s.bet.reduce((u, x) => u + x, 0)
function dojoLegal(s, i) {
  const toCall = Math.min(s.curBet - s.bet[i], s.chips[i])
  const potTo = s.curBet + dojoPot(s) + (s.curBet - s.bet[i])
  const maxTo = Math.min(s.bet[i] + s.chips[i], potTo)
  const others = [0, 1, 2, 3, 4, 5].some(q => q !== i && !s.folded[q] && s.chips[q] > 0)
  return { toCall, maxTo, canCheck: toCall === 0, canRaise: others && s.chips[i] > toCall && maxTo > s.curBet }
}
function dojoApply(s, a) {
  const i = a.seat, L = dojoLegal(s, i)
  if (a.type === 'fold') s.folded[i] = true
  else if (a.type === 'call') { s.bet[i] += L.toCall; s.chips[i] -= L.toCall }
  else {
    const to = a.allin ? s.bet[i] + s.chips[i] : L.maxTo
    const add = to - s.bet[i]; s.bet[i] = to; s.chips[i] -= add; s.curBet = to; s.raises++
    for (let q = 0; q < 6; q++) if (q !== i) s.acted[q] = false
  }
  s.acted[i] = true; s.hist.push({ ...a, raiseNo: a.type === 'raise' ? s.raises : null })
  dojoNext(s)
}
function dojoNext(s) {
  const live = [0, 1, 2, 3, 4, 5].filter(q => !s.folded[q])
  if (live.length === 1) { s.done = true; s.toAct = -1; return }
  const k0 = DOJO_ORDER.indexOf(s.hist.length ? s.hist[s.hist.length - 1].seat : 2)
  for (let d = 1; d <= 6; d++) {
    const q = DOJO_ORDER[(k0 + d) % 6]
    if (s.folded[q] || s.chips[q] <= 0) continue
    if (!s.acted[q] || s.bet[q] < s.curBet) { s.toAct = q; return }
  }
  s.done = true; s.toAct = -1
}
// thresholds for seat i in state s with persona {loose, aggr}: returns {tR, tC, labelC, canRaise, allin}
// action: raise if h >= tR, else call/check if h >= tC, else fold
function dojoRule(s, i, per) {
  const L = dojoLegal(s, i), P = dojoPot(s)
  const behind = [0, 1, 2, 3, 4, 5].filter(q => q !== i && !s.folded[q] && !s.acted[q]).length
  const openTop = OPEN_TOP[Math.min(5, behind)] + per.loose * 1.5
  if (s.raises === 0) {
    const tR = L.canRaise ? 1 - openTop : 9
    if (L.canCheck) return { tR, tC: 0, labelC: 'Check', canRaise: L.canRaise }
    return { tR, tC: L.toCall <= DOJO_BB * 0.5 ? 0.45 : 9, labelC: 'Call', canRaise: L.canRaise }
  }
  const price = L.toCall / (P + L.toCall), ip = i === 0
  const reraiseTop = (s.raises === 1 ? 0.07 : 0.03) + per.aggr * 0.03 + per.loose
  const callTop = (s.raises === 1 ? (ip ? 0.24 : 0.16) : 0.10) + per.loose * 2 + (s.bet[i] > 0 ? 0.08 : 0) + (price < 0.25 ? 0.06 : 0)
  let tC = 1 - callTop; if (L.toCall <= DOJO_BB) tC = Math.min(tC, 0.35)
  return { tR: L.canRaise ? 1 - reraiseTop : 9, tC, labelC: 'Call', canRaise: L.canRaise, allin: L.toCall > 0.4 * s.chips[i] }
}
function dojoPhi(x) { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p }
// shares [raise, call, fold] for hand percentile h with preflop noise sd
function dojoSplit(h, r, sd) {
  if (!sd) { const R = h >= r.tR ? 1 : 0, C = !R && h >= r.tC ? 1 : 0; return [R, C, 1 - R - C] }
  const R = 1 - dojoPhi((r.tR - h) / sd), notC = dojoPhi((r.tC - h) / sd)
  const C = Math.max(0, 1 - R - notC); return [R, C, Math.max(0, 1 - R - C)]
}
export { dojoState, dojoRule, dojoSplit, dojoLegal, dojoApply, dojoPot, DOJO_ORDER }
