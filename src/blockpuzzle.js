// Block Puzzle: drag pieces onto an 8×8 grid; full rows and columns clear. Own code.
import { shell, store, rr, tone } from "./kit.js"
const SHAPES = [
  [[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
  [[0, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], [[2, 0], [2, 1], [2, 2], [1, 2], [0, 2]], [[0, 0], [1, 0], [2, 0], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [0, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]],
]
export function mountBlockPuzzle(root) {
  const N = 8, C = 56, G = 16, W = N * C + 2 * G, TRAY = 200, H = W + TRAY
  const k = shell(root, {
    w: W, h: H,
    panel: `<p class="status bp-status">Drag a piece onto the grid</p>
      <div class="plo-meta"><span>Score <b class="bp-s">0</b></span><span>Best <b class="bp-b">0</b></span></div>`,
    start: "New game",
  })
  const { ctx, P } = k
  const COLS = [P.accent, P.info, P.success, P.warning, P.boardDark, P.accentText]
  let grid, tray, score, drag = null, flash = [], best = store.get("blocks-best")
  k.$(".bp-b").textContent = best
  const deal = () => { tray = [0, 1, 2].map(() => ({ s: SHAPES[Math.floor(Math.random() * SHAPES.length)], c: COLS[Math.floor(Math.random() * COLS.length)] })) }
  const fits = (s, gx, gy) => s.every(([x, y]) => gx + x >= 0 && gy + y >= 0 && gx + x < N && gy + y < N && !grid[gy + y][gx + x])
  const anyFit = p => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(p.s, x, y)) return true; return false }
  const size = s => [Math.max(...s.map(p => p[0])) + 1, Math.max(...s.map(p => p[1])) + 1]
  const slot = i => ({ x: W / 6 + i * W / 3, y: W + TRAY / 2 })
  function reset() { grid = Array.from({ length: N }, () => Array(N).fill(null)); score = 0; deal(); k.$(".bp-s").textContent = 0; k.$(".bp-status").textContent = "Drag a piece onto the grid"; k.running = true }
  function place(p, gx, gy) {
    p.s.forEach(([x, y]) => { grid[gy + y][gx + x] = p.c }); score += p.s.length
    const rows = [], cols = []
    for (let i = 0; i < N; i++) { if (grid[i].every(Boolean)) rows.push(i); if (grid.every(r => r[i])) cols.push(i) }
    rows.forEach(r => { for (let x = 0; x < N; x++) { flash.push({ x, y: r, a: 1 }); grid[r][x] = null } })
    cols.forEach(c => { for (let y = 0; y < N; y++) { flash.push({ x: c, y, a: 1 }); grid[y][c] = null } })
    const lines = rows.length + cols.length
    if (lines) { score += 10 * lines * lines; tone(520 + lines * 120, .18, "triangle") } else tone(300, .05, "square", .06)
    tray[tray.indexOf(p)] = null
    if (tray.every(t => !t)) deal()
    k.$(".bp-s").textContent = score
    if (score > best) { best = score; store.set("blocks-best", best); k.$(".bp-b").textContent = best }
    if (!tray.some(t => t && anyFit(t))) { k.running = false; k.$(".bp-status").textContent = "No moves left"; k.overlay(`Score ${score}`, "New game") }
  }
  const cell = (pt, p) => { const [w, h] = size(p.s); return [Math.round((pt.x - G) / C - w / 2), Math.round((pt.y - 70 - G) / C - h / 2)] }
  k.canvas.style.touchAction = "none"
  k.canvas.addEventListener("pointerdown", e => {
    if (!k.running) return
    const pt = k.point(e)
    tray.forEach((p, i) => { if (p && pt.y > W && Math.abs(pt.x - slot(i).x) < W / 6) { drag = { p, pt }; k.canvas.setPointerCapture(e.pointerId) } })
  })
  k.canvas.addEventListener("pointermove", e => { if (drag) drag.pt = k.point(e) })
  k.canvas.addEventListener("pointerup", () => {
    if (!drag) return
    const [gx, gy] = cell(drag.pt, drag.p)
    if (fits(drag.p.s, gx, gy)) place(drag.p, gx, gy)
    drag = null
  })
  function piece(p, cx, cy, c, alpha = 1) {
    const [w, h] = size(p.s); ctx.globalAlpha = alpha; ctx.fillStyle = p.c
    p.s.forEach(([x, y]) => { rr(ctx, cx + (x - w / 2) * c + 2, cy + (y - h / 2) * c + 2, c - 4, c - 4, c / 7); ctx.fill() })
    ctx.globalAlpha = 1
  }
  function draw() {
    ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, W, H)
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { ctx.fillStyle = grid[y][x] || P.bg200; rr(ctx, G + x * C + 2, G + y * C + 2, C - 4, C - 4, 8); ctx.fill() }
    flash.forEach(f => { f.a -= .05; ctx.globalAlpha = Math.max(0, f.a); ctx.fillStyle = P.ink; rr(ctx, G + f.x * C + 2, G + f.y * C + 2, C - 4, C - 4, 8); ctx.fill(); ctx.globalAlpha = 1 }); flash = flash.filter(f => f.a > 0)
    if (drag) {
      const [gx, gy] = cell(drag.pt, drag.p)
      if (fits(drag.p.s, gx, gy)) { ctx.globalAlpha = .35; ctx.fillStyle = drag.p.c; drag.p.s.forEach(([x, y]) => { rr(ctx, G + (gx + x) * C + 2, G + (gy + y) * C + 2, C - 4, C - 4, 8); ctx.fill() }); ctx.globalAlpha = 1 }
    }
    tray.forEach((p, i) => { if (p && (!drag || drag.p !== p)) { const s = slot(i); piece(p, s.x, s.y, 30, k.running && !anyFit(p) ? .3 : 1) } })
    if (drag) piece(drag.p, drag.pt.x, drag.pt.y - 70, C)
  }
  k.loop(() => {}, draw)
  k.onStart(() => { reset(); k.hide() })
  reset(); k.hide()
}
