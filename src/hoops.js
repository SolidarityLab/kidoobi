// Hoops: drag back from the ball and let go to shoot. Score as many baskets as you can in 60 seconds. Own code.
import { shell, store, tone } from "./kit.js"
export function mountHoops(root) {
  const W = 600, H = 700, R = 22, G = 1400, T = 60
  const k = shell(root, {
    w: W, h: H,
    hud: `<span>Time <b class="hp2-t">${T}</b></span><span>Score <b class="hp2-s">0</b></span><span>Streak <b class="hp2-k">0</b></span>`,
    panel: `<p class="status hp2-status">Drag back and release</p><div class="plo-meta"><span>Best <b class="hp2-b">0</b></span></div>`,
  })
  const { ctx, P } = k
  let ball, hoop, aim, time, score, streak, scored, best = store.get("hoops-best")
  k.$(".hp2-b").textContent = best
  const home = () => ({ x: 120 + Math.random() * 360, y: H - 90, vx: 0, vy: 0, fly: false })
  function newHoop() { hoop = { x: 140 + Math.random() * 320, y: 170 + Math.random() * 140, w: 90 } }
  function reset() { ball = home(); newHoop(); time = T; score = 0; streak = 0; aim = null; hud() }
  const hud = () => { k.$(".hp2-t").textContent = Math.max(0, Math.ceil(time)); k.$(".hp2-s").textContent = score; k.$(".hp2-k").textContent = streak }
  k.canvas.style.touchAction = "none"
  k.canvas.addEventListener("pointerdown", e => { if (!k.running || ball.fly) return; const p = k.point(e); if (Math.hypot(p.x - ball.x, p.y - ball.y) < 120) { aim = { x: p.x, y: p.y }; k.canvas.setPointerCapture(e.pointerId) } })
  k.canvas.addEventListener("pointermove", e => { if (aim) { const p = k.point(e); aim = p } })
  k.canvas.addEventListener("pointerup", () => {
    if (!aim) return
    const dx = ball.x - aim.x, dy = ball.y - aim.y, L = Math.min(220, Math.hypot(dx, dy))
    if (L > 20) { const a = Math.atan2(dy, dx); ball.vx = Math.cos(a) * L * 6.4; ball.vy = Math.sin(a) * L * 6.4; ball.fly = true; scored = false; tone(300, .05, "triangle", .06) }
    aim = null
  })
  function update(dt) {
    time -= dt
    if (ball.fly) {
      const prevY = ball.y
      ball.vy += G * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt
      const rimL = hoop.x - hoop.w / 2, rimR = hoop.x + hoop.w / 2
      for (const rx of [rimL, rimR]) { const d = Math.hypot(ball.x - rx, ball.y - hoop.y); if (d < R + 4) { const nx = (ball.x - rx) / d, ny = (ball.y - hoop.y) / d, dot = ball.vx * nx + ball.vy * ny; if (dot < 0) { ball.vx -= 1.7 * dot * nx; ball.vy -= 1.7 * dot * ny; tone(180, .04, "square", .05) } } }
      if (!scored && ball.vy > 0 && prevY < hoop.y && ball.y >= hoop.y && ball.x > rimL + 4 && ball.x < rimR - 4) { scored = true; streak++; score += streak >= 3 ? 2 : 1; tone(780, .15, "triangle"); hud() }
      if (ball.x < R) { ball.x = R; ball.vx *= -.6 } if (ball.x > W - R) { ball.x = W - R; ball.vx *= -.6 }
      if (ball.y > H + 60) { if (!scored) streak = 0; else newHoop(); ball = home(); hud() }
    }
    if (time <= 0) { k.running = false; if (score > best) { best = score; store.set("hoops-best", best); k.$(".hp2-b").textContent = best } k.overlay(`Score ${score}`, "Play again") }
    hud()
  }
  function draw() {
    ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = P.bg200; ctx.fillRect(0, H - 60, W, 60)
    // backboard and net
    ctx.fillStyle = P.bg300; ctx.fillRect(hoop.x - 70, hoop.y - 110, 140, 90); ctx.strokeStyle = P.inkSubtle; ctx.lineWidth = 3; ctx.strokeRect(hoop.x - 30, hoop.y - 60, 60, 40)
    ctx.strokeStyle = P.inkMuted; ctx.lineWidth = 2; for (let i = 0; i <= 4; i++) { const x0 = hoop.x - hoop.w / 2 + i * hoop.w / 4; ctx.beginPath(); ctx.moveTo(x0, hoop.y); ctx.lineTo(hoop.x - 20 + i * 10, hoop.y + 55); ctx.stroke() }
    const drawBall = () => { ctx.fillStyle = P.warning; ctx.beginPath(); ctx.arc(ball.x, ball.y, R, 0, 7); ctx.fill(); ctx.strokeStyle = "#7a5520"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ball.x - R, ball.y); ctx.lineTo(ball.x + R, ball.y); ctx.moveTo(ball.x, ball.y - R); ctx.lineTo(ball.x, ball.y + R); ctx.stroke() }
    const behind = ball.fly && ball.vy > 0 && ball.y < hoop.y + 10
    if (behind) drawBall()
    ctx.strokeStyle = P.accent; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(hoop.x - hoop.w / 2, hoop.y); ctx.lineTo(hoop.x + hoop.w / 2, hoop.y); ctx.stroke()
    if (!behind) drawBall()
    if (aim) {
      const dx = ball.x - aim.x, dy = ball.y - aim.y, L = Math.min(220, Math.hypot(dx, dy)), a = Math.atan2(dy, dx)
      let x = ball.x, y = ball.y, vx = Math.cos(a) * L * 6.4, vy = Math.sin(a) * L * 6.4
      ctx.fillStyle = P.accentText; for (let i = 0; i < 14; i++) { for (let s = 0; s < 4; s++) { vy += G / 120; x += vx / 120; y += vy / 120 } ctx.globalAlpha = 1 - i / 14; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill() }
      ctx.globalAlpha = 1
    }
  }
  k.loop(update, draw)
  k.onStart(() => { reset(); k.running = true; k.hide() })
  reset(); k.overlay("", "Start")
}
