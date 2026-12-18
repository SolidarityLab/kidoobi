// Falling Blocks: rotate and place falling pieces; full rows clear. Own code and look.
import { shell, store, rr, tone } from "./kit.js"
const SH = [[[0, 1], [1, 1], [2, 1], [3, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 1], [2, 1]], [[2, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]]]
export function mountFalling(root) {
  const CW = 10, CH = 20, S = 32, W = CW * S + 160, H = CH * S
  const k = shell(root, {
    w: W, h: H,
    panel: `<p class="status fb-status">← → move · ↑ rotate · ↓ drop</p>
      <div class="plo-meta"><span>Score <b class="fb-s">0</b></span><span>Lines <b class="fb-l">0</b></span><span>Best <b class="fb-b">0</b></span></div>`,
    touch: [["left", "chevron-left"], ["rotate", "rotate-ccw"], ["drop", "chevron-down"], ["right", "chevron-right"]],
    keymap: { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "rotate", KeyW: "rotate", ArrowDown: "soft", KeyS: "soft", Space: "drop" },
  })
  const { ctx, P, keys } = k
  const COLS = [P.accent, P.info, P.success, P.warning, P.danger, P.accentText, P.boardDark]
  let grid, cur, nxt, score, lines, level, fall, das, best = store.get("falling-best")
  k.$(".fb-b").textContent = best
  const piece = () => { const i = Math.floor(Math.random() * 7); return { i, c: SH[i].map(p => p.slice()), x: 3, y: -1 } }
  const ok = (c, x, y) => c.every(([a, b]) => a + x >= 0 && a + x < CW && b + y < CH && (b + y < 0 || !grid[b + y][a + x]))
  function reset() { grid = Array.from({ length: CH }, () => Array(CW).fill(null)); cur = piece(); nxt = piece(); score = 0; lines = 0; level = 1; fall = 0; hud() }
  const hud = () => { k.$(".fb-s").textContent = score; k.$(".fb-l").textContent = lines }
  function lock() {
    cur.c.forEach(([a, b]) => { if (b + cur.y >= 0) grid[b + cur.y][a + cur.x] = COLS[cur.i] })
    if (cur.c.some(([, b]) => b + cur.y < 0)) return over()
    let n = 0
    for (let y = CH - 1; y >= 0; y--) if (grid[y].every(Boolean)) { grid.splice(y, 1); grid.unshift(Array(CW).fill(null)); n++; y++ }
    if (n) { score += [0, 100, 300, 500, 800][n] * level; lines += n; level = 1 + Math.floor(lines / 10); tone(500 + n * 120, .15, "triangle") } else tone(200, .03, "square", .05)
    cur = nxt; nxt = piece(); hud()
    if (!ok(cur.c, cur.x, cur.y)) over()
  }
  function over() { k.running = false; if (score > best) { best = score; store.set("falling-best", best); k.$(".fb-b").textContent = best } k.overlay(`Score ${score}`, "Play again") }
  function rotate() {
    if (cur.i === 1) return
    const n = cur.i === 0 ? 4 : 3, c = cur.c.map(([a, b]) => [n - 1 - b, a])
    for (const dx of [0, -1, 1, -2, 2]) if (ok(c, cur.x + dx, cur.y)) { cur.c = c; cur.x += dx; return }
  }
  k.onKey = name => {
    if (!k.running) return
    if (name === "left" && ok(cur.c, cur.x - 1, cur.y)) cur.x--
    if (name === "right" && ok(cur.c, cur.x + 1, cur.y)) cur.x++
    if (name === "rotate") rotate()
    if (name === "drop") { while (ok(cur.c, cur.x, cur.y + 1)) { cur.y++; score += 2 } lock(); hud() }
    das = -0.17
  }
  function update(dt) {
    das += dt
    if (das > 0.05) { das = 0; if (keys.left && ok(cur.c, cur.x - 1, cur.y)) cur.x--; if (keys.right && ok(cur.c, cur.x + 1, cur.y)) cur.x++ }
    fall += dt * (keys.soft ? 20 : 1)
    const step = Math.max(0.06, 0.8 * Math.pow(0.85, level - 1))
    if (fall >= step) { fall = 0; if (ok(cur.c, cur.x, cur.y + 1)) { cur.y++; if (keys.soft) score++ } else lock() }
  }
  const cell = (x, y, c, a = 1, z = S) => { ctx.globalAlpha = a; ctx.fillStyle = c; rr(ctx, x + 2, y + 2, z - 4, z - 4, 6); ctx.fill(); ctx.globalAlpha = 1 }
  function draw() {
    ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = P.bg000; ctx.fillRect(0, 0, CW * S, H)
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (grid[y][x]) cell(x * S, y * S, grid[y][x]); else { ctx.fillStyle = P.bg100; ctx.fillRect(x * S + S / 2 - 1, y * S + S / 2 - 1, 2, 2) }
    if (k.running) { let gy = cur.y; while (ok(cur.c, cur.x, gy + 1)) gy++; cur.c.forEach(([a, b]) => { if (b + gy >= 0) cell((a + cur.x) * S, (b + gy) * S, COLS[cur.i], .2) }) }
    cur.c.forEach(([a, b]) => { if (b + cur.y >= 0) cell((a + cur.x) * S, (b + cur.y) * S, COLS[cur.i]) })
    ctx.fillStyle = P.inkSubtle; ctx.font = "700 16px Manrope, sans-serif"; ctx.textAlign = "left"; ctx.fillText("Next", CW * S + 24, 40)
    nxt.c.forEach(([a, b]) => cell(CW * S + 24 + a * S * .8, 60 + b * S * .8, COLS[nxt.i], 1, S * .8))
    ctx.fillText("Level", CW * S + 24, 200); ctx.fillStyle = P.ink; ctx.font = "800 28px Manrope, sans-serif"; ctx.fillText(level, CW * S + 24, 236)
  }
  k.loop(update, draw)
  k.onStart(() => { reset(); k.running = true; k.hide() })
  reset(); k.overlay("", "Start")
}
