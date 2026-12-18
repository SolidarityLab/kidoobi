// Slot Racer: hold to go, let go before the bends or you fly off the track. Five laps against a bot. Own code.
import { shell, store, tone } from "./kit.js"
export function mountSlotRacer(root) {
  const W = 800, H = 500, CX = 400, CY = 250, SL = 360, LAPS = 5
  const k = shell(root, {
    w: W, h: H,
    hud: `<span>Lap <b class="sr-l">1</b>/${LAPS}</span><span>Time <b class="sr-t">0.0</b></span>`,
    panel: `<p class="status sr-status">Hold to go · release in bends</p>
      <div class="plo-meta"><span>Best <b class="sr-b">–</b></span></div>
      <label class="kd-field">Bot<select class="kd-select sr-bot"><option value="0.9">Easy</option><option value="1" selected>Normal</option><option value="1.08">Hard</option></select></label>`,
    touch: [["gas", "chevron-up"]],
    keymap: { Space: "gas", ArrowUp: "gas", KeyW: "gas" },
  })
  const { ctx, P, keys } = k
  // stadium track: two straights of length SL joined by half circles; lane radius differs
  const lane = r => ({ r, len: 2 * SL + 2 * Math.PI * r })
  const L = [lane(150), lane(190)]
  function at(s, ln) {
    const { r, len } = L[ln]; s = ((s % len) + len) % len
    if (s < SL) return { x: CX - SL / 2 + s, y: CY + r, a: 0, bend: false }
    s -= SL; if (s < Math.PI * r) { const t = s / r; return { x: CX + SL / 2 + Math.sin(t) * r, y: CY + Math.cos(t) * r, a: -t, bend: true } }
    s -= Math.PI * r; if (s < SL) return { x: CX + SL / 2 - s, y: CY - r, a: Math.PI, bend: false }
    s -= SL; const t = s / r; return { x: CX - SL / 2 - Math.sin(t) * r, y: CY - Math.cos(t) * r, a: Math.PI - t, bend: true }
  }
  let me, bot, t, best = store.get("slot-best", 0)
  const fmt = x => x.toFixed(1)
  k.$(".sr-b").textContent = best ? fmt(best) : "–"
  const car = ln => ({ ln, s: 0, v: 0, off: 0, done: 0 })
  function reset() { me = car(1); bot = car(0); t = 0 }
  function drive(c, gas, dt) {
    if (c.off > 0) { c.off -= dt; c.v = 0; return }
    const p = at(c.s, c.ln), lim = Math.sqrt(L[c.ln].r) * 26
    c.v += (gas ? 420 : -260) * dt; c.v = Math.max(0, Math.min(620, c.v))
    if (p.bend && c.v > lim) { c.off = 1.2; c.v = 0; if (c === me) { tone(120, .4, "sawtooth", .12); k.$(".sr-status").textContent = "Off the track" } }
    c.s += c.v * dt
    if (!c.done && c.s >= LAPS * L[c.ln].len) c.done = t
  }
  function update(dt) {
    t += dt
    const bp = at(bot.s, 0), ahead = at(bot.s + 60, 0), skill = +k.$(".sr-bot").value, blim = Math.sqrt(L[0].r) * 26 * .96
    drive(me, keys.gas, dt); drive(bot, !((bp.bend || ahead.bend) && bot.v > blim * .97), dt * skill)
    if (me.off <= 0 && k.$(".sr-status").textContent === "Off the track") k.$(".sr-status").textContent = "Hold to go · release in bends"
    k.$(".sr-l").textContent = Math.min(LAPS, 1 + Math.floor(me.s / L[1].len)); k.$(".sr-t").textContent = fmt(me.done || t)
    if (me.done && (bot.done || t > me.done + 8)) end()
    if (bot.done && !me.done && t > bot.done + 20) end()
  }
  function end() {
    k.running = false
    const won = me.done && (!bot.done || me.done < bot.done)
    if (won && (!best || me.done < best)) { best = me.done; store.set("slot-best", best); k.$(".sr-b").textContent = fmt(best) }
    k.overlay(won ? `You win · ${fmt(me.done)} s` : "Bot wins", "Race again")
  }
  function draw() {
    ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, W, H)
    ctx.lineCap = "round"; ctx.lineJoin = "round"
    const path = r => { ctx.beginPath(); ctx.moveTo(CX - SL / 2, CY + r); ctx.lineTo(CX + SL / 2, CY + r); ctx.arc(CX + SL / 2, CY, r, Math.PI / 2, -Math.PI / 2, true); ctx.lineTo(CX - SL / 2, CY - r); ctx.arc(CX - SL / 2, CY, r, -Math.PI / 2, Math.PI / 2, true) }
    path(170); ctx.strokeStyle = "#3d3a44"; ctx.lineWidth = 90; ctx.stroke()
    path(170); ctx.strokeStyle = P.bg100; ctx.lineWidth = 2; ctx.setLineDash([12, 12]); ctx.stroke(); ctx.setLineDash([])
    for (const l of L) { path(l.r); ctx.strokeStyle = "#141218"; ctx.lineWidth = 4; ctx.stroke() }
    ctx.fillStyle = P.ink; ctx.fillRect(CX - SL / 2 - 3, CY + 125, 6, 90)
    const drawCar = (c, col) => {
      const p = at(c.s, c.ln); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a)
      if (c.off > 0) ctx.globalAlpha = .4 + .3 * Math.sin(c.off * 20)
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-22, -11, 44, 22, 7); ctx.fill(); ctx.fillStyle = "rgba(20,18,26,.7)"; ctx.fillRect(-2, -8, 12, 16)
      ctx.restore(); ctx.globalAlpha = 1
    }
    drawCar(bot, P.info); drawCar(me, P.accent)
    const sp = me.v / 620; ctx.fillStyle = P.bg300; ctx.fillRect(CX - 100, CY - 6, 200, 12); ctx.fillStyle = sp > .8 ? P.danger : P.accent; ctx.fillRect(CX - 100, CY - 6, 200 * sp, 12)
  }
  k.canvas.addEventListener("pointerdown", () => { keys.gas = true }); for (const e of ["pointerup", "pointerleave", "pointercancel"]) k.canvas.addEventListener(e, () => { keys.gas = false })
  k.loop(update, draw)
  k.onStart(() => { reset(); k.running = true; k.hide() })
  reset(); k.overlay("", "Start")
}
