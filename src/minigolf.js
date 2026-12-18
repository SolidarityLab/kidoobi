// Mini Golf: drag back from the ball and release to putt. Six holes, fewest strokes wins. Own code and course.
import { shell, store, tone } from "./kit.js"
const HOLES = [
  { b: [300, 700], h: [300, 140], w: [] },
  { b: [140, 700], h: [460, 140], w: [[0, 380, 400, 30]] },
  { b: [300, 720], h: [300, 110], w: [[150, 300, 300, 30], [0, 520, 220, 30], [380, 520, 220, 30]] },
  { b: [100, 720], h: [500, 720], w: [[250, 200, 30, 600]] },
  { b: [300, 720], h: [300, 120], w: [[120, 220, 30, 30], [300, 260, 30, 30], [450, 220, 30, 30], [200, 420, 30, 30], [380, 420, 30, 30]], m: [[300, 360, 1]] },
  { b: [520, 720], h: [80, 100], w: [[0, 260, 460, 26], [140, 500, 460, 26]] },
]
export function mountMiniGolf(root) {
  const W = 600, H = 800, R = 11, HR = 19
  const k = shell(root, {
    w: W, h: H,
    hud: `<span>Hole <b class="mg-h">1</b>/6</span><span>Strokes <b class="mg-s">0</b></span><span>Total <b class="mg-t">0</b></span>`,
    panel: `<p class="status mg-status">Drag back from the ball, release to putt</p><div class="plo-meta"><span>Best round <b class="mg-b">–</b></span></div><ol class="mg-card"></ol>`,
  })
  const { ctx, P } = k
  let hole, ball, strokes, card, aim, mover, best = store.get("golf-best", 0)
  k.$(".mg-b").textContent = best || "–"
  const walls = () => [[0, 0, W, 20], [0, H - 20, W, 20], [0, 0, 20, H], [W - 20, 0, 20, H], ...HOLES[hole].w]
  function load() { const L = HOLES[hole]; ball = { x: L.b[0], y: L.b[1], vx: 0, vy: 0, in: false }; strokes = 0; mover = L.m ? { x: L.m[0][0], d: 1 } : null; hud() }
  function reset() { hole = 0; card = []; load() }
  const hud = () => { k.$(".mg-h").textContent = hole + 1; k.$(".mg-s").textContent = strokes; k.$(".mg-t").textContent = card.reduce((a, b) => a + b, 0) + strokes; k.$(".mg-card").innerHTML = card.map((s, i) => `<li>Hole ${i + 1}: ${s}</li>`).join("") }
  const moving = () => Math.hypot(ball.vx, ball.vy) > 4
  k.canvas.style.touchAction = "none"
  k.canvas.addEventListener("pointerdown", e => { if (!k.running || moving() || ball.in) return; aim = k.point(e); k.canvas.setPointerCapture(e.pointerId) })
  k.canvas.addEventListener("pointermove", e => { if (aim) aim = k.point(e) })
  k.canvas.addEventListener("pointerup", () => {
    if (!aim) return
    const dx = ball.x - aim.x, dy = ball.y - aim.y, L = Math.min(240, Math.hypot(dx, dy)); aim = null
    if (L < 8) return
    const a = Math.atan2(dy, dx); ball.vx = Math.cos(a) * L * 4.2; ball.vy = Math.sin(a) * L * 4.2; strokes++; tone(260, .05, "triangle", .08); hud()
  })
  function rects() { const r = walls().slice(); if (mover) r.push([mover.x - 60, HOLES[hole].m[0][1], 120, 22]); return r }
  function update(dt) {
    if (mover) { mover.x += mover.d * 140 * dt; if (mover.x > W - 100) mover.d = -1; if (mover.x < 100) mover.d = 1 }
    if (ball.in) return
    const steps = 4
    for (let s = 0; s < steps; s++) {
      ball.x += ball.vx * dt / steps; ball.y += ball.vy * dt / steps
      for (const [x, y, w, h] of rects()) {
        const cx = Math.max(x, Math.min(ball.x, x + w)), cy = Math.max(y, Math.min(ball.y, y + h)), d = Math.hypot(ball.x - cx, ball.y - cy)
        if (d < R) { const nx = d ? (ball.x - cx) / d : 0, ny = d ? (ball.y - cy) / d : -1; ball.x = cx + nx * R; ball.y = cy + ny * R; const dot = ball.vx * nx + ball.vy * ny; if (dot < 0) { ball.vx -= 1.8 * dot * nx; ball.vy -= 1.8 * dot * ny; tone(180, .03, "square", .04) } }
      }
    }
    const f = Math.pow(.42, dt); ball.vx *= f; ball.vy *= f
    if (!moving()) { ball.vx = ball.vy = 0 }
    const [hx, hy] = HOLES[hole].h, sp = Math.hypot(ball.vx, ball.vy), dh = Math.hypot(ball.x - hx, ball.y - hy)
    if (dh < HR - 4 && sp < 520) { ball.in = true; ball.x = hx; ball.y = hy; tone(660, .2, "triangle"); setTimeout(sunk, 700) }
  }
  function sunk() {
    card.push(strokes)
    if (hole === HOLES.length - 1) { const t = card.reduce((a, b) => a + b, 0); k.running = false; if (!best || t < best) { best = t; store.set("golf-best", best); k.$(".mg-b").textContent = best } strokes = 0; hud(); k.overlay(`${t} strokes`, "Play again"); return }
    hole++; load()
  }
  function draw() {
    ctx.fillStyle = "#2c3a33"; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = "#33463c"; for (let y = 0; y < H; y += 40) if ((y / 40) % 2) ctx.fillRect(0, y, W, 40)
    ctx.fillStyle = P.accentDeep; rects().forEach(([x, y, w, h]) => ctx.fillRect(x, y, w, h))
    const [hx, hy] = HOLES[hole].h
    ctx.fillStyle = "#111014"; ctx.beginPath(); ctx.arc(hx, hy, HR, 0, 7); ctx.fill()
    ctx.strokeStyle = P.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, hy - 60); ctx.stroke(); ctx.fillStyle = P.warning; ctx.beginPath(); ctx.moveTo(hx, hy - 60); ctx.lineTo(hx + 30, hy - 50); ctx.lineTo(hx, hy - 40); ctx.fill()
    if (!ball.in) { ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(ball.x, ball.y, R, 0, 7); ctx.fill() }
    if (aim) {
      const dx = ball.x - aim.x, dy = ball.y - aim.y, L = Math.min(240, Math.hypot(dx, dy)), a = Math.atan2(dy, dx)
      ctx.strokeStyle = L > 180 ? P.danger : P.accentText; ctx.lineWidth = 4; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(ball.x + Math.cos(a) * L, ball.y + Math.sin(a) * L); ctx.stroke(); ctx.setLineDash([])
    }
  }
  k.loop(update, draw)
  k.onStart(() => { reset(); k.running = true; k.hide() })
  reset(); k.overlay("", "Start")
}
