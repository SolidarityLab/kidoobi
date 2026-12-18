// Stack: drop the sliding block onto the tower; whatever hangs over is cut off. Own code.
import { shell, store, tone } from "./kit.js"
export function mountStack(root) {
  const W = 500, H = 700, BH = 36
  const k = shell(root, {
    w: W, h: H,
    hud: `<span>Height <b class="st-h">0</b></span><span>Perfect <b class="st-p">0</b></span>`,
    panel: `<p class="status st-status">Tap or Space to drop</p><div class="plo-meta"><span>Best <b class="st-b">0</b></span></div>`,
    keymap: { Space: "drop", Enter: "drop", ArrowDown: "drop" },
  })
  const { ctx, P } = k
  const COLS = [P.accent, P.info, P.success, P.warning, P.accentText, P.boardDark]
  let tower, mov, dir, speed, cam, perfect, falls, best = store.get("stack-best")
  k.$(".st-b").textContent = best
  function reset() { tower = [{ x: 100, w: 300 }]; perfect = 0; falls = []; cam = 0; next(); hud() }
  function next() { const t = tower[tower.length - 1]; dir = tower.length % 2 ? 1 : -1; mov = { x: dir > 0 ? -t.w : W, w: t.w }; speed = 220 + tower.length * 9 }
  const hud = () => { k.$(".st-h").textContent = tower.length - 1; k.$(".st-p").textContent = perfect }
  function drop() {
    if (!k.running) return
    const t = tower[tower.length - 1], l = Math.max(t.x, mov.x), r = Math.min(t.x + t.w, mov.x + mov.w)
    if (r <= l) { falls.push({ ...mov, y: tower.length, vy: 0 }); return over() }
    if (Math.abs(mov.x - t.x) < 5) { tower.push({ x: t.x, w: t.w }); perfect++; tone(880, .1, "triangle") }
    else { if (mov.x < l) falls.push({ x: mov.x, w: l - mov.x, y: tower.length, vy: 0 }); if (mov.x + mov.w > r) falls.push({ x: r, w: mov.x + mov.w - r, y: tower.length, vy: 0 }); tower.push({ x: l, w: r - l }); tone(420 + tower.length * 8, .06, "square", .06) }
    hud(); next()
  }
  function over() { k.running = false; const h = tower.length - 1; if (h > best) { best = h; store.set("stack-best", best); k.$(".st-b").textContent = best } k.overlay(`Height ${h}`, "Play again") }
  k.onKey = n => { if (n === "drop") drop() }
  k.canvas.addEventListener("pointerdown", drop)
  function update(dt) { mov.x += dir * speed * dt; if (mov.x > W) dir = -1; if (mov.x + mov.w < 0) dir = 1 }
  function draw() {
    const target = Math.max(0, tower.length - 12) * BH; cam += (target - cam) * .1
    ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, W, H)
    const y = i => H - 40 - (i + 1) * BH + cam
    tower.forEach((t, i) => { ctx.fillStyle = COLS[i % COLS.length]; ctx.fillRect(t.x, y(i), t.w, BH - 3) })
    falls.forEach(f => { f.vy += 0.6; f.y -= f.vy * .05; ctx.globalAlpha = .7; ctx.fillStyle = P.inkSubtle; ctx.fillRect(f.x, y(f.y), f.w, BH - 3); ctx.globalAlpha = 1 })
    falls = falls.filter(f => y(f.y) < H + 50)
    if (k.running) { ctx.fillStyle = COLS[tower.length % COLS.length]; ctx.fillRect(mov.x, y(tower.length), mov.w, BH - 3) }
    ctx.fillStyle = P.bg300; ctx.fillRect(0, H - 40 + cam, W, 40)
  }
  k.loop(update, draw)
  k.onStart(() => { reset(); k.running = true; k.hide() })
  reset(); k.overlay("", "Start")
}
