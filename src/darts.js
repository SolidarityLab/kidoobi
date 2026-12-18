// Darts: the aim drifts; tap to throw. Five rounds of three darts, highest total wins. Own code.
import { shell, store, tone } from "./kit.js"
const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
export function mountDarts(root) {
  const W = 600, CX = 300, CY = 300, RB = 250
  const k = shell(root, {
    w: W, h: W,
    hud: `<span>Round <b class="dt-r">1</b>/5</span><span>Dart <b class="dt-d">1</b>/3</span><span>Total <b class="dt-t">0</b></span>`,
    panel: `<p class="status dt-status">Tap to throw</p>
      <div class="plo-meta"><span>Last <b class="dt-last">–</b></span><span>Best <b class="dt-best">0</b></span></div>
      <label class="kd-field">Steadiness<select class="kd-select dt-sway"><option value="0.6">Steady</option><option value="1" selected>Normal</option><option value="1.5">Shaky</option></select></label>`,
  })
  const { ctx, P } = k
  // ring radii as fractions of the board: bull 6.35, outer bull 15.9, triple 99-107, double 162-170 (mm, scaled)
  const r = mm => RB * mm / 170
  let darts, total, round, dart, t, aim, best = store.get("darts-best")
  k.$(".dt-best").textContent = best
  function scoreAt(x, y) {
    const dx = x - CX, dy = y - CY, d = Math.hypot(dx, dy)
    if (d <= r(6.35)) return [50, "Bull"]; if (d <= r(15.9)) return [25, "25"]; if (d > r(170)) return [0, "Miss"]
    let a = Math.atan2(dx, -dy) * 180 / Math.PI; a = (a + 360 + 9) % 360
    const n = ORDER[Math.floor(a / 18)]
    if (d >= r(99) && d <= r(107)) return [n * 3, "T" + n]; if (d >= r(162)) return [n * 2, "D" + n]; return [n, String(n)]
  }
  function reset() { darts = []; total = 0; round = 1; dart = 1; t = Math.random() * 10; hud() }
  const hud = () => { k.$(".dt-r").textContent = round; k.$(".dt-d").textContent = dart; k.$(".dt-t").textContent = total }
  k.canvas.addEventListener("pointerdown", () => {
    if (!k.running) return
    const [s, label] = scoreAt(aim.x, aim.y); darts.push({ x: aim.x, y: aim.y }); total += s
    k.$(".dt-last").textContent = label; tone(s >= 50 ? 900 : s ? 500 + s * 4 : 150, .08, "triangle")
    if (++dart > 3) { dart = 1; round++; setTimeout(() => { if (k.running) darts = [] }, 700) }
    if (round > 5) { round = 5; dart = 3; k.running = false; if (total > best) { best = total; store.set("darts-best", best); k.$(".dt-best").textContent = best } k.$(".dt-status").textContent = "Done"; k.overlay(`Total ${total}`, "Play again") }
    hud()
  })
  function update(dt) { t += dt }
  function draw() {
    const sw = +k.$(".dt-sway").value * 70
    aim = { x: CX + Math.sin(t * 1.3) * sw + Math.sin(t * 3.1) * sw * .35, y: CY - r(103) + Math.cos(t * 1.1) * sw * .8 + Math.sin(t * 2.7) * sw * .3 }
    ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, W, W)
    ctx.fillStyle = "#141218"; ctx.beginPath(); ctx.arc(CX, CY, RB + 34, 0, 7); ctx.fill()
    for (let i = 0; i < 20; i++) {
      const a0 = (-99 + i * 18) * Math.PI / 180, a1 = a0 + Math.PI / 10, even = i % 2 === 0
      const seg = (r0, r1, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(CX, CY, r1, a0, a1); ctx.arc(CX, CY, r0, a1, a0, true); ctx.fill() }
      seg(r(15.9), r(170), even ? "#1d1a22" : "#ebe5f5")
      seg(r(99), r(107), even ? P.accentDeep : P.success); seg(r(162), r(170), even ? P.accentDeep : P.success)
      ctx.fillStyle = P.inkMuted; ctx.font = "700 20px Manrope, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"
      const am = a0 + Math.PI / 20; ctx.fillText(ORDER[i], CX + Math.cos(am) * (RB + 18), CY + Math.sin(am) * (RB + 18))
    }
    ctx.fillStyle = P.success; ctx.beginPath(); ctx.arc(CX, CY, r(15.9), 0, 7); ctx.fill()
    ctx.fillStyle = P.accentDeep; ctx.beginPath(); ctx.arc(CX, CY, r(6.35), 0, 7); ctx.fill()
    darts.forEach(d => { ctx.fillStyle = P.warning; ctx.beginPath(); ctx.arc(d.x, d.y, 5, 0, 7); ctx.fill(); ctx.strokeStyle = P.bg000; ctx.lineWidth = 2; ctx.stroke() })
    if (k.running) { ctx.strokeStyle = P.accentText; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(aim.x, aim.y, 12, 0, 7); ctx.moveTo(aim.x - 20, aim.y); ctx.lineTo(aim.x + 20, aim.y); ctx.moveTo(aim.x, aim.y - 20); ctx.lineTo(aim.x, aim.y + 20); ctx.stroke() }
  }
  k.loop(update, draw)
  k.onStart(() => { reset(); k.running = true; k.hide(); k.$(".dt-status").textContent = "Tap to throw" })
  reset(); k.overlay("", "Start")
}
