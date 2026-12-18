// Meteors: steer the ship, shoot the rocks, big ones split. Own code and look.
import { shell, store, tone } from "./kit.js"
export function mountMeteors(root) {
  const W = 800, H = 600
  const k = shell(root, {
    w: W, h: H,
    hud: `<span>Score <b class="mt-s">0</b></span><span>Lives <b class="mt-l">3</b></span><span>Wave <b class="mt-w">1</b></span>`,
    panel: `<p class="status mt-status">← → turn · ↑ thrust · Space fire</p><div class="plo-meta"><span>Best <b class="mt-b">0</b></span></div>`,
    touch: [["left", "rotate-ccw"], ["thrust", "chevron-up"], ["fire", "crosshair"], ["right", "rotate-ccw"]],
    keymap: { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "thrust", KeyW: "thrust", Space: "fire" },
  })
  const { ctx, P, keys } = k
  k.root.querySelectorAll('.ak-touch [data-k="right"]').forEach(b => b.style.transform = "scaleX(-1)")
  let ship, rocks, shots, parts, score, lives, wave, cool, inv, best = store.get("meteors-best")
  k.$(".mt-b").textContent = best
  const wrap = o => { o.x = (o.x + W) % W; o.y = (o.y + H) % H }
  function rock(x, y, size) { const a = Math.random() * 7, sp = 40 + Math.random() * 60 * (4 - size); return { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: size * 16, size, rot: Math.random() * 7, vr: (Math.random() - .5) * 2, pts: Array.from({ length: 10 }, () => .75 + Math.random() * .35) } }
  function spawn() { rocks = []; for (let i = 0; i < 3 + wave; i++) { let x, y; do { x = Math.random() * W; y = Math.random() * H } while (Math.hypot(x - W / 2, y - H / 2) < 180); rocks.push(rock(x, y, 3)) } }
  function newShip() { ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2 }; inv = 2 }
  function reset() { score = 0; lives = 3; wave = 1; shots = []; parts = []; cool = 0; newShip(); spawn(); hud() }
  const hud = () => { k.$(".mt-s").textContent = score; k.$(".mt-l").textContent = lives; k.$(".mt-w").textContent = wave }
  const boom = (x, y, n, c) => { for (let i = 0; i < n; i++) { const a = Math.random() * 7, s = 40 + Math.random() * 160; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .6 + Math.random() * .4, c }) } }
  function update(dt) {
    if (keys.left) ship.a -= 4 * dt; if (keys.right) ship.a += 4 * dt
    if (keys.thrust) { ship.vx += Math.cos(ship.a) * 320 * dt; ship.vy += Math.sin(ship.a) * 320 * dt }
    ship.vx *= Math.pow(.6, dt); ship.vy *= Math.pow(.6, dt); ship.x += ship.vx * dt; ship.y += ship.vy * dt; wrap(ship)
    cool -= dt; inv -= dt
    if (keys.fire && cool <= 0 && shots.length < 6) { cool = .22; shots.push({ x: ship.x + Math.cos(ship.a) * 16, y: ship.y + Math.sin(ship.a) * 16, vx: ship.vx + Math.cos(ship.a) * 520, vy: ship.vy + Math.sin(ship.a) * 520, life: 1 }); tone(880, .03, "square", .04) }
    shots.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; wrap(s) }); shots = shots.filter(s => s.life > 0)
    rocks.forEach(r => { r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.vr * dt; wrap(r) })
    parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt }); parts = parts.filter(p => p.life > 0)
    for (const s of shots) for (const r of rocks) if (!r.dead && Math.hypot(s.x - r.x, s.y - r.y) < r.r) {
      r.dead = true; s.life = 0; score += [0, 100, 50, 20][r.size]; boom(r.x, r.y, 10, P.accentText); tone(200 + r.size * 40, .1, "triangle", .08)
      if (r.size > 1) rocks.push(rock(r.x, r.y, r.size - 1), rock(r.x, r.y, r.size - 1))
    }
    rocks = rocks.filter(r => !r.dead)
    if (inv <= 0) for (const r of rocks) if (Math.hypot(ship.x - r.x, ship.y - r.y) < r.r + 10) {
      boom(ship.x, ship.y, 30, P.accent); tone(90, .5, "sawtooth", .12); lives--
      if (lives <= 0) { k.running = false; if (score > best) { best = score; store.set("meteors-best", best); k.$(".mt-b").textContent = best } hud(); k.overlay(`Score ${score}`, "Play again"); return }
      newShip(); break
    }
    if (!rocks.length) { wave++; spawn(); inv = 1.5 }
    hud()
  }
  function draw() {
    ctx.fillStyle = "#141218"; ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = P.inkSubtle; ctx.lineWidth = 2.5; ctx.lineJoin = "round"
    rocks.forEach(r => { ctx.beginPath(); r.pts.forEach((m, i) => { const a = r.rot + i / r.pts.length * Math.PI * 2; ctx.lineTo(r.x + Math.cos(a) * r.r * m, r.y + Math.sin(a) * r.r * m) }); ctx.closePath(); ctx.fillStyle = P.bg200; ctx.fill(); ctx.stroke() })
    ctx.fillStyle = P.warning; shots.forEach(s => { ctx.beginPath(); ctx.arc(s.x, s.y, 3, 0, 7); ctx.fill() })
    parts.forEach(p => { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c; ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3) }); ctx.globalAlpha = 1
    if (k.running && (inv <= 0 || Math.floor(inv * 10) % 2)) {
      ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.a)
      if (keys.thrust) { ctx.fillStyle = P.warning; ctx.beginPath(); ctx.moveTo(-10, -5); ctx.lineTo(-20 - Math.random() * 8, 0); ctx.lineTo(-10, 5); ctx.fill() }
      ctx.fillStyle = P.accent; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-12, -11); ctx.lineTo(-7, 0); ctx.lineTo(-12, 11); ctx.closePath(); ctx.fill()
      ctx.restore()
    }
  }
  k.loop(update, draw)
  k.onStart(() => { reset(); k.running = true; k.hide() })
  reset(); k.overlay("", "Start")
}
