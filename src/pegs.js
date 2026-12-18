// Peg Solitaire: jump a peg over a neighbour into an empty hole and remove it. Finish with one peg, ideally in the centre. Own code.
import { store, tone } from "./kit.js"
const ON = (r, c) => (r >= 2 && r <= 4) || (c >= 2 && c <= 4)
export function mountPegs(root) {
  root.innerHTML = `
    <div class="play">
      <div class="board-wrap"><svg class="pg-board" viewBox="0 0 7 7" role="img" aria-label="Peg solitaire board"></svg></div>
      <aside class="kd-panel panel">
        <p class="status pgs-status">Jump to remove pegs</p>
        <div class="plo-meta"><span>Pegs <b class="pgs-n">32</b></span><span>Best <b class="pgs-b">–</b></span></div>
        <div class="btns"><button class="kd-btn kd-btn-primary pgs-new" data-i="rotate-ccw">New game</button><button class="kd-btn pgs-undo" data-i="undo-2">Undo</button></div>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), svg = $(".pg-board")
  let b, sel, hist, best = store.get("pegs-best", 0)
  const idx = (r, c) => r * 7 + c
  const jumps = i => { const r = Math.floor(i / 7), c = i % 7, out = []; for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc; if (r2 >= 0 && r2 < 7 && c2 >= 0 && c2 < 7 && ON(r2, c2) && b[idx(r1, c1)] && !b[idx(r2, c2)]) out.push({ t: idx(r2, c2), x: idx(r1, c1) }) } return out }
  function draw() {
    const tg = sel !== null ? jumps(sel) : []
    let h = `<rect x="0" y="2" width="7" height="3" rx=".5" fill="var(--bg-200)"/><rect x="2" y="0" width="3" height="7" rx=".5" fill="var(--bg-200)"/>`
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (ON(r, c)) {
      const i = idx(r, c), t = tg.some(m => m.t === i)
      h += `<circle cx="${c + .5}" cy="${r + .5}" r=".18" fill="var(--bg-000)"/>`
      if (b[i]) h += `<circle cx="${c + .5}" cy="${r + .5}" r=".36" fill="${sel === i ? "var(--accent-text)" : "var(--accent)"}" ${sel === i ? 'stroke="var(--ink)" stroke-width=".06"' : ""}/>`
      if (t) h += `<circle cx="${c + .5}" cy="${r + .5}" r=".22" fill="var(--board-highlight)"/>`
      h += `<rect x="${c}" y="${r}" width="1" height="1" fill="transparent" data-n="${i}"/>`
    }
    svg.innerHTML = h
    const n = b.filter(Boolean).length; $(".pgs-n").textContent = n; $(".pgs-b").textContent = best || "–"
    if (!b.some((v, i) => v && jumps(i).length)) {
      $(".pgs-status").textContent = n === 1 ? (b[24] ? "Perfect: one peg in the centre" : "One peg left") : `No moves · ${n} pegs left`
      if (!best || n < best) { best = n; store.set("pegs-best", best); $(".pgs-b").textContent = best }
    } else $(".pgs-status").textContent = "Jump to remove pegs"
  }
  svg.addEventListener("click", e => {
    const i = +e.target.closest("[data-n]")?.dataset.n; if (isNaN(i)) return
    if (sel !== null) { const m = jumps(sel).find(m => m.t === i); if (m) { hist.push(b.slice()); b[m.t] = 1; b[m.x] = 0; b[sel] = 0; sel = null; tone(440, .05, "triangle", .06); return draw() } }
    sel = b[i] && jumps(i).length ? i : null; draw()
  })
  function reset() { b = Array(49).fill(0); for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (ON(r, c)) b[idx(r, c)] = 1; b[24] = 0; sel = null; hist = []; draw() }
  $(".pgs-new").onclick = reset
  $(".pgs-undo").onclick = () => { if (hist.length) { b = hist.pop(); sel = null; draw() } }
  reset()
}
