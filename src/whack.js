// Whack: tap the critters as they pop out of the holes. 30-second rounds. Own code.
import { shell, store, tone } from "./kit.js"
export function mountWhack(root) {
  const W = 600, H = 600, T = 30, CELL = 200
  const k = shell(root, {
    w: W, h: H,
    hud: `<span>Time <b class="wh-t">${T}</b></span><span>Score <b class="wh-s">0</b></span>`,
    panel: `<p class="status wh-status">Tap them before they hide</p>
      <div class="plo-meta"><span>Best <b class="wh-best">0</b></span></div>
      <label class="kd-field">Speed<select class="kd-select wh-sp"><option value="0.75">Slow</option><option value="1" selected>Normal</option><option value="1.35">Fast</option></select></label>`,
  })
  const { ctx, P } = k
  let holes, time, score, spawn, best = store.get("whack-best")
  k.$(".wh-best").textContent = best
  function reset() { holes = Array.from({ length: 9 }, () => ({ t: 0, up: 0, hit: 0, gold: false })); time = T; score = 0; spawn = 0.3 }
  k.canvas.addEventListener("pointerdown", e => {
    if (!k.running) return
    const p = k.point(e), i = Math.floor(p.y / CELL) * 3 + Math.floor(p.x / CELL), h = holes[i]
    if (h && h.up > 0 && !h.hit && h.t > 0.08) { h.hit = 0.35; score += h.gold ? 3 : 1; tone(h.gold ? 880 : 620, .08, "triangle"); k.$(".wh-s").textContent = score } else tone(150, .06, "sine", .06)
  })
  function update(dt) {
    const sp = +k.$(".wh-sp").value
    time -= dt; spawn -= dt * sp
    if (spawn <= 0) { const free = holes.filter(h => h.up <= 0); if (free.length) { const h = free[Math.floor(Math.random() * free.length)]; h.up = (1.1 + Math.random() * .6) / sp; h.t = 0; h.hit = 0; h.gold = Math.random() < .12 } spawn = 0.35 + Math.random() * .45 }
    holes.forEach(h => { if (h.up > 0) { h.t += dt; h.up -= dt; if (h.hit) { h.hit -= dt; if (h.hit <= 0) h.up = 0 } } })
    k.$(".wh-t").textContent = Math.max(0, Math.ceil(time))
    if (time <= 0) {
      k.running = false; if (score > best) { best = score; store.set("whack-best", best); k.$(".wh-best").textContent = best }
      k.$(".wh-status").textContent = "Time"; k.overlay(`Score ${score}`, "Play again")
    }
  }
  function draw() {
    ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, W, H)
    holes.forEach((h, i) => {
      const cx = (i % 3) * CELL + CELL / 2, cy = Math.floor(i / 3) * CELL + CELL * .62
      ctx.fillStyle = P.bg000; ctx.beginPath(); ctx.ellipse(cx, cy + 30, 70, 24, 0, 0, 7); ctx.fill()
      if (h.up > 0) {
        const rise = Math.min(1, h.t * 8, h.up * 8), y = cy + 30 - rise * 70
        ctx.save(); ctx.beginPath(); ctx.rect(cx - 80, cy - 120, 160, 150); ctx.clip()
        ctx.fillStyle = h.hit ? P.inkSubtle : h.gold ? P.warning : P.accent
        ctx.beginPath(); ctx.ellipse(cx, y + 20, 48, 58, 0, Math.PI, 0); ctx.lineTo(cx + 48, y + 80); ctx.lineTo(cx - 48, y + 80); ctx.fill()
        ctx.fillStyle = P.onAccent
        if (h.hit) { ctx.lineWidth = 4; ctx.strokeStyle = P.onAccent; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * 18 - 6, y + 2); ctx.lineTo(cx + s * 18 + 6, y + 14); ctx.moveTo(cx + s * 18 + 6, y + 2); ctx.lineTo(cx + s * 18 - 6, y + 14); ctx.stroke() } }
        else for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * 18, y + 8, 6, 0, 7); ctx.fill() }
        ctx.beginPath(); ctx.ellipse(cx, y + 30, 10, 7, 0, 0, 7); ctx.fill()
        ctx.restore()
      }
      ctx.fillStyle = P.bg200; ctx.beginPath(); ctx.ellipse(cx, cy + 34, 74, 14, 0, 0, Math.PI); ctx.fill()
    })
  }
  k.loop(update, draw)
  k.onStart(() => { reset(); k.running = true; k.hide(); k.$(".wh-status").textContent = "Go" })
  reset(); k.overlay("", "Start")
}
