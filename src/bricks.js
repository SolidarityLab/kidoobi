// Brick Breaker: bounce the ball off the paddle and clear the wall. Own code.
import { shell, store, rr, tone } from "./kit.js"
export function mountBricks(root) {
  const W = 600, H = 700, COLS = 10, ROWS = 7, BW = 54, BH = 22, BX = (600 - COLS * (BW + 4) + 4) / 2, BY = 70, PW = 100, R = 8
  const k = shell(root, {
    w: W, h: H,
    hud: `<span>Score <b class="bk-s">0</b></span><span>Lives <b class="bk-l">3</b></span><span>Level <b class="bk-lv">1</b></span>`,
    panel: `<p class="status bk-status">Mouse, touch, or ← →</p><div class="plo-meta"><span>Best <b class="bk-best">0</b></span></div>`,
    touch: [["left", "chevron-left"], ["right", "chevron-right"]],
    keymap: { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", Space: "launch" },
  })
  const { ctx, P, keys } = k
  const ROWC = [P.danger, P.warning, P.success, P.info, P.accent, P.accentText, P.boardDark]
  let px, ball, bricks, score, lives, level, stuck, best = store.get("bricks-best")
  k.$(".bk-best").textContent = best
  function wall() { bricks = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (level < 2 || (r + c + level) % 5) bricks.push({ x: BX + c * (BW + 4), y: BY + r * (BH + 4), c: ROWC[r], hp: level >= 3 && r < 2 ? 2 : 1 }) }
  function serve() { stuck = true; ball = { x: px, y: H - 60 - R, vx: 0, vy: 0 } }
  function reset() { px = W / 2; score = 0; lives = 3; level = 1; wall(); serve(); hud() }
  const hud = () => { k.$(".bk-s").textContent = score; k.$(".bk-l").textContent = lives; k.$(".bk-lv").textContent = level }
  const launch = () => { if (!stuck || !k.running) return; stuck = false; const sp = 380 + level * 30, a = -Math.PI / 2 + (Math.random() - .5) * .6; ball.vx = Math.cos(a) * sp; ball.vy = Math.sin(a) * sp }
  k.onKey = n => { if (n === "launch") launch() }
  k.canvas.style.touchAction = "none"
  k.canvas.addEventListener("pointermove", e => { if (k.running) px = k.point(e).x })
  k.canvas.addEventListener("pointerdown", e => { if (k.running) { px = k.point(e).x; launch() } })
  function update(dt) {
    if (keys.left) px -= 520 * dt; if (keys.right) px += 520 * dt
    if ((keys.left || keys.right) && stuck) setTimeout(launch, 300)
    px = Math.max(PW / 2, Math.min(W - PW / 2, px))
    if (stuck) { ball.x = px; return }
    const steps = 3
    for (let s = 0; s < steps; s++) {
      ball.x += ball.vx * dt / steps; ball.y += ball.vy * dt / steps
      if (ball.x < R) { ball.x = R; ball.vx = Math.abs(ball.vx) } if (ball.x > W - R) { ball.x = W - R; ball.vx = -Math.abs(ball.vx) }
      if (ball.y < R) { ball.y = R; ball.vy = Math.abs(ball.vy) }
      if (ball.vy > 0 && ball.y + R >= H - 60 && ball.y < H - 40 && Math.abs(ball.x - px) < PW / 2 + R) {
        const off = (ball.x - px) / (PW / 2), sp = Math.hypot(ball.vx, ball.vy), a = -Math.PI / 2 + off * 1.05
        ball.vx = Math.cos(a) * sp; ball.vy = Math.sin(a) * sp; tone(360, .04, "square", .05)
      }
      for (const b of bricks) {
        if (b.hp <= 0 || ball.x + R < b.x || ball.x - R > b.x + BW || ball.y + R < b.y || ball.y - R > b.y + BH) continue
        const ox = Math.min(ball.x + R - b.x, b.x + BW - (ball.x - R)), oy = Math.min(ball.y + R - b.y, b.y + BH - (ball.y - R))
        if (ox < oy) ball.vx *= -1; else ball.vy *= -1
        b.hp--; score += 10; tone(500 + (b.y - BY) * -2 + 200, .05, "triangle", .07); hud(); break
      }
    }
    bricks = bricks.filter(b => b.hp > 0)
    if (!bricks.length) { level++; wall(); serve(); hud(); k.$(".bk-status").textContent = `Level ${level}` }
    if (ball.y > H + R) {
      lives--; hud(); tone(140, .3, "sawtooth", .08)
      if (lives <= 0) { k.running = false; if (score > best) { best = score; store.set("bricks-best", best); k.$(".bk-best").textContent = best } k.overlay(`Score ${score}`, "Play again"); return }
      serve()
    }
  }
  function draw() {
    ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, W, H)
    bricks.forEach(b => { ctx.fillStyle = b.c; ctx.globalAlpha = b.hp > 1 ? 1 : .85; rr(ctx, b.x, b.y, BW, BH, 5); ctx.fill(); if (b.hp > 1) { ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.stroke() } })
    ctx.globalAlpha = 1
    ctx.fillStyle = P.accent; rr(ctx, px - PW / 2, H - 60, PW, 14, 7); ctx.fill()
    ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(ball.x, ball.y, R, 0, 7); ctx.fill()
  }
  k.loop(update, draw)
  k.onStart(() => { reset(); k.running = true; k.hide() })
  reset(); k.overlay("", "Start")
}
