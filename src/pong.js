// Table Tennis: two paddles, you against a bot. Own code.
import { shell, store, rr, tone } from "./kit.js"
export function mountPong(root) {
  const W = 800, H = 500, PW = 14, PH = 90, R = 9, WIN = 7
  const k = shell(root, {
    w: W, h: H,
    panel: `<p class="status pg-status">Mouse, touch, or ↑ ↓</p>
      <div class="plo-meta"><span>Wins <b class="pg-w">0</b></span><span>Losses <b class="pg-l">0</b></span></div>
      <label class="kd-field">Level<select class="kd-select pg-level"><option value="0.55">Easy</option><option value="0.8" selected>Normal</option><option value="1.05">Hard</option></select></label>
      <p class="kd-subtle">First to ${WIN}</p>`,
    keymap: { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down" },
  })
  const { ctx, P, keys } = k
  let you, bot, ball, sc, serveT, rec = store.get("pong", { w: 0, l: 0 })
  const showRec = () => { k.$(".pg-w").textContent = rec.w; k.$(".pg-l").textContent = rec.l }
  showRec()
  function serve(dir) { ball = { x: W / 2, y: H / 2, vx: 330 * dir, vy: (Math.random() * 2 - 1) * 200 }; serveT = 0.8 }
  function reset() { you = H / 2; bot = H / 2; sc = [0, 0]; serve(Math.random() < .5 ? -1 : 1) }
  k.canvas.addEventListener("pointermove", e => { if (k.running) you = k.point(e).y })
  k.canvas.addEventListener("pointerdown", e => { if (k.running) you = k.point(e).y })
  k.canvas.style.touchAction = "none"
  function start() { reset(); k.running = true; k.hide(); k.$(".pg-status").textContent = "Play" }
  function point(side) {
    sc[side]++; tone(side ? 220 : 520, .2, "triangle")
    if (sc[side] >= WIN) {
      k.running = false; side ? rec.l++ : rec.w++; store.set("pong", rec); showRec()
      k.$(".pg-status").textContent = side ? "You lose" : "You win"; k.overlay(`${sc[0]} : ${sc[1]}`, "Play again"); return
    }
    serve(side ? -1 : 1)
  }
  function update(dt) {
    if (keys.up) you -= 480 * dt; if (keys.down) you += 480 * dt
    you = Math.max(PH / 2, Math.min(H - PH / 2, you))
    const lvl = +k.$(".pg-level").value, target = ball.vx > 0 ? ball.y : H / 2
    bot += Math.max(-380 * lvl * dt, Math.min(380 * lvl * dt, target - bot)); bot = Math.max(PH / 2, Math.min(H - PH / 2, bot))
    if (serveT > 0) { serveT -= dt; return }
    ball.x += ball.vx * dt; ball.y += ball.vy * dt
    if (ball.y < R) { ball.y = R; ball.vy *= -1 } if (ball.y > H - R) { ball.y = H - R; ball.vy *= -1 }
    const hit = (px, py, dir) => {
      if (Math.abs(ball.y - py) > PH / 2 + R) return false
      const off = (ball.y - py) / (PH / 2), sp = Math.min(900, Math.hypot(ball.vx, ball.vy) * 1.06)
      const a = off * 1.0; ball.vx = Math.cos(a) * sp * dir; ball.vy = Math.sin(a) * sp; tone(dir > 0 ? 440 : 330, .06, "square", .08); return true
    }
    if (ball.vx < 0 && ball.x - R <= 30 + PW && ball.x > 30) { if (hit(30, you, 1)) ball.x = 30 + PW + R }
    if (ball.vx > 0 && ball.x + R >= W - 30 - PW && ball.x < W - 30) { if (hit(W - 30, bot, -1)) ball.x = W - 30 - PW - R }
    if (ball.x < -R) point(1); else if (ball.x > W + R) point(0)
  }
  function draw() {
    ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = P.line; ctx.lineWidth = 4; ctx.setLineDash([14, 14]); ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); ctx.setLineDash([])
    ctx.fillStyle = P.inkSubtle; ctx.font = "700 64px Manrope, sans-serif"; ctx.textAlign = "center"; ctx.fillText(sc[0], W / 2 - 80, 80); ctx.fillText(sc[1], W / 2 + 80, 80)
    ctx.fillStyle = P.accent; rr(ctx, 30, you - PH / 2, PW, PH, 6); ctx.fill()
    ctx.fillStyle = P.info; rr(ctx, W - 30 - PW, bot - PH / 2, PW, PH, 6); ctx.fill()
    ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(ball.x, ball.y, R, 0, 7); ctx.fill()
  }
  k.loop(update, draw)
  k.onStart(start)
  reset(); k.overlay("", "Start")
}
