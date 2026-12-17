// Табла (длъга табла / backgammon): ходовете, заровете и редът на играчите минават през boardgame.io (MIT).
// Същата рамка по-късно може да носи и собствената игра на Kidoobi.
import { Client } from "boardgame.io/client"
import { icon } from "./icons.js"

const sign = p => (p === 0 ? 1 : -1)
const count = (G, i, p) => Math.max(0, G.pts[i] * sign(p))

function allHome(G, p) {
  if (G.bar[p]) return false
  for (let i = 0; i < 24; i++) {
    const home = p === 0 ? i <= 5 : i >= 18
    if (!home && count(G, i, p) > 0) return false
  }
  return true
}

function single(G, p, d) {
  const res = [], opp = 1 - p
  const canLand = i => count(G, i, opp) <= 1
  if (G.bar[p]) {
    const to = p === 0 ? 24 - d : d - 1
    if (canLand(to)) res.push({ from: "bar", to, die: d })
    return res
  }
  const home = allHome(G, p)
  for (let i = 0; i < 24; i++) {
    if (count(G, i, p) === 0) continue
    const to = p === 0 ? i - d : i + d
    if (to >= 0 && to < 24) { if (canLand(to)) res.push({ from: i, to, die: d }) }
    else if (home) {
      const exact = p === 0 ? i - d === -1 : i + d === 24
      let higher = false
      if (!exact) for (let j = 0; j < 24; j++) if (count(G, j, p) && (p === 0 ? j > i : j < i)) higher = true
      if (exact || !higher) res.push({ from: i, to: "off", die: d })
    }
  }
  return res
}

function apply(G, p, m) {
  const s = sign(p), opp = 1 - p
  const N = { pts: G.pts.slice(), bar: G.bar.slice(), off: G.off.slice() }
  if (m.from === "bar") N.bar[p]--; else N.pts[m.from] -= s
  if (m.to === "off") N.off[p]++
  else {
    if (count(N, m.to, opp) === 1) { N.pts[m.to] = 0; N.bar[opp]++ }
    N.pts[m.to] += s
  }
  return N
}

function sequences(G, p, dice) {
  const out = []
  const rec = (S, left, seq) => {
    let any = false
    const tried = new Set()
    for (let k = 0; k < left.length; k++) {
      if (tried.has(left[k])) continue
      tried.add(left[k])
      for (const m of single(S, p, left[k])) {
        any = true
        rec(apply(S, p, m), left.filter((_, j) => j !== k), seq.concat([m]))
      }
    }
    if (!any) out.push({ seq, S })
  }
  rec(G, dice, [])
  const max = Math.max(...out.map(o => o.seq.length))
  let best = out.filter(o => o.seq.length === max)
  if (max === 1 && dice.length === 2 && dice[0] !== dice[1]) {
    const hi = Math.max(...dice)
    if (best.some(o => o.seq[0].die === hi)) best = best.filter(o => o.seq[0].die === hi)
  }
  return best
}

export function legalFirst(G, p) {
  if (!G.dice.length) return []
  const seen = new Map()
  for (const o of sequences(G, p, G.dice)) if (o.seq.length) {
    const m = o.seq[0]; seen.set(`${m.from}-${m.to}-${m.die}`, m)
  }
  return [...seen.values()]
}

const pips = (G, p) => {
  let s = G.bar[p] * 25
  for (let i = 0; i < 24; i++) s += count(G, i, p) * (p === 0 ? i + 1 : 24 - i)
  return s
}

function evaluate(S, p) {
  const opp = 1 - p
  let v = (pips(S, opp) - pips(S, p)) + S.off[p] * 6 + S.bar[opp] * 14 - S.bar[p] * 14
  for (let i = 0; i < 24; i++) {
    const c = count(S, i, p)
    const home = p === 0 ? i <= 5 : i >= 18
    if (c >= 2) v += home ? 5 : 3
    if (c === 1) {
      // колко вражески пулове могат да ударят тази самотна фигура
      let threat = S.bar[opp] ? 1 : 0
      for (let j = 0; j < 24; j++) if (count(S, j, opp) && (p === 0 ? j < i : j > i) && Math.abs(j - i) <= 12) threat++
      v -= threat ? 4 + (home ? 2 : 0) : 0
    }
  }
  return v
}

