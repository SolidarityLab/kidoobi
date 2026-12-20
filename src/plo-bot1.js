// PLO bot v1: plays like a thinking player.
// Preflop: hand selection by position (nut potential, connectedness, suits). Postflop: equity against the
// opponents' likely ranges (narrowed by their preflop action and by how often they bet, read from the hand history),
// value bets, a share of bluffs, check-raises, stack-to-pot commitment. Personas only shift these levels.
// Pure JS, no DOM. Uses the engine's rules and evaluator.
import { PERSONAS, DIFF, legal, pot, blinds, omaha, shuffle } from "./plo-engine.js"

const STREETS = ["preflop", "flop", "turn", "river"]

// ---------- preflop hand score -> percentile (1 = best) ----------
export function handScore(h) {
  const r = h.map(c => c >> 2), s = h.map(c => c & 3)
  let sc = 0
  const cnt = {}; r.forEach(x => cnt[x] = (cnt[x] || 0) + 1)
  for (const [x, n] of Object.entries(cnt)) {
    const v = +x
    if (n === 2) sc += v === 12 ? 18 : v === 11 ? 12 : v === 10 ? 10 : v >= 8 ? 7 : v >= 5 ? 4 : 2
    if (n === 3) sc -= 6
    if (n === 4) sc -= 14
  }
  const sc4 = [0, 0, 0, 0]; s.forEach(x => sc4[x]++)
  for (let su = 0; su < 4; su++) {
    if (sc4[su] < 2) continue
    const hi = Math.max(...h.filter(c => (c & 3) === su).map(c => c >> 2))
    sc += sc4[su] === 2 ? 4 : 2
    sc += hi === 12 ? 4 : hi === 11 ? 2 : hi >= 9 ? 1 : 0
  }
  const u = [...new Set(r)].sort((a, b) => b - a)
  const withWheel = u[0] === 12 ? [...u, -1] : u
  let best = 0
  for (let i = 0; i < withWheel.length; i++) for (let j = i + 1; j < withWheel.length; j++) {
    const span = withWheel[i] - withWheel[j]
    const k = j - i + 1
    if (span <= 4) best = Math.max(best, k === 4 ? 12 - span : k === 3 ? 7 - span * .5 : 3 - span * .5)
  }
  sc += best
  // danglers: a card far from the rest, not paired, not suited with another
  for (let i = 0; i < 4; i++) {
    const near = r.some((x, j) => j !== i && Math.abs(x - r[i]) <= 3)
    const suited = s.some((x, j) => j !== i && x === s[i])
    if (!near && !suited && cnt[r[i]] === 1) sc -= 3
  }
  sc += r.reduce((a, x) => a + x, 0) * 0.35
  return sc
}
let TABLE = null
function table() {
  if (TABLE) return TABLE
  let seed = 12345
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff }
  const xs = []
  for (let n = 0; n < 6000; n++) { const d = shuffle([...Array(52).keys()], rnd); xs.push(handScore(d.slice(0, 4))) }
  return TABLE = xs.sort((a, b) => a - b)
}
// share of random hands that are worse: 0.95 = top 5%
export function pct(h) {
  const t = table(), v = handScore(h)
  let lo = 0, hi = t.length
  while (lo < hi) { const m = (lo + hi) >> 1; if (t[m] < v) lo = m + 1; else hi = m }
  return lo / t.length
}

