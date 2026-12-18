// Checkers (English draughts): captures are compulsory, multi-jumps continue, reach the far row to crown. You against a bot. Own code.
import { store, tone } from "./kit.js"
// board: 64 cells; 1 = you (moves up), 2 = bot; +2 = king (3 / 4)
const own = (v, p) => v && (v - 1) % 2 === p - 1
const isK = v => v > 2
function movesFrom(b, i, p, onlyJumps) {
  const v = b[i], r = i >> 3, c = i & 7, dirs = isK(v) ? [-1, 1] : [p === 1 ? -1 : 1], res = []
  for (const dr of dirs) for (const dc of [-1, 1]) {
    const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc
    if (r2 >= 0 && r2 < 8 && c2 >= 0 && c2 < 8 && b[r1 * 8 + c1] && !own(b[r1 * 8 + c1], p) && !b[r2 * 8 + c2]) res.push({ f: i, t: r2 * 8 + c2, x: r1 * 8 + c1 })
    else if (!onlyJumps && r1 >= 0 && r1 < 8 && c1 >= 0 && c1 < 8 && !b[r1 * 8 + c1]) res.push({ f: i, t: r1 * 8 + c1 })
  }
  return res
}
function legal(b, p) {
  let all = []; for (let i = 0; i < 64; i++) if (own(b[i], p)) all.push(...movesFrom(b, i, p))
  const j = all.filter(m => m.x !== undefined); return j.length ? j : all
}
function apply(b, m, p) {
  const n = b.slice(); n[m.t] = n[m.f]; n[m.f] = 0; let crowned = false
  if (m.x !== undefined) n[m.x] = 0
  const row = m.t >> 3; if (!isK(n[m.t]) && ((p === 1 && row === 0) || (p === 2 && row === 7))) { n[m.t] += 2; crowned = true }
  return { n, more: m.x !== undefined && !crowned && movesFrom(n, m.t, p, true).length > 0 }
}
// full turns (with multi-jumps) for search
function turns(b, p) {
  const out = []
  const rec = (bb, ms, from) => {
    const opts = from === undefined ? legal(bb, p) : movesFrom(bb, from, p, true)
    for (const m of opts) { const { n, more } = apply(bb, m, p); if (more) rec(n, [...ms, m], m.t); else out.push({ b: n, ms: [...ms, m] }) }
  }
  rec(b, [], undefined); return out
}
const evalB = b => { let s = 0; for (const v of b) if (v) s += (own(v, 2) ? 1 : -1) * (isK(v) ? 3 : 1.8); return s }
function search(b, d, p, a, z) {
  const ts = turns(b, p); if (!ts.length) return p === 2 ? -100 : 100
  if (!d) return evalB(b)
  if (p === 2) { let v = -1e9; for (const t of ts) { v = Math.max(v, search(t.b, d - 1, 1, a, z)); a = Math.max(a, v); if (a >= z) break } return v }
  let v = 1e9; for (const t of ts) { v = Math.min(v, search(t.b, d - 1, 2, a, z)); z = Math.min(z, v); if (a >= z) break } return v
}
export function mountCheckers(root) {
  root.innerHTML = `
    <div class="play">
      <div class="board-wrap"><svg class="ck-board" viewBox="0 0 8 8" role="img" aria-label="Checkers board"></svg></div>
      <aside class="kd-panel panel">
        <p class="status ck-status">Your move</p>
        <div class="plo-meta"><span>W <b class="ck-w">0</b></span><span>L <b class="ck-l">0</b></span></div>
        <label class="kd-field">Level<select class="kd-select ck-level"><option value="2">Easy</option><option value="4" selected>Normal</option><option value="6">Hard</option></select></label>
        <div class="btns"><button class="kd-btn kd-btn-primary ck-new" data-i="rotate-ccw">New game</button></div>
        <p class="kd-subtle">Captures are compulsory.</p>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), svg = $(".ck-board")
  let b, sel, chain, over, busy, rec = store.get("checkers", { w: 0, l: 0 })
  function reset() { b = Array(64).fill(0); for (let i = 0; i < 64; i++) { const r = i >> 3, c = i & 7; if ((r + c) % 2) { if (r < 3) b[i] = 2; if (r > 4) b[i] = 1 } } sel = null; chain = null; over = false; busy = false; $(".ck-status").textContent = "Your move"; draw() }
  function draw() {
    const mine = chain !== null ? movesFrom(b, chain, 1, true) : legal(b, 1), tgt = sel !== null ? mine.filter(m => m.f === sel) : []
    let h = ""
    for (let i = 0; i < 64; i++) { const r = i >> 3, c = i & 7; h += `<rect x="${c}" y="${r}" width="1" height="1" fill="${(r + c) % 2 ? "var(--board-dark)" : "var(--board-light)"}" data-n="${i}"/>` }
    for (let i = 0; i < 64; i++) if (b[i]) {
      const r = i >> 3, c = i & 7, mv = !over && !busy && mine.some(m => m.f === i)
      h += `<g data-n="${i}" class="${mv ? "ck-mv" : ""}"><circle cx="${c + .5}" cy="${r + .5}" r=".38" fill="${own(b[i], 1) ? "var(--stone-white)" : "var(--stone-black)"}" stroke="${sel === i ? "var(--board-highlight)" : "rgba(0,0,0,.35)"}" stroke-width="${sel === i ? .08 : .03}"/>${isK(b[i]) ? `<circle cx="${c + .5}" cy="${r + .5}" r=".16" fill="none" stroke="${own(b[i], 1) ? "var(--accent-deep)" : "var(--accent)"}" stroke-width=".07"/>` : ""}</g>`
    }
    tgt.forEach(m => { h += `<circle cx="${(m.t & 7) + .5}" cy="${(m.t >> 3) + .5}" r=".14" fill="var(--board-highlight)" data-n="${m.t}"/>` })
    svg.innerHTML = h; $(".ck-w").textContent = rec.w; $(".ck-l").textContent = rec.l
  }
  function finish(win) { over = true; win ? rec.w++ : rec.l++; store.set("checkers", rec); $(".ck-status").textContent = win ? "You win" : "You lose"; draw() }
  function bot() {
    busy = true; $(".ck-status").textContent = "Thinking…"; draw()
    setTimeout(() => {
      const ts = turns(b, 2); if (!ts.length) { busy = false; return finish(true) }
      const d = +$(".ck-level").value; let best = -1e9, pick = ts[0]
      for (const t of ts) { const v = search(t.b, d - 1, 1, -1e9, 1e9) + Math.random() * .3; if (v > best) { best = v; pick = t } }
      b = pick.b; tone(260, .06, "square", .06); busy = false
      if (!legal(b, 1).length) return finish(false)
      $(".ck-status").textContent = "Your move"; draw()
    }, 200)
  }
  svg.addEventListener("click", e => {
    if (over || busy) return
    const n = +e.target.closest("[data-n]")?.dataset.n; if (isNaN(n)) return
    const mine = chain !== null ? movesFrom(b, chain, 1, true) : legal(b, 1)
    if (sel !== null) { const m = mine.find(m => m.f === sel && m.t === n); if (m) { const r = apply(b, m, 1); b = r.n; tone(400, .06, "square", .06); if (r.more) { chain = sel = m.t; $(".ck-status").textContent = "Keep jumping"; draw(); return } chain = null; sel = null; draw(); return bot() } }
    if (chain === null && mine.some(m => m.f === n)) sel = n; else if (chain === null) sel = null
    draw()
  })
  $(".ck-new").onclick = reset
  reset()
}
