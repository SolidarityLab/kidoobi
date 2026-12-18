// Ludo: traditional race game, own rules code on boardgame.io (MIT). You against 3 bots.
import { Client } from "boardgame.io/client"
import { icon } from "./icons.js"

// 52-square track on a 15×15 grid, clockwise from the left arm
const TRACK = [
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6], [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0], [7, 0], [8, 0],
  [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6], [14, 7], [14, 8],
  [13, 8], [12, 8], [11, 8], [10, 8], [9, 8], [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14], [7, 14], [6, 14],
  [6, 13], [6, 12], [6, 11], [6, 10], [6, 9], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8], [0, 7], [0, 6],
]
// players clockwise from bottom-left: you, then 3 bots
const START = [39, 0, 13, 26]
const HOME = [
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
]
const BASE = [[0, 9], [0, 0], [9, 0], [9, 9]] // top-left cell of each 6×6 corner
const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47])
const COL = ["var(--accent)", "var(--info)", "var(--success)", "var(--warning)"]
const NAMES = ["You", "Bot Blue", "Bot Green", "Bot Yellow"]
const END = 56 // 0..50 track, 51..55 home column, 56 finished

const abs = (p, step) => (START[p] + step) % 52
function targets(G, p, d) {
  const res = []
  G.pos[p].forEach((s, i) => {
    if (s === END) return
    if (s < 0) { if (d === 6) res.push({ i, to: 0 }); return }
    if (s + d <= END) res.push({ i, to: s + d })
  })
  return res
}
function captures(G, p, to) {
  if (to > 50) return []
  const sq = abs(p, to)
  if (SAFE.has(sq)) return []
  const out = []
  G.pos.forEach((ps, q) => { if (q !== p) ps.forEach((s, j) => { if (s >= 0 && s <= 50 && abs(q, s) === sq) out.push([q, j]) }) })
  return out
}

export const Ludo = {
  name: "kidoobi-ludo",
  setup: () => ({ pos: [0, 1, 2, 3].map(() => [-1, -1, -1, -1]), die: 0, rolled: false, last: null }),
  moves: {
    roll: ({ G, ctx, random, events }) => {
      if (G.rolled) return
      G.die = random.D6(); G.rolled = true; G.last = null
      if (!targets(G, +ctx.currentPlayer, G.die).length) { G.rolled = false; G.last = "none"; if (G.die !== 6) events.endTurn() }
    },
    move: ({ G, ctx, events }, i) => {
      const p = +ctx.currentPlayer
      if (!G.rolled) return
      const m = targets(G, p, G.die).find(m => m.i === i)
      if (!m) return
      const hit = captures(G, p, m.to)
      hit.forEach(([q, j]) => { G.pos[q][j] = -1 })
      G.pos[p][i] = m.to
      G.rolled = false; G.last = hit.length ? "capture" : m.to === END ? "home" : null
      const again = G.die === 6 || hit.length > 0 || m.to === END
      if (!again) events.endTurn()
    },
  },
  endIf: ({ G }) => { const w = G.pos.findIndex(ps => ps.every(s => s === END)); return w >= 0 ? { winner: String(w) } : undefined },
}

// bot: finish > capture > leave base > reach safety > advance the furthest piece
function botPick(G, p) {
  const opts = targets(G, p, G.die)
  let best = null, bs = -1e9
  for (const m of opts) {
    const from = G.pos[p][m.i]
    let s = m.to
    if (m.to === END) s += 1000
    s += captures(G, p, m.to).length * 500
    if (from < 0) s += 300
    if (m.to <= 50 && SAFE.has(abs(p, m.to))) s += 80
    if (m.to > 50 && from <= 50) s += 120
    s += Math.random() * 10
    if (s > bs) { bs = s; best = m }
  }
  return best
}