export const Backgammon = {
  name: "kidoobi-tabla",
  setup: () => {
    const pts = Array(24).fill(0)
    pts[23] = 2; pts[12] = 5; pts[7] = 3; pts[5] = 5
    pts[0] = -2; pts[11] = -5; pts[16] = -3; pts[18] = -5
    return { pts, bar: [0, 0], off: [0, 0], dice: [], rolled: [] }
  },
  moves: {
    roll: ({ G, ctx, random, events }) => {
      if (G.dice.length) return
      const [a, b] = random.D6(2)
      G.rolled = [a, b]
      G.dice = a === b ? [a, a, a, a] : [a, b]
      if (!legalFirst(G, +ctx.currentPlayer).length) { G.dice = []; G.blocked = true; events.endTurn() }
      else G.blocked = false
    },
    move: ({ G, ctx, events }, from, to, die) => {
      const p = +ctx.currentPlayer
      const m = legalFirst(G, p).find(m => m.from === from && m.to === to && m.die === die)
      if (!m) return
      const N = apply(G, p, m)
      G.pts = N.pts; G.bar = N.bar; G.off = N.off
      G.dice.splice(G.dice.indexOf(die), 1)
      if (!legalFirst(G, p).length) { G.dice = []; events.endTurn() }
    }
  },
  endIf: ({ G }) => (G.off[0] === 15 ? { winner: "0" } : G.off[1] === 15 ? { winner: "1" } : undefined)
}