// ---------- reading opponents from the hand history ----------
// The passport of each player, from the hand history: how often he bets an unopened street after the flop,
// how often he folds when bet into after the flop, how many hands he plays (VPIP) and raises (PFR) preflop.
export function readStats(s) {
  const st = {}
  const get = n => st[n] ??= { o: 0, b: 0, fb: 0, ff: 0, hn: 0, vp: 0, pr: 0 }
  for (const h of (s.hands || []).slice(-300)) {
    const name = {}; for (const p of h.players) { name[p.seat] = p.name; get(p.name).hn++ }
    const vp = new Set(), pr = new Set()
    for (const a of h.actions) if (a.street === "preflop") { if (a.type === "call" || a.type === "raise") vp.add(a.seat); if (a.type === "raise") pr.add(a.seat) }
    vp.forEach(x => name[x] && get(name[x]).vp++); pr.forEach(x => name[x] && get(name[x]).pr++)
    for (const street of ["flop", "turn", "river"]) {
      let opened = false
      for (const a of h.actions) {
        if (a.street !== street) continue
        const n = name[a.seat]; if (!n) continue
        const x = get(n)
        if (!opened) {
          if (a.type === "check") x.o++
          else if (a.type === "bet") { x.o++; x.b++; opened = true }
        } else if (a.type === "fold" || a.type === "call" || a.type === "raise") { x.fb++; if (a.type === "fold") x.ff++ }
      }
    }
  }
  return st
}
const PW = 12
const rate = (num, den, prior) => (num + prior * PW) / (den + PW)
export const passport = (st, name) => {
  const x = st[name] || { o: 0, b: 0, fb: 0, ff: 0, hn: 0, vp: 0, pr: 0 }
  return { bet: rate(x.b, x.o, 0.35), fold: rate(x.ff, x.fb, 0.4), vpip: rate(x.vp, x.hn, 0.35), pfr: rate(x.pr, x.hn, 0.2) }
}

// preflop range of an opponent from what he did preflop in this hand (minimum percentile), sized by his VPIP/PFR
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export function preRange(s, seat, pp) {
  let raises = 0, mine = null
  for (const a of s.cur.actions) {
    if (a.street !== "preflop") continue
    if (a.type === "raise") { raises++; if (a.seat === seat) mine = raises }
    else if (a.type === "call" && a.seat === seat && mine === null) mine = 0
  }
  if (mine === null) return 0 // checked the big blind
  if (mine >= 3) return 1 - clamp(pp.pfr * 0.12, 0.02, 0.12)
  if (mine === 2) return 1 - clamp(pp.pfr * 0.35, 0.04, 0.3)
  if (mine === 1) return 1 - clamp(pp.pfr * 1.6, 0.1, 0.7)
  return 1 - clamp(pp.vpip * (raises >= 2 ? 0.6 : 1.1), 0.12, 0.85) // a caller
}
// postflop aggression of an opponent in this hand: list of streets where he bet or raised
export function aggr(s, seat) {
  return s.cur.actions.filter(a => a.seat === seat && a.street !== "preflop" && (a.type === "bet" || a.type === "raise")).length
}

