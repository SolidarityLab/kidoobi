// Reversi: flank discs to flip them; most discs at the end wins. You (black) against a bot. Own code.
import { store, tone } from "./kit.js"
const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
const WT = [100, -20, 10, 5, 5, 10, -20, 100, -20, -50, -2, -2, -2, -2, -50, -20, 10, -2, 1, 1, 1, 1, -2, 10, 5, -2, 1, 0, 0, 1, -2, 5, 5, -2, 1, 0, 0, 1, -2, 5, 10, -2, 1, 1, 1, 1, -2, 10, -20, -50, -2, -2, -2, -2, -50, -20, 100, -20, 10, 5, 5, 10, -20, 100]
function flips(b, i, p) {
  if (b[i]) return []
  const r = i >> 3, c = i & 7, out = []
  for (const [dr, dc] of DIRS) { const line = []; let rr = r + dr, cc = c + dc; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === 3 - p) { line.push(rr * 8 + cc); rr += dr; cc += dc } if (line.length && rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === p) out.push(...line) }
  return out
}
const moves = (b, p) => { const m = []; for (let i = 0; i < 64; i++) { const f = flips(b, i, p); if (f.length) m.push({ i, f }) } return m }
const play = (b, m, p) => { const n = b.slice(); n[m.i] = p; m.f.forEach(j => n[j] = p); return n }
const score = (b, p) => { let s = 0; for (let i = 0; i < 64; i++) if (b[i]) s += (b[i] === p ? 1 : -1) * WT[i]; return s + (moves(b, p).length - moves(b, 3 - p).length) * 3 }
function search(b, d, p, me, a, z) {
  const ms = moves(b, p)
  if (!d || (!ms.length && !moves(b, 3 - p).length)) { if (!ms.length && !moves(b, 3 - p).length) { const n = b.filter(x => x === me).length - b.filter(x => x === 3 - me).length; return n * 1000 } return score(b, me) }
  if (!ms.length) return search(b, d - 1, 3 - p, me, a, z)
  if (p === me) { let v = -1e9; for (const m of ms) { v = Math.max(v, search(play(b, m, p), d - 1, 3 - p, me, a, z)); a = Math.max(a, v); if (a >= z) break } return v }
  let v = 1e9; for (const m of ms) { v = Math.min(v, search(play(b, m, p), d - 1, 3 - p, me, a, z)); z = Math.min(z, v); if (a >= z) break } return v
}
export function mountReversi(root) {
  root.innerHTML = `
    <div class="play">
      <div class="board-wrap"><svg class="rv-board" viewBox="0 0 8 8" role="img" aria-label="Reversi board"></svg></div>
      <aside class="kd-panel panel">
        <p class="status rv-status">Your move</p>
        <div class="plo-meta"><span>You <b class="rv-b">2</b></span><span>Bot <b class="rv-wc">2</b></span></div>
        <div class="plo-meta"><span>Wins <b class="rv-w">0</b></span><span>Losses <b class="rv-l">0</b></span></div>
        <label class="kd-field">Level<select class="kd-select rv-level"><option value="1">Easy</option><option value="3" selected>Normal</option><option value="5">Hard</option></select></label>
        <div class="btns"><button class="kd-btn kd-btn-primary rv-new" data-i="rotate-ccw">New game</button></div>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), svg = $(".rv-board")
  let b, over, busy, last = -1, rec = store.get("reversi", { w: 0, l: 0 })
  function draw() {
    const ms = !over && !busy ? moves(b, 1) : []
    let h = `<rect width="8" height="8" fill="var(--accent-deep)"/>`
    for (let i = 1; i < 8; i++) h += `<path d="M${i} 0V8M0 ${i}H8" stroke="var(--bg-100)" stroke-width=".03"/>`
    for (let i = 0; i < 64; i++) { const x = (i & 7) + .5, y = (i >> 3) + .5; if (b[i]) h += `<circle cx="${x}" cy="${y}" r=".4" fill="${b[i] === 1 ? "var(--stone-black)" : "var(--stone-white)"}"${i === last ? ' stroke="var(--board-highlight)" stroke-width=".06"' : ""}/>` }
    ms.forEach(m => { h += `<circle cx="${(m.i & 7) + .5}" cy="${(m.i >> 3) + .5}" r=".12" fill="var(--bg-100)" opacity=".6"/>` })
    for (let i = 0; i < 64; i++) h += `<rect x="${i & 7}" y="${i >> 3}" width="1" height="1" fill="transparent" data-n="${i}"/>`
    svg.innerHTML = h
    $(".rv-b").textContent = b.filter(x => x === 1).length; $(".rv-wc").textContent = b.filter(x => x === 2).length; $(".rv-w").textContent = rec.w; $(".rv-l").textContent = rec.l
  }
  function end() {
    over = true; const a = b.filter(x => x === 1).length, c = b.filter(x => x === 2).length
    if (a !== c) { a > c ? rec.w++ : rec.l++; store.set("reversi", rec) }
    $(".rv-status").textContent = a === c ? "Draw" : a > c ? "You win" : "Bot wins"; draw()
  }
  function bot() {
    busy = true; $(".rv-status").textContent = "Thinking…"; draw()
    setTimeout(() => {
      const ms = moves(b, 2)
      if (ms.length) { const d = +$(".rv-level").value; let best = -1e9, pick = ms[0]; for (const m of ms) { const v = search(play(b, m, 2), d - 1, 1, 2, -1e9, 1e9) + Math.random(); if (v > best) { best = v; pick = m } } b = play(b, pick, 2); last = pick.i; tone(280, .05, "square", .05) }
      busy = false
      if (!moves(b, 1).length) { if (!moves(b, 2).length) return end(); $(".rv-status").textContent = "You must pass"; draw(); return setTimeout(bot, 900) }
      $(".rv-status").textContent = "Your move"; draw()
    }, 250)
  }
  svg.addEventListener("click", e => {
    if (over || busy) return
    const n = +e.target.closest("[data-n]")?.dataset.n; if (isNaN(n)) return
    const f = flips(b, n, 1); if (!f.length) return
    b = play(b, { i: n, f }, 1); last = n; tone(420, .05, "square", .05)
    if (!moves(b, 2).length) { if (!moves(b, 1).length) return end(); $(".rv-status").textContent = "Bot passes"; draw(); return }
    bot()
  })
  function reset() { b = Array(64).fill(0); b[27] = b[36] = 2; b[28] = b[35] = 1; over = false; busy = false; last = -1; $(".rv-status").textContent = "Your move"; draw() }
  $(".rv-new").onclick = reset
  reset()
}