export function mountLudo(root) {
  root.innerHTML = `
    <div class="play">
      <div class="board-col"><div class="board-wrap"><svg id="ld-svg" class="ludo" viewBox="0 0 150 150" role="img" aria-label="Ludo board"></svg></div></div>
      <aside class="kd-panel panel">
        <p class="status" id="ld-status"></p>
        <div class="ld-die" id="ld-die"></div>
        <div class="btns">
          <button class="kd-btn kd-btn-primary" id="ld-roll">Roll</button>
          <button class="kd-btn" id="ld-new" data-i="rotate-ccw">New game</button>
        </div>
        <ul class="ld-players" id="ld-players"></ul>
      </aside>
    </div>`
  const $ = id => root.querySelector("#ld-" + id)
  let client = null, timer = null

  function cell(x, y, fill, extra = "") { return `<rect x="${x * 10}" y="${y * 10}" width="10" height="10" fill="${fill}" ${extra}/>` }
  function drawBoard() {
    let h = `<rect width="150" height="150" rx="4" fill="var(--board-light)"/>`
    BASE.forEach(([x, y], p) => {
      h += `<rect x="${x * 10 + 1}" y="${y * 10 + 1}" width="58" height="58" rx="4" fill="${COL[p]}"/>`
      h += `<rect x="${x * 10 + 9}" y="${y * 10 + 9}" width="42" height="42" rx="3" fill="var(--board-light)"/>`
    })
    TRACK.forEach(([x, y], k) => {
      const st = START.indexOf(k)
      h += cell(x, y, st >= 0 ? COL[st] : "#fff", `stroke="var(--board-dark)" stroke-width=".4"`)
      if (SAFE.has(k) && st < 0) h += `<circle cx="${x * 10 + 5}" cy="${y * 10 + 5}" r="2" fill="var(--board-dark)"/>`
    })
    HOME.forEach((cs, p) => cs.forEach(([x, y]) => { h += cell(x, y, COL[p], `stroke="var(--board-dark)" stroke-width=".4" fill-opacity=".55"`) }))
    h += `<polygon points="60,60 90,60 75,75" fill="${COL[2]}"/><polygon points="90,60 90,90 75,75" fill="${COL[3]}"/><polygon points="90,90 60,90 75,75" fill="${COL[0]}"/><polygon points="60,90 60,60 75,75" fill="${COL[1]}"/>`
    return h
  }
  const boardSvg = drawBoard()
  function where(p, s, i) {
    if (s < 0) { const [bx, by] = BASE[p]; return [bx * 10 + 20 + (i % 2) * 20, by * 10 + 20 + ((i / 2) | 0) * 20] }
    if (s === END) { const c = [[75, 84], [66, 75], [75, 66], [84, 75]][p]; return [c[0] + (i - 1.5) * 2.4, c[1]] }
    const [x, y] = s <= 50 ? TRACK[abs(p, s)] : HOME[p][s - 51]
    return [x * 10 + 5, y * 10 + 5]
  }
  function render() {
    const { G, ctx } = client.getState()
    const cur = +ctx.currentPlayer
    const mine = !ctx.gameover && cur === 0 && G.rolled
    const movable = mine ? new Set(targets(G, 0, G.die).map(m => m.i)) : new Set()
    // stack offsets for pieces sharing a square
    const seen = {}
    let pcs = ""
    G.pos.forEach((ps, p) => ps.forEach((s, i) => {
      let [cx, cy] = where(p, s, i)
      if (s >= 0 && s !== END) { const k = cx + "," + cy; const n = seen[k] = (seen[k] || 0) + 1; cx += (n - 1) * 1.6; cy -= (n - 1) * 1.6 }
      const mv = p === 0 && movable.has(i)
      pcs += `<g class="ld-pc${mv ? " mv" : ""}" data-i="${i}" data-p="${p}"><circle cx="${cx}" cy="${cy}" r="${s === END ? 1.6 : 3.6}" fill="${COL[p]}" stroke="var(--bg-000)" stroke-width=".8"/>${mv ? `<circle cx="${cx}" cy="${cy}" r="5" fill="none" stroke="var(--bg-000)" stroke-width=".6" stroke-dasharray="1.5 1"/>` : ""}</g>`
    }))
    $("svg").innerHTML = boardSvg + pcs
    $("svg").querySelectorAll(".ld-pc.mv").forEach(g => { g.onclick = () => client.moves.move(+g.dataset.i) })
    $("die").innerHTML = G.die ? icon("dice-" + G.die, "ld-die-ico") : ""
    $("die").style.color = COL[cur]
    $("roll").disabled = !!ctx.gameover || cur !== 0 || G.rolled
    let t
    if (ctx.gameover) t = ctx.gameover.winner === "0" ? "You win" : `${NAMES[+ctx.gameover.winner]} wins`
    else if (cur !== 0) t = `${NAMES[cur]}'s turn`
    else if (G.rolled) t = "Pick a piece"
    else t = G.last === "none" && G.die ? "No move. Roll again" : "Your roll"
    $("status").textContent = t
    $("players").innerHTML = NAMES.map((n, p) => `<li class="${p === cur && !ctx.gameover ? "on" : ""}"><i style="background:${COL[p]}"></i>${n}<span>${G.pos[p].filter(s => s === END).length} / 4</span></li>`).join("")
  }
  function bots() {
    clearTimeout(timer)
    const { G, ctx } = client.getState()
    if (ctx.gameover) return
    const cur = +ctx.currentPlayer
    if (cur === 0) {
      // only one way to move: do it for you
      if (G.rolled) { const t = targets(G, 0, G.die); if (t.length === 1 || new Set(t.map(m => m.to)).size === 1 && t.every(m => G.pos[0][m.i] === G.pos[0][t[0].i])) timer = setTimeout(() => client.moves.move(t[0].i), 450) }
      return
    }
    timer = setTimeout(() => {
      const { G } = client.getState()
      if (!G.rolled) client.moves.roll()
      else { const m = botPick(G, cur); if (m) client.moves.move(m.i) }
    }, 600)
  }
  function newGame() {
    clearTimeout(timer)
    if (client) client.stop()
    client = Client({ game: Ludo, numPlayers: 4, debug: false })
    client.start()
    client.subscribe(() => { render(); bots() })
  }
  $("roll").onclick = () => client.moves.roll()
  $("new").onclick = newGame
  newGame()
}
