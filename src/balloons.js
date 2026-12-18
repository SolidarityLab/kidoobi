// Balloon Pop: pop the rising balloons before they float away; avoid the dark ones. 45-second rounds. Own code.
import { shell, store, tone } from "./kit.js"
export function mountBalloons(root) {
  const W = 600, H = 700, T = 45
  const k = shell(root, {
    w: W, h: H,
    hud: `<span>Time <b class="bl-t">${T}</b></span><span>Score <b class="bl-s">0</b></span><span>Missed <b class="bl-m">0</b></span>`,
    panel: `<p class="status bl-status">Pop them, skip the dark ones</p><div class="plo-meta"><span>Best <b class="bl-b">0</b></span></div>`,
  })
  const { ctx, P } = k
  const COLS = [P.accent, P.info, P.success, P.warning, P.accentText]
  let bs, pops, time, score, missed, spawn, best = store.get("balloons-best")
  k.$(".bl-b").textContent = best
  function reset() { bs = []; pops = []; time = T; score = 0; missed = 0; spawn = 0; hud() }
  const hud = () => { k.$(".bl-t").textContent = Math.max(0, Math.ceil(time)); k.$(".bl-s").textContent = score; k.$(".bl-m").textContent = missed }
  k.canvas.addEventListener("pointerdown", e => {
    if (!k.running) return
    const p = k.point(e)
    for (let i = bs.length - 1; i >= 0; i--) { const b = bs[i]; if (Math.hypot((p.x - b.x) / b.r, (p.y - b.y) / (b.r * 1.15)) < 1.1) {
      bs.splice(i, 1); pops.push({ x: b.x, y: b.y, c: b.c, a: 1 })
      if (b.bad) { score = Math.max(0, score - 5); tone(110, .3, "sawtooth", .1) } else { score += b.r < 30 ? 3 : 1; tone(700 + Math.random() * 300, .06, "triangle") }
      hud(); return } }
  })
  function update(dt) {
    time -= dt; spawn -= dt
    if (spawn <= 0) { const bad = Math.random() < .15, r = 24 + Math.random() * 22; bs.push({ x: r + Math.random() * (W - 2 * r), y: H + r, r, v: 90 + Math.random() * 90 + (T - time) * 2, c: bad ? "#1d1a22" : COLS[Math.floor(Math.random() * COLS.length)], bad, ph: Math.random() * 7 }); spawn = .35 + Math.random() * .35 }
    bs.forEach(b => { b.y -= b.v * dt; b.ph += dt * 2; b.x += Math.sin(b.ph) * 20 * dt })
    bs = bs.filter(b => { if (b.y < -b.r * 2) { if (!b.bad) missed++; return false } return true })
    pops.forEach(p => p.a -= dt * 3); pops = pops.filter(p => p.a > 0)
    if (time <= 0) { k.running = false; if (score > best) { best = score; store.set("balloons-best", best); k.$(".bl-b").textContent = best } k.overlay(`Score ${score}`, "Play again") }
    hud()
  }
  function draw() {
    ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, W, H)
    bs.forEach(b => {
      ctx.strokeStyle = P.inkSubtle; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(b.x, b.y + b.r * 1.15); ctx.quadraticCurveTo(b.x + 8, b.y + b.r * 1.8, b.x, b.y + b.r * 2.4); ctx.stroke()
      ctx.fillStyle = b.c; ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r, b.r * 1.15, 0, 0, 7); ctx.fill()
      if (b.bad) { ctx.strokeStyle = P.danger; ctx.lineWidth = 2; ctx.stroke() }
      ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.beginPath(); ctx.ellipse(b.x - b.r * .35, b.y - b.r * .4, b.r * .2, b.r * .3, -.5, 0, 7); ctx.fill()
    })
    pops.forEach(p => { ctx.globalAlpha = p.a; ctx.strokeStyle = p.c; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = 20 + (1 - p.a) * 30; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * r * .5, p.y + Math.sin(a) * r * .5); ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); ctx.stroke() } ctx.globalAlpha = 1 })
  }
  k.loop(update, draw)
  k.onStart(() => { reset(); k.running = true; k.hide() })
  reset(); k.overlay("", "Start")
}
