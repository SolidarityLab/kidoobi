// Runner: jump over the blocks, duck under the bars. The pace keeps rising. Own code.
import { shell, store, rr, tone } from "./kit.js"
export function mountRunner(root) {
  const W = 800, H = 400, GY = 320
  const k = shell(root, {
    w: W, h: H,
    hud: `<span>Score <b class="rn-s">0</b></span><span>Best <b class="rn-b">0</b></span>`,
    panel: `<p class="status rn-status">↑ / Space jump · ↓ duck · tap to jump</p>`,
    touch: [["jump", "chevron-up"], ["duck", "chevron-down"]],
    keymap: { Space: "jump", ArrowUp: "jump", KeyW: "jump", ArrowDown: "duck", KeyS: "duck" },
  })
  const { ctx, P, keys } = k
  let y, vy, obs, speed, dist, spawn, best = store.get("runner-best"), ph
  k.$(".rn-b").textContent = best
  function reset() { y = 0; vy = 0; obs = []; speed = 360; dist = 0; spawn = 1; ph = 0 }
  k.onKey = n => { if (n === "jump" && k.running && y === 0) { vy = 720; tone(520, .06, "triangle", .06) } }
  k.canvas.addEventListener("pointerdown", () => k.onKey("jump"))
  function update(dt) {
    speed += dt * 8; dist += speed * dt / 10; ph += dt * speed / 40
    vy -= (keys.duck && y > 0 ? 4200 : 2200) * dt; y = Math.max(0, y + vy * dt); if (!y) vy = 0
    spawn -= dt
    if (spawn <= 0) { const bar = dist > 60 && Math.random() < .3; obs.push(bar ? { x: W + 20, w: 40, h: 26, top: 58 } : { x: W + 20, w: 22 + Math.random() * 30, h: 34 + Math.random() * 30, top: 0 }); spawn = .7 + Math.random() * 1.1 - Math.min(.35, speed / 3000) }
    obs.forEach(o => o.x -= speed * dt); obs = obs.filter(o => o.x > -80)
    const duck = keys.duck && !y, ph2 = duck ? 34 : 64, px = 120
    for (const o of obs) {
      const oy0 = GY - o.top - o.h, oy1 = GY - o.top, py0 = GY - y - ph2, py1 = GY - y
      if (px + 18 > o.x && px - 18 < o.x + o.w && py1 > oy0 && py0 < oy1) {
        tone(110, .4, "sawtooth", .12); k.running = false; const s = Math.floor(dist)
        if (s > best) { best = s; store.set("runner-best", best); k.$(".rn-b").textContent = best }
        k.overlay(`Score ${s}`, "Run again"); break
      }
    }
    k.$(".rn-s").textContent = Math.floor(dist)
  }
  function draw() {
    ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = P.bg200; for (let i = 0; i < 6; i++) { const x = ((i * 170 - dist * 3) % (W + 200) + W + 200) % (W + 200) - 100; ctx.beginPath(); ctx.arc(x, GY - 10, 60 + (i % 3) * 20, Math.PI, 0); ctx.fill() }
    ctx.fillStyle = P.bg300; ctx.fillRect(0, GY, W, H - GY)
    ctx.fillStyle = P.line; for (let x = -(dist * 10 % 40); x < W; x += 40) ctx.fillRect(x, GY + 14, 20, 3)
    obs.forEach(o => { ctx.fillStyle = o.top ? P.warning : P.info; rr(ctx, o.x, GY - o.top - o.h, o.w, o.h, 5); ctx.fill() })
    const duck = keys.duck && !y, px = 120, h = duck ? 34 : 64, by = GY - y
    ctx.fillStyle = P.accent; rr(ctx, px - 18, by - h, 36, h - 10, 10); ctx.fill()
    ctx.fillStyle = P.onAccent; ctx.beginPath(); ctx.arc(px + 7, by - h + 14, 4, 0, 7); ctx.fill()
    ctx.strokeStyle = P.accent; ctx.lineWidth = 7; ctx.lineCap = "round"
    const s = y ? .6 : Math.sin(ph) ; ctx.beginPath(); ctx.moveTo(px - 6, by - 10); ctx.lineTo(px - 6 + s * 10, by - 2); ctx.moveTo(px + 6, by - 10); ctx.lineTo(px + 6 - s * 10, by - 2); ctx.stroke()
  }
  k.loop(update, draw)
  k.onStart(() => { reset(); k.running = true; k.hide() })
  reset(); k.overlay("", "Start")
}