export function mountBackgammon(root) {
  root.innerHTML = `
    <div class="play">
      <div class="board-wrap"><svg id="bg-svg" class="tabla" viewBox="0 0 760 520" role="img" aria-label="Backgammon board"></svg></div>
      <aside class="kd-panel panel">
        <p class="status" id="bg-status"></p>
        <div class="dice" id="bg-dice"></div>
        <div class="btns">
          <button id="bg-roll" class="kd-btn kd-btn-primary" data-i="dices">Roll</button>
          <button id="bg-new" class="kd-btn" data-i="rotate-ccw">New game</button>
        </div>
        <p class="score" id="bg-pips"></p>
      </aside>
    </div>`
  const $ = id => root.querySelector("#" + id)
  let client, sel = null, aiTimer = null

  // Геометрия: поле 0 е долу вдясно; 0–11 са долу (дясно → ляво), 12–23 горе (ляво → дясно).
  const W = 50, L = 20, BAR = 40, TOP = 20, H = 480, OFFX = 690
  const colX = i => {
    const c = i <= 11 ? 11 - i : i - 12 // 0..11 отляво надясно
    return L + c * W + (c >= 6 ? BAR : 0) + W / 2
  }
  const isTop = i => i >= 12

  function draw() {
    const { G, ctx } = client.getState()
    const p = +ctx.currentPlayer
    const legal = p === 0 ? legalFirst(G, 0) : []
    const targets = sel === null ? [] : legal.filter(m => m.from === sel)
    let h = `<rect x="0" y="0" width="760" height="520" rx="18" class="frame"/>
      <rect x="${L}" y="${TOP}" width="${W * 12 + BAR}" height="${H}" class="felt"/>
      <rect x="${L + W * 6}" y="${TOP}" width="${BAR}" height="${H}" class="bar"/>
      <rect x="${OFFX}" y="${TOP}" width="50" height="${H}" rx="6" class="tray${targets.some(t => t.to === "off") ? " target" : ""}" data-to="off"/>`
    for (let i = 0; i < 24; i++) {
      const x = colX(i), top = isTop(i), tip = top ? TOP + 200 : TOP + H - 200, base = top ? TOP : TOP + H
      const tgt = targets.some(t => t.to === i)
      h += `<path class="tri ${i % 2 ? "a" : "b"}${tgt ? " target" : ""}" d="M${x - W / 2 + 2} ${base} L${x} ${tip} L${x + W / 2 - 2} ${base} Z" data-pt="${i}"/>`
      const c = Math.abs(G.pts[i]), col = G.pts[i] > 0 ? "w" : "k"
      for (let k = 0; k < Math.min(c, 5); k++) {
        const cy = top ? TOP + 22 + k * 42 : TOP + H - 22 - k * 42
        h += `<circle class="chk ${col}${sel === i && k === Math.min(c, 5) - 1 ? " sel" : ""}" cx="${x}" cy="${cy}" r="20" data-pt="${i}"/>`
      }
      if (c > 5) h += `<text class="cnt" x="${x}" y="${top ? TOP + 22 + 4 * 42 + 6 : TOP + H - 22 - 4 * 42 + 6}" data-pt="${i}">${c}</text>`
      h += `<text class="num" x="${x}" y="${top ? 14 : 514}">${i + 1}</text>`
    }
    const bx = L + W * 6 + BAR / 2
    for (let k = 0; k < G.bar[0]; k++) h += `<circle class="chk w${sel === "bar" ? " sel" : ""}" cx="${bx}" cy="${TOP + H / 2 + 30 + k * 30}" r="18" data-pt="bar"/>`
    for (let k = 0; k < G.bar[1]; k++) h += `<circle class="chk k" cx="${bx}" cy="${TOP + H / 2 - 30 - k * 30}" r="18"/>`
    for (let k = 0; k < G.off[0]; k++) h += `<rect class="offw" x="${OFFX + 6}" y="${TOP + H - 14 - k * 13}" width="38" height="10" rx="3" data-to="off"/>`
    for (let k = 0; k < G.off[1]; k++) h += `<rect class="offk" x="${OFFX + 6}" y="${TOP + 4 + k * 13}" width="38" height="10" rx="3"/>`
    $("bg-svg").innerHTML = h

    const pip = d => icon(`dice-${d}`, "die")
    $("bg-dice").innerHTML = G.rolled.length ? G.rolled.map(pip).join("") + (G.dice.length ? `<small>${G.dice.join(" · ")}</small>` : "") : ""
    let t
    if (ctx.gameover) t = ctx.gameover.winner === "0" ? "You win" : "You lose"
    else if (p === 1) t = "Thinking…"
    else if (!G.dice.length) t = G.blocked ? "No moves · Roll" : "Your roll"
    else t = "Your move"
    $("bg-status").textContent = t
    $("bg-roll").disabled = !!(p !== 0 || G.dice.length || ctx.gameover)
    $("bg-pips").textContent = `Pips: ${pips(G, 0)} · ${pips(G, 1)}`
  }

  function aiTurn() {
    const { G, ctx } = client.getState()
    if (ctx.gameover || ctx.currentPlayer !== "1") return
    if (!G.dice.length) { client.moves.roll(); aiTimer = setTimeout(aiTurn, 650); return }
    const opts = sequences(G, 1, G.dice).filter(o => o.seq.length)
    if (!opts.length) return
    let best = opts[0], bv = -Infinity
    for (const o of opts) { const v = evaluate(o.S, 1) + Math.random() * 0.5; if (v > bv) { bv = v; best = o } }
    const steps = best.seq.slice()
    const play = () => {
      const m = steps.shift(); if (!m) return
      client.moves.move(m.from, m.to, m.die)
      if (steps.length && client.getState().ctx.currentPlayer === "1") aiTimer = setTimeout(play, 500)
    }
    play()
  }

  function start() {
    clearTimeout(aiTimer)
    if (client) client.stop()
    client = Client({ game: Backgammon, numPlayers: 2, debug: false })
    client.start()
    sel = null
    client.subscribe(state => {
      if (!state) return
      draw()
      if (state.ctx.currentPlayer === "1" && !state.ctx.gameover) { clearTimeout(aiTimer); aiTimer = setTimeout(aiTurn, 700) }
    })
  }

  $("bg-svg").addEventListener("click", e => {
    const { G, ctx } = client.getState()
    if (ctx.currentPlayer !== "0" || !G.dice.length || ctx.gameover) return
    const el = e.target.closest("[data-pt],[data-to]"); if (!el) return
    const legal = legalFirst(G, 0)
    const raw = el.dataset.to || el.dataset.pt
    const spot = raw === "bar" || raw === "off" ? raw : +raw
    if (sel !== null) {
      const ms = legal.filter(m => m.from === sel && m.to === spot)
      if (ms.length) { const m = ms.sort((a, b) => a.die - b.die)[0]; sel = null; client.moves.move(m.from, m.to, m.die); return }
    }
    sel = legal.some(m => m.from === spot) ? spot : null
    draw()
  })
  $("bg-roll").onclick = () => { sel = null; client.moves.roll() }
  $("bg-new").onclick = start
  start()
}