// ---------- equity against modeled ranges ----------
// Each opponent's hand is drawn from his preflop range; if he was aggressive after the flop, only the top f of those
// hands on this board are kept (f = his betting frequency, tighter for each extra bet).
function rangeEquity(hole, board, opps, samples, rnd) {
  const used = new Set([...hole, ...board])
  const rest = []; for (let c = 0; c < 52; c++) if (!used.has(c)) rest.push(c)
  const need = 5 - board.length
  // build candidate pools per opponent
  const pools = opps.map(o => {
    const pool = []
    let tries = 0
    const M = o.keep < 1 ? 90 : 40
    while (pool.length < M && tries < 4000) {
      tries++
      shuffle(rest, rnd)
      const h = rest.slice(0, 4)
      if (o.min > 0 && pct(h) < o.min) continue
      let str = 0
      if (o.keep < 1 && board.length) {
        // strength on this board: quick equity vs one random hand
        const bd = board.slice()
        for (let k = 0; k < 6; k++) {
          bd.length = board.length
          for (let i = 0; i < need; i++) bd.push(rest[4 + i])
          const a = omaha(h, bd), b = omaha(rest, bd, 4 + need)
          str += a > b ? 1 : a === b ? .5 : 0
          for (let i = 4; i < 12 + need; i++) { const j = i + ((rnd() * (rest.length - i)) | 0); const t = rest[i]; rest[i] = rest[j]; rest[j] = t }
        }
      }
      pool.push([str + rnd() * 1e-3, h])
    }
    pool.sort((a, b) => b[0] - a[0])
    return pool.slice(0, Math.max(6, Math.round(pool.length * o.keep))).map(x => x[1])
  })
  let win = 0, n = 0
  for (let t = 0; t < samples; t++) {
    const hands = []; const u = new Set(used); let clash = false
    for (const p of pools) {
      const h = p[(rnd() * p.length) | 0]
      if (h.some(c => u.has(c))) { clash = true; break }
      h.forEach(c => u.add(c)); hands.push(h)
    }
    if (clash) continue
    const r2 = []; for (let c = 0; c < 52; c++) if (!u.has(c)) r2.push(c)
    const bd = board.slice()
    for (let i = 0; i < need; i++) { const j = i + ((rnd() * (r2.length - i)) | 0); const x = r2[i]; r2[i] = r2[j]; r2[j] = x; bd.push(r2[i]) }
    const me = omaha(hole, bd)
    let better = false, ties = 0
    for (const h of hands) { const v = omaha(h, bd); if (v > me) { better = true; break } if (v === me) ties++ }
    if (!better) win += 1 / (ties + 1)
    n++
  }
  return n ? win / n : 0.5
}

function gauss(rnd) { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }

// position from the button: 0 BTN, 1 SB, 2 BB, then UTG...; returns players left to act after me preflop
function seatInfo(s, i) {
  const n = s.players.length
  const live = s.players.filter(p => !p.out)
  const k = (i - s.button + n) % n
  // count live seats between me and the button (exclusive) going forward = players acting after me postflop
  let after = 0
  for (let d = 1; d < n; d++) { const j = (i + d) % n; if (j === (s.button + 1) % n) break; if (!s.players[j].out) after++ }
  return { k, after, live: live.length }
}

