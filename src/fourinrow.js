// Four in a Row: drop discs, connect four. You against a bot (alpha-beta search). Own code.
import { store, tone } from "./kit.js"
const C = 7, R = 6
const lines = (() => { const L = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const l = []; for (let k = 0; k < 4; k++) { const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || rr >= R || cc < 0 || cc >= C) break; l.push(rr * C + cc) } if (l.length === 4) L.push(l) } return L })()
const win = b => { for (const l of lines) { const v = b[l[0]]; if (v && l.every(i => b[i] === v)) return { p: v, l } } return b.every(Boolean) ? { p: 0 } : null }
const drop = (b, c) => { for (let r = R - 1; r >= 0; r--) if (!b[r * C + c]) return r * C + c; return -1 }
function score(b, me) {
  let s = 0
  for (const l of lines) { const m = l.filter(i => b[i] === me).length, o = l.filter(i => b[i] === 3 - me).length; if (m && !o) s += [0, 1, 4, 20][m] || 0; if (o && !m) s -= [0, 1, 5, 40][o] || 0 }
  for (let r = 0; r < R; r++) if (b[r * C + 3] === me) s += 2
  return s
}
function search(b, depth, a, z, me, turn) {
  const w = win(b)
  if (w) return w.p === 0 ? 0 : w.p === me ? 10000 + depth : -10000 - depth
  if (!depth) return score(b, me)
  const order = [3, 2, 4, 1, 5, 0, 6]
  if (turn === me) { let v = -Infinity; for (const c of order) { const i = drop(b, c); if (i < 0) continue; b[i] = turn; v = Math.max(v, search(b, depth - 1, a, z, me, 3 - turn)); b[i] = 0; a = Math.max(a, v); if (a >= z) break } return v }
  let v = Infinity; for (const c of order) { const i = drop(b, c); if (i < 0) continue; b[i] = turn; v = Math.min(v, search(b, depth - 1, a, z, me, 3 - turn)); b[i] = 0; z = Math.min(z, v); if (a >= z) break } return v
}
export function bestColumn(b, me, depth) {
  let best = -Infinity, col = 3
  for (const c of [3, 2, 4, 1, 5, 0, 6]) { const i = drop(b, c); if (i < 0) continue; b[i] = me; const v = search(b, depth - 1, -Infinity, Infinity, me, 3 - me) + Math.random() * .5; b[i] = 0; if (v > best) { best = v; col = c } }
  return col
}
export function mountFourInRow(root) {
  root.innerHTML = `
    <div class="play">
      <div class="board-wrap"><svg class="fr-board" viewBox="0 0 ${C * 100} ${R * 100}" role="img" aria-label="Four in a Row board"></svg></div>
      <aside class="kd-panel panel">
        <p class="status fr-status">Your move</p>
        <div class="plo-meta"><span>W <b class="fr-w">0</b></span><span>D <b class="fr-d">0</b></span><span>L <b class="fr-l">0</b></span></div>
        <label class="kd-field">Level<select class="kd-select fr-level"><option value="2">Easy</option><option value="4" selected>Normal</option><option value="7">Hard</option></select></label>
        <div class="btns"><button class="kd-btn kd-btn-primary fr-new" data-i="rotate-ccw">New game</button></div>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), svg = $(".fr-board")
  let b, turn, over, rec = store.get("four", { w: 0, d: 0, l: 0 })
  function draw(w) {
    let h = `<rect width="${C * 100}" height="${R * 100}" rx="24" fill="var(--accent-deep)"/>`
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const v = b[r * C + c], hl = w && w.l && w.l.includes(r * C + c)
      h += `<circle cx="${c * 100 + 50}" cy="${r * 100 + 50}" r="38" fill="${v === 1 ? "var(--accent-text)" : v === 2 ? "var(--warning)" : "var(--bg-100)"}" ${hl ? 'stroke="var(--ink)" stroke-width="8"' : ""}/>`
    }
    for (let c = 0; c < C; c++) h += `<rect class="fr-col" data-c="${c}" x="${c * 100}" y="0" width="100" height="${R * 100}" fill="transparent"/>`
    svg.innerHTML = h
    ;["w", "d", "l"].forEach(k => $(".fr-" + k).textContent = rec[k])
  }
  function end(w) {
    over = true; rec[w.p === 0 ? "d" : w.p === 1 ? "w" : "l"]++; store.set("four", rec)
    $(".fr-status").textContent = w.p === 0 ? "Draw" : w.p === 1 ? "You win" : "You lose"; draw(w)
  }
  function bot() {
    $(".fr-status").textContent = "Thinking…"
    setTimeout(() => {
      const i = drop(b, bestColumn(b, 2, +$(".fr-level").value)); b[i] = 2; tone(260, .06, "square", .06)
      const w = win(b); if (w) return end(w)
      turn = 1; $(".fr-status").textContent = "Your move"; draw()
    }, 250)
  }
  svg.addEventListener("click", e => {
    const c = e.target.closest(".fr-col"); if (!c || over || turn !== 1) return
    const i = drop(b, +c.dataset.c); if (i < 0) return
    b[i] = 1; tone(400, .06, "square", .06); const w = win(b); draw()
    if (w) return end(w)
    turn = 2; bot()
  })
  function reset() { b = Array(C * R).fill(0); turn = 1; over = false; $(".fr-status").textContent = "Your move"; draw() }
  $(".fr-new").onclick = reset
  reset()
}
