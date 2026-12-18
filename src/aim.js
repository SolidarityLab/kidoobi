// Aim: hit the targets before they fade. 30-second rounds. Own code.
import { shell, store, tone } from "./kit.js"
export function mountAim(root) {
  const W = 800, H = 500, T = 30
  const k = shell(root, {
    w: W, h: H,
    hud: `<span>Time <b class="am-t">${T}</b></span><span>Score <b class="am-s">0</b></span><span>Accuracy <b class="am-a">–</b></span>`,
    panel: `<p class="status am-status">Click or tap the targets</p>
      <div class="plo-meta"><span>Best <b class="am-best">0</b></span></div>
      <label class="kd-field">Size<select class="kd-select am-size"><option value="1.3">Large</option><option value="1" selected>Normal</option><option value="0.7">Small</option></select></label>`,
  })
  const { ctx, P } = k
  let targets, time, score, shots, hits, spawn, fx, best = store.get("aim-best")
  k.$(".am-best").textContent = best
  function reset() { targets = []; fx = []; time = T; score = 0; shots = 0; hits = 0; spawn = 0 }
  function add() {
    const r = (26 + Math.random() * 14) * +k.$(".am-size").value
    targets.push({ x: r + Math.random() * (W - 2 * r), y: r + 40 + Math.random() * (H - 2 * r - 40), r, life: 0, max: 1.6 + Math.random() * .8 })
  }
  function hud() { k.$(".am-t").textContent = Math.ceil(time); k.$(".am-s").textContent = score; k.$(".am-a").textContent = shots ? Math.round(100 * hits / shots) + "%" : "–" }
  k.canvas.addEventListener("pointerdown", e => {
    if (!k.running) return
    const p = k.point(e); shots++
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i], d = Math.hypot(p.x - t.x, p.y - t.y), s = t.r * Math.min(1, t.life * 6)
      if (d <= s) { hits++; score += d < s * .35 ? 3 : d < s * .7 ? 2 : 1; fx.push({ x: t.x, y: t.y, r: s, a: 1 }); targets.splice(i, 1); tone(660 + (d < s * .35 ? 220 : 0), .08, "triangle"); hud(); return }
    }
    tone(160, .08, "sine", .08); hud()
  })
  function start() { reset(); k.running = true; k.hide(); k.$(".am-status").textContent = "Go" }
  function update(dt) {
    time -= dt; spawn -= dt
    if (spawn <= 0 && targets.length < 4) { add(); spawn = 0.45 + Math.random() * .35 }
    targets.forEach(t => t.life += dt); targets = targets.filter(t => t.life < t.max)
    fx.forEach(f => { f.a -= dt * 3; f.r += dt * 60 }); fx = fx.filter(f => f.a > 0)
    if (time <= 0) {
      time = 0; k.running = false
      if (score > best) { best = score; store.set("aim-best", best); k.$(".am-best").textContent = best }
      k.$(".am-status").textContent = "Time"; k.overlay(`Score ${score}`, "Play again")
    }
    hud()
  }
  function draw() {
    ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, W, H)
    targets.forEach(t => {
      const s = t.r * Math.min(1, t.life * 6), fade = Math.min(1, (t.max - t.life) * 2.5)
      ctx.globalAlpha = fade
      ;[[1, P.accent], [.7, P.bg000], [.35, P.accent]].forEach(([m, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(t.x, t.y, s * m, 0, 7); ctx.fill() })
      ctx.globalAlpha = 1
    })
    fx.forEach(f => { ctx.globalAlpha = Math.max(0, f.a); ctx.strokeStyle = P.accentText; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.stroke(); ctx.globalAlpha = 1 })
  }
  k.loop(update, draw)
  k.onStart(start)
  reset(); k.overlay("", "Start")
}