// ---------- decision ----------
export function botDecide1(s, i = s.toAct, rnd = Math.random) {
  const p = s.players[i], per = PERSONAS[p.persona] || PERSONAS.yellow, dif = DIFF[s.difficulty] || DIFF.normal
  const L = legal(s, i), P = pot(s), bb = blinds(s)[1]
  const live = s.players.filter(q => !q.out && !q.folded && q !== p)
  const stack = p.chips
  const noise = () => gauss(rnd) * dif.noise
  const raiseTo = x => Math.max(L.minTo, Math.min(L.maxTo, Math.round(x)))
  const potTo = f => raiseTo(s.curBet + f * (P + (s.curBet - p.bet)))
  const r = rnd()

  if (s.street === 0) {
    const h = pct(p.hole) + noise() * 0.5
    const raises = s.cur.actions.filter(a => a.street === "preflop" && a.type === "raise").length
    const { after, live: nLive } = seatInfo(s, i)
    const behindPre = s.players.filter(q => q !== p && !q.out && !q.folded && !q.acted).length
    const short = stack + p.bet <= 12 * bb
    // opening ranges widen as fewer players are left behind; shorter tables play looser
    let openTop = [0.5, 0.40, 0.42, 0.34, 0.26, 0.20][Math.min(5, behindPre)] + per.loose * 1.5 + (6 - nLive) * 0.04
    const isBB = L.canCheck
    if (short) {
      if (h >= 1 - Math.max(0.25, openTop)) return { type: "raise", to: L.maxTo }
      if (isBB) return { type: "check" }
      return L.toCall <= bb * 0.5 && h > 0.4 ? { type: "call" } : { type: "fold" }
    }
    if (raises === 0) {
      if (h >= 1 - openTop && L.canRaise) return { type: "raise", to: potTo(r < per.aggr ? 1 : 0.75) }
      if (isBB) return { type: "check" }
      if (L.toCall <= bb * 0.5 && h >= 0.45) return { type: "call" } // SB completes a decent hand
      return { type: "fold" }
    }
    // facing a raise
    const price = L.toCall / (P + L.toCall)
    const ip = after === 0
    const reraiseTop = (raises === 1 ? 0.07 : 0.03) + per.aggr * 0.03 + per.loose
    const callTop = (raises === 1 ? (ip ? 0.24 : 0.16) : 0.10) + per.loose * 2 + (isBB || p.bet > 0 ? 0.08 : 0) + (price < 0.25 ? 0.06 : 0)
    if (h >= 1 - reraiseTop && L.canRaise) return { type: "raise", to: L.toCall > 0.4 * stack ? L.maxTo : potTo(1) }
    if (h >= 1 - callTop || (L.toCall <= bb && h >= 0.35)) return { type: "call" }
    return { type: "fold" }
  }

  // ---------- postflop ----------
  const st = readStats(s)
  const names = {}; for (const pl of s.cur.players) names[pl.seat] = pl.name
  const pps = live.map(q => passport(st, names[q.id]))
  const opps = live.map((q, k) => {
    const a = aggr(s, q.id)
    return { seat: q.id, min: preRange(s, q.id, pps[k]), keep: a ? Math.max(0.12, Math.pow(pps[k].bet, a)) : 1 }
  })
  const foldRate = pps.reduce((u, x) => u * x.fold, 1) // chance that everyone folds to a bet
  const foldF = clamp(foldRate / 0.4, 0.1, 2.2)
  const samples = Math.round(dif.samples * 0.6)
  const eq = rangeEquity(p.hole, s.board, opps, samples, rnd) + noise()
  const n = live.length + 1
  const spr = stack / Math.max(P, 1)
  const last = s.street === 3
  const bluffBase = per.bluff * (live.length === 1 ? 1.6 : 0.5) * (last ? 0.8 : 1.2) * foldF

  if (L.canCheck) {
    const valueLine = 0.5 + 0.12 * (n - 2) + (last ? 0.08 : 0) - (foldRate < 0.3 ? 0.05 : 0)
    if (L.canRaise && eq > valueLine) {
      // occasionally slow-play a monster out of position to check-raise
      if (eq > 0.85 && !last && r < 0.2 && s.players.some(q => q !== p && !q.folded && !q.out && q.id !== i)) return { type: "check", eq }
      const size = spr < 1.3 ? 1 : eq > 0.75 ? 0.75 + rnd() * 0.25 : 0.5 + rnd() * 0.25
      return { type: "raise", to: potTo(size), eq }
    }
    if (L.canRaise && eq < valueLine - 0.15 && r < bluffBase) return { type: "raise", to: potTo(last ? 0.75 : 0.6), eq }
    return { type: "check", eq }
  }

  let need = L.toCall / (P + L.toCall)
  need *= per.callK
  if (!last) need *= 0.88 // money still to win on later streets
  // defend against frequent bettors: the more often the bettor bets, the more of his bets are bluffs
  const lastAgg = [...s.cur.actions].reverse().find(a => a.street === STREETS[s.street] && (a.type === "bet" || a.type === "raise"))
  const bk = lastAgg ? live.findIndex(q => q.id === lastAgg.seat) : -1
  if (bk >= 0) need *= clamp(1.3 - pps[bk].bet * (last ? 1.1 : 0.8), 0.7, 1.05)
  if (L.toCall >= stack * 0.9 && spr < 1.5) need *= 0.95
  if (L.canRaise && eq > 0.72 + 0.05 * (n - 2)) return { type: "raise", to: spr < 2 ? L.maxTo : potTo(1), eq }
  if (L.canRaise && !last && live.length === 1 && eq > need && eq < 0.45 && r < per.bluff * 0.4) return { type: "raise", to: potTo(1), eq }
  if (eq >= need) return { type: "call", eq }
  return { type: "fold", eq }
}
