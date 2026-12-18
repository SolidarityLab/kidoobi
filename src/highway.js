// Highway: switch lanes to dodge traffic; the road keeps getting faster. Own code.
import { shell, store, rr, tone } from "./kit.js"
export function mountHighway(root) {
  const W = 450, H = 700, LANES = 4, LW = (W - 50) / LANES
  const k = shell(root, {
    w: W, h: H,
    hud: `<span>Distance <b class="hw-d">0</b> m</span><span>Speed <b class="hw-v">0</b></span>`,
    panel: `<p class="status hw-status">← → or tap left / right</p><div class="plo-meta"><span>Best <b class="hw-b">0</b> m</span></div>`,
    touch: [["left", "chevron-left"], ["right", "chevron-right"]],
    keymap: { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" },
  })
  const { ctx, P } = k
  const COLS = [P.info, P.success, P.warning, P.inkMuted, P.boardDark]
  let lane, px, cars, dist, speed, spawn, scroll, best = store.get("highway-best")
  k.$(".hw-b").textContent = best
  const lx = l => 25 + LW * l + LW / 2
  function reset() { lane = 1; px = lx(1); cars = []; dist = 0; speed = 260; spawn = 0; scroll = 0; hud() }
  const hud = () => { k.$(".hw-d").textContent = Math.floor(dist); k.$(".hw-v").textContent = Math.round(speed / 3) }
  k.onKey = n => { if (!k.running) return; if (n === "left" && lane > 0) lane--; if (n === "right" && lane < LANES - 1) lane++; tone(320, .03, "square", .04) }
  k.canvas.addEventListener("pointerdown", e => { const p = k.point(e); k.onKey(p.x < px ? "left" : "right") })
  function update(dt) {
    speed += dt * 6; dist += speed * dt / 20; scroll = (scroll + speed * dt) % 80
    px += (lx(lane) - px) * Math.min(1, dt * 14)
    spawn -= dt
    if (spawn <= 0) {
      const free = [0, 1, 2, 3].filter(l => !cars.some(c => c.l === l && c.y < 160)); const l = free[Math.floor(Math.random() * free.length)]
      if (l !== undefined && cars.filter(c => c.y < 200).length < LANES - 1) cars.push({ l, y: -100, v: 80 + Math.random() * 80, c: COLS[Math.floor(Math.random() * COLS.length)], len: Math.random() < .2 ? 130 : 80 })
      spawn = Math.max(.32, 1.1 - speed / 900) * (.6 + Math.random() * .6)
    }
    cars.forEach(c => c.y += (speed - c.v) * dt); cars = cars.filter(c => c.y < H + 150)
    for (const c of cars) if (Math.abs(lx(c.l) - px) < LW * .62 && Math.abs(c.y - (H - 120)) < (c.len + 80) / 2 - 6) {
      tone(90, .5, "sawtooth", .15); k.running = false; const d = Math.floor(dist)
      if (d > best) { best = d; store.set("highway-best", best); k.$(".hw-b").textContent = best }
      k.overlay(`${d} m`, "Drive again"); break
    }
    hud()
  }
  const car = (x, y, len, col) => { ctx.fillStyle = col; rr(ctx, x - LW * .32, y - len / 2, LW * .64, len, 12); ctx.fill(); ctx.fillStyle = "rgba(20,18,26,.65)"; rr(ctx, x - LW * .24, y - len / 2 + 14, LW * .48, 18, 5); ctx.fill(); rr(ctx, x - LW * .24, y + len / 2 - 26, LW * .48, 12, 4); ctx.fill() }
  function draw() {
    ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = "#3d3a44"; ctx.fillRect(25, 0, W - 50, H)
    ctx.fillStyle = P.accent; ctx.fillRect(20, 0, 5, H); ctx.fillRect(W - 25, 0, 5, H)
    ctx.fillStyle = "#c3c0c8"; for (let l = 1; l < LANES; l++) for (let y = -80 + scroll; y < H; y += 80) ctx.fillRect(25 + LW * l - 2, y, 4, 40)
    cars.forEach(c => car(lx(c.l), c.y, c.len, c.c))
    car(px, H - 120, 80, P.accent)
  }
  k.loop(update, draw)
  k.onStart(() => { reset(); k.running = true; k.hide() })
  reset(); k.overlay("", "Start")
}
