// Penalty: five kicks each against a bot. Tap where to shoot; when you keep goal, tap where to dive. Own code.
import { shell, store, tone } from "./kit.js"
export function mountPenalty(root) {
  const W = 800, H = 500, GX = 150, GY = 90, GW = 500, GH = 220
  const k = shell(root, {
    w: W, h: H,
    hud: `<span>You <b class="pn-y">0</b></span><span>Bot <b class="pn-b">0</b></span><span class="pn-turn"></span>`,
    panel: `<p class="status pn-status">Tap the goal to shoot</p>
      <div class="pn-dots"><div><span>You</span><i></i><i></i><i></i><i></i><i></i></div><div><span>Bot</span><i></i><i></i><i></i><i></i><i></i></div></div>
      <div class="plo-meta"><span>Wins <b class="pn-w">0</b></span><span>Losses <b class="pn-l">0</b></span></div>`,
  })
  const { ctx, P } = k
  let kicks, phase, anim, rec = store.get("penalty", { w: 0, l: 0 })
  const showRec = () => { k.$(".pn-w").textContent = rec.w; k.$(".pn-l").textContent = rec.l }
  showRec()
  const zone = (x, y) => [Math.max(0, Math.min(2, Math.floor((x - GX) / (GW / 3)))), Math.max(0, Math.min(1, Math.floor((y - GY) / (GH / 2))))]
  const center = ([c, r]) => ({ x: GX + GW / 6 + c * GW / 3, y: GY + GH / 4 + r * GH / 2 })
  function reset() { kicks = [[], []]; phase = 0; anim = null; score() }
  function score() {
    const s = kicks.map(a => a.filter(Boolean).length)
    k.$(".pn-y").textContent = s[0]; k.$(".pn-b").textContent = s[1]
    root.querySelectorAll(".pn-dots>div").forEach((d, p) => d.querySelectorAll("i").forEach((i, j) => { const v = kicks[p][kicks[p].length > 5 ? kicks[p].length - 5 + j : j]; i.className = v === true ? "in" : v === false ? "out" : "" }))
    k.$(".pn-status").textContent = phase === 0 ? "Tap the goal to shoot" : "Tap where to dive"
  }
  function decided() {
    const [a, b] = kicks, n = Math.max(a.length, b.length), sa = a.filter(Boolean).length, sb = b.filter(Boolean).length
    if (a.length <= 5 && b.length <= 5) { const ra = 5 - a.length, rb = 5 - b.length; if (sa + ra < sb || sb + rb < sa) return true; return a.length === 5 && b.length === 5 && sa !== sb }
    return a.length === b.length && sa !== sb && n > 5
  }
  k.canvas.addEventListener("pointerdown", e => {
    if (!k.running || anim) return
    const p = k.point(e), z = zone(p.x, p.y)
    const bot = [Math.floor(Math.random() * 3), Math.floor(Math.random() * 2)]
    if (phase === 0) {
      const miss = p.x < GX - 10 || p.x > GX + GW + 10 || p.y < GY - 10 || p.y > GY + GH
      const goal = !miss && !(bot[0] === z[0] && (bot[1] === z[1] || Math.random() < .3))
      anim = { t: 0, ball: { x: p.x, y: p.y }, keeper: bot, goal, who: 0 }
    } else {
      const shot = bot, onTarget = Math.random() > .08, c = center(shot)
      const goal = onTarget && !(z[0] === shot[0] && (z[1] === shot[1] || Math.random() < .3))
      anim = { t: 0, ball: onTarget ? { x: c.x + (Math.random() - .5) * 60, y: c.y + (Math.random() - .5) * 40 } : { x: GX + GW + 40, y: GY - 30 }, keeper: z, goal, who: 1 }
    }
  })
  function update(dt) {
    if (!anim) return
    anim.t += dt
    if (anim.t > 1.3) {
      kicks[anim.who].push(anim.goal); tone(anim.goal === (anim.who === 0) ? 700 : 200, .2, "triangle")
      phase = 1 - phase; anim = null; score()
      if (phase === 0 && decided()) {
        const [a, b] = kicks.map(x => x.filter(Boolean).length), won = a > b
        k.running = false; won ? rec.w++ : rec.l++; store.set("penalty", rec); showRec()
        k.$(".pn-status").textContent = won ? "You win" : "You lose"; k.overlay(`${a} : ${b}`, "Play again")
      }
    }
  }
  function draw() {
    ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = "#2c3a33"; ctx.fillRect(0, GY + GH, W, H - GY - GH)
    ctx.strokeStyle = P.line; ctx.lineWidth = 1
    for (let x = GX; x <= GX + GW; x += 25) { ctx.beginPath(); ctx.moveTo(x, GY); ctx.lineTo(x, GY + GH); ctx.stroke() }
    for (let y = GY; y <= GY + GH; y += 25) { ctx.beginPath(); ctx.moveTo(GX, y); ctx.lineTo(GX + GW, y); ctx.stroke() }
    ctx.strokeStyle = P.ink; ctx.lineWidth = 10; ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(GX, GY + GH); ctx.lineTo(GX, GY); ctx.lineTo(GX + GW, GY); ctx.lineTo(GX + GW, GY + GH); ctx.stroke()
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(60, GY + GH + 4); ctx.lineTo(W - 60, GY + GH + 4); ctx.stroke()
    // keeper
    const t = anim ? Math.min(1, anim.t / .45) : 0, kc = anim ? center(anim.keeper) : { x: W / 2, y: GY + GH - 60 }
    const kx = W / 2 + (kc.x - W / 2) * t, ky = GY + GH - 60 + (kc.y - (GY + GH - 60)) * t, tilt = anim ? (anim.keeper[0] - 1) * t * .9 : 0
    ctx.save(); ctx.translate(kx, ky); ctx.rotate(tilt)
    ctx.fillStyle = phase === 1 && !anim || anim?.who === 1 ? P.accent : P.info
    ctx.beginPath(); ctx.roundRect(-22, -30, 44, 70, 14); ctx.fill()
    ctx.beginPath(); ctx.arc(0, -46, 16, 0, 7); ctx.fill()
    ctx.lineWidth = 12; ctx.lineCap = "round"; ctx.strokeStyle = ctx.fillStyle; ctx.beginPath(); ctx.moveTo(-20, -20); ctx.lineTo(-60, -50); ctx.moveTo(20, -20); ctx.lineTo(60, -50); ctx.stroke()
    ctx.restore()
    // ball
    const bt = anim ? Math.min(1, anim.t / .5) : 0, sx = W / 2, sy = H - 50
    const bx = anim ? sx + (anim.ball.x - sx) * bt : sx, by = anim ? sy + (anim.ball.y - sy) * bt - Math.sin(bt * Math.PI) * 40 : sy, br = 18 - bt * 8
    ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill()
    ctx.fillStyle = P.bg000; ctx.beginPath(); ctx.arc(bx - br * .2, by - br * .2, br * .35, 0, 7); ctx.fill()
    if (anim && anim.t > .5) { ctx.fillStyle = anim.goal ? P.success : P.danger; ctx.font = "800 56px Manrope, sans-serif"; ctx.textAlign = "center"; ctx.fillText(anim.goal ? "GOAL" : "NO GOAL", W / 2, 60) }
  }
  k.loop(update, draw)
  k.onStart(() => { reset(); k.running = true; k.hide() })
  reset(); k.overlay("", "Start")
}
