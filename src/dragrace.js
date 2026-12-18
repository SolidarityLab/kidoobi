// Drag Race: launch on green, shift gears in the green zone, beat the bot over 400 m. Own code.
import { shell, store, tone } from "./kit.js"
export function mountDragRace(root) {
  const W = 800, H = 420, DIST = 400
  const k = shell(root, {
    w: W, h: H,
    hud: `<span>Gear <b class="dr-g">1</b></span><span>Speed <b class="dr-v">0</b></span><span>Time <b class="dr-t">0.00</b></span>`,
    panel: `<p class="status dr-status">Space or tap: launch, then shift</p>
      <div class="plo-meta"><span>Best <b class="dr-best">–</b></span></div>
      <label class="kd-field">Bot<select class="kd-select dr-bot"><option value="0.92">Easy</option><option value="1" selected>Normal</option><option value="1.06">Hard</option></select></label>`,
    touch: [["shift", "chevron-up"]],
    keymap: { Space: "shift", ArrowUp: "shift", KeyW: "shift", Enter: "shift" },
  })
  const { ctx, P } = k
  const GEARS = [0, 3.6, 2.3, 1.6, 1.2, 0.95], MAXG = 5
  let me, bot, t, lights, state, best = store.get("drag-best", 0)
  const fmt = s => s.toFixed(2)
  k.$(".dr-best").textContent = best ? fmt(best) : "–"
  const car = () => ({ x: 0, v: 0, rpm: 1000, gear: 1, done: 0 })
  function reset() { me = car(); bot = car(); t = 0; lights = 0; state = "wait" }
  k.onKey = () => {
    if (!k.running) return
    if (state === "wait") { state = "jump"; k.$(".dr-status").textContent = "Jump start"; finish(false); return }
    if (state === "go" && me.gear < MAXG && !me.done) {
      const good = me.rpm > 5600 && me.rpm < 7000
      me.gear++; me.rpm = Math.max(1500, me.rpm * GEARS[me.gear] / GEARS[me.gear - 1]); me.boost = good ? 0.9 : 0
      tone(good ? 760 : 240, .08, "square", .07); k.$(".dr-status").textContent = good ? "Perfect shift" : me.rpm < 4000 ? "Early shift" : "Late shift"
    }
  }
  function physics(c, dt, auto, skill) {
    if (auto && c.gear < MAXG && c.rpm > 6100 + (Math.random() - .5) * 600 / skill) { c.gear++; c.rpm *= GEARS[c.gear] / GEARS[c.gear - 1]; c.boost = .45 * skill }
    const torque = c.rpm < 7200 ? 0.6 + 0.4 * Math.sin(Math.min(1, c.rpm / 7000) * Math.PI * .85) : 0.15
    const a = torque * GEARS[c.gear] * 4.6 * (auto ? skill : 1) + (c.boost > 0 ? 3 : 0) - c.v * c.v * 0.0011
    c.boost = Math.max(0, (c.boost || 0) - dt)
    c.v = Math.max(0, c.v + a * dt); c.rpm = Math.min(7600, 900 + c.v * GEARS[c.gear] * 62)
    c.x += c.v * dt
    if (!c.done && c.x >= DIST) c.done = t
  }
  function finish(ok) {
    k.running = false
    if (ok && me.done < bot.done) { if (!best || me.done < best) { best = me.done; store.set("drag-best", best); k.$(".dr-best").textContent = fmt(best) } }
    k.overlay(!ok ? "Jump start" : me.done < bot.done ? `You win · ${fmt(me.done)} s` : `Bot wins · ${fmt(bot.done)} s`, "Race again")
  }
  function update(dt) {
    if (state === "wait") { lights += dt; if (lights > 3) { state = "go"; tone(880, .3, "triangle"); k.$(".dr-status").textContent = "Go" } else if (Math.floor(lights) !== Math.floor(lights - dt)) tone(440, .12, "triangle"); return }
    if (state !== "go") return
    t += dt
    if (!me.done) physics(me, dt, false, 1); if (!bot.done) physics(bot, dt, true, +k.$(".dr-bot").value)
    if (me.done && bot.done) finish(true)
    k.$(".dr-g").textContent = me.gear; k.$(".dr-v").textContent = Math.round(me.v * 3.6); k.$(".dr-t").textContent = fmt(me.done || t)
  }
  function draw() {
    ctx.fillStyle = "#141218"; ctx.fillRect(0, 0, W, H)
    const cam = Math.max(0, Math.min(DIST - 40, me.x - 20)), sx = x => 60 + (x - cam) * 14
    ctx.fillStyle = P.bg200; ctx.fillRect(0, 120, W, 180)
    ctx.fillStyle = P.line; for (let m = Math.floor(cam / 10) * 10; m < cam + 60; m += 10) { const x = sx(m); ctx.fillRect(x, 208, 30, 4) }
    const fx = sx(DIST); for (let y = 120; y < 300; y += 15) { ctx.fillStyle = (y / 15) % 2 ? P.ink : P.bg000; ctx.fillRect(fx, y, 15, 15); ctx.fillStyle = (y / 15) % 2 ? P.bg000 : P.ink; ctx.fillRect(fx + 15, y, 15, 15) }
    const drawCar = (c, y, col) => { const x = sx(c.x); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - 70, y - 18, 80, 30, 10); ctx.fill(); ctx.beginPath(); ctx.roundRect(x - 50, y - 34, 40, 20, 8); ctx.fill(); ctx.fillStyle = "#111014"; ctx.beginPath(); ctx.arc(x - 52, y + 12, 11, 0, 7); ctx.arc(x - 8, y + 12, 11, 0, 7); ctx.fill() }
    drawCar(bot, 172, P.info); drawCar(me, 262, P.accent)
    // lights
    for (let i = 0; i < 3; i++) { ctx.fillStyle = state === "wait" && lights > i ? P.warning : state === "go" ? P.success : P.bg300; ctx.beginPath(); ctx.arc(W - 150 + i * 40, 70, 14, 0, 7); ctx.fill() }
    // tachometer
    const r = me.rpm / 8000, gx = 40, gy = 340, gw = W - 80
    ctx.fillStyle = P.bg200; ctx.fillRect(gx, gy, gw, 26)
    ctx.fillStyle = "rgba(111,207,122,.35)"; ctx.fillRect(gx + gw * 5600 / 8000, gy, gw * 1400 / 8000, 26)
    ctx.fillStyle = me.rpm > 7000 ? P.danger : P.accent; ctx.fillRect(gx, gy, gw * r, 26)
    ctx.fillStyle = P.inkMuted; ctx.font = "600 14px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.fillText(`RPM ${Math.round(me.rpm)}`, gx, gy + 48)
  }
  k.canvas.addEventListener("pointerdown", () => k.onKey("shift"))
  k.loop(update, draw)
  k.onStart(() => { reset(); k.running = true; k.hide(); k.$(".dr-status").textContent = "Wait for green" })
  reset(); k.overlay("", "Start")
}
