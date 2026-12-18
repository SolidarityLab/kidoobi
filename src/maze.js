// Maze: find the way out of a dark maze; each level is larger. Own code (recursive backtracker).
import { shell, store, tone } from "./kit.js"
export function mountMaze(root) {
  const W = 600
  const k = shell(root, {
    w: W, h: W,
    hud: `<span>Level <b class="mz-l">1</b></span><span>Time <b class="mz-t">0</b></span>`,
    panel: `<p class="status mz-status">Find the exit</p>
      <div class="plo-meta"><span>Best level <b class="mz-best">0</b></span></div>
      <label class="kd-field">Light<select class="kd-select mz-light"><option value="9">Wide</option><option value="4.5" selected>Lantern</option><option value="2.5">Candle</option></select></label>`,
    touch: [["left", "chevron-left"], ["up", "chevron-up"], ["down", "chevron-down"], ["right", "chevron-right"]],
    keymap: { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down" },
  })
  const { ctx, P, keys } = k
  const D = { up: [0, -1, 0], right: [1, 0, 1], down: [0, 1, 2], left: [-1, 0, 3] }
  let n, walls, seen, px, py, level = 1, time = 0, rep = 0, best = store.get("maze-best")
  k.$(".mz-best").textContent = best
  function gen() {
    n = 6 + level * 2
    walls = Array.from({ length: n * n }, () => [1, 1, 1, 1]); seen = new Uint8Array(n * n)
    const vis = new Uint8Array(n * n), st = [[0, 0]]; vis[0] = 1
    while (st.length) {
      const [x, y] = st[st.length - 1]
      const nb = Object.values(D).filter(([dx, dy]) => x + dx >= 0 && y + dy >= 0 && x + dx < n && y + dy < n && !vis[(y + dy) * n + x + dx])
      if (!nb.length) { st.pop(); continue }
      const [dx, dy, w] = nb[Math.floor(Math.random() * nb.length)]
      walls[y * n + x][w] = 0; walls[(y + dy) * n + x + dx][(w + 2) % 4] = 0; vis[(y + dy) * n + x + dx] = 1; st.push([x + dx, y + dy])
    }
    px = 0; py = 0; time = 0; k.$(".mz-l").textContent = level
  }
  function move(name) {
    const d = D[name]; if (!d || !k.running) return
    if (walls[py * n + px][d[2]]) return
    px += d[0]; py += d[1]; tone(240 + Math.random() * 40, .03, "square", .04)
    if (px === n - 1 && py === n - 1) {
      tone(660, .25, "triangle"); if (level > best) { best = level; store.set("maze-best", best); k.$(".mz-best").textContent = best }
      k.running = false; k.$(".mz-status").textContent = `Level ${level} in ${Math.round(time)} s`; level++; k.overlay(`Level ${level - 1} done`, "Next level")
    }
  }
  k.onKey = name => { if (!k.running) return; move(name); rep = -0.25 }
  let sw = null
  k.canvas.addEventListener("pointerdown", e => { sw = [e.clientX, e.clientY] })
  k.canvas.addEventListener("pointerup", e => { if (!sw) return; const dx = e.clientX - sw[0], dy = e.clientY - sw[1]; sw = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up")) })
  function update(dt) {
    time += dt; k.$(".mz-t").textContent = Math.floor(time)
    rep += dt; if (rep > 0.09) { rep = 0; for (const name of Object.keys(D)) if (keys[name]) { move(name); break } }
  }
  function draw() {
    const c = W / n, R = +k.$(".mz-light").value
    ctx.fillStyle = P.bg000; ctx.fillRect(0, 0, W, W)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const d = Math.hypot(x - px, y - py); if (d <= R) seen[y * n + x] = 1
      const a = d <= R ? 1 - d / (R + 1) * .6 : seen[y * n + x] ? .18 : 0
      if (!a) continue
      ctx.globalAlpha = a; ctx.fillStyle = P.bg200; ctx.fillRect(x * c, y * c, c, c)
      ctx.strokeStyle = P.accentDeep; ctx.lineWidth = Math.max(2, c / 8); ctx.lineCap = "round"; ctx.beginPath()
      const w = walls[y * n + x]
      if (w[0]) { ctx.moveTo(x * c, y * c); ctx.lineTo(x * c + c, y * c) }
      if (w[1]) { ctx.moveTo(x * c + c, y * c); ctx.lineTo(x * c + c, y * c + c) }
      if (w[2]) { ctx.moveTo(x * c, y * c + c); ctx.lineTo(x * c + c, y * c + c) }
      if (w[3]) { ctx.moveTo(x * c, y * c); ctx.lineTo(x * c, y * c + c) }
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = P.success; ctx.fillRect((n - 1) * c + c * .2, (n - 1) * c + c * .2, c * .6, c * .6)
    ctx.fillStyle = P.accent; ctx.beginPath(); ctx.arc(px * c + c / 2, py * c + c / 2, c * .32, 0, 7); ctx.fill()
  }
  k.loop(update, draw)
  k.onStart(() => { if (!walls || !k.running) gen(); k.running = true; k.hide(); k.$(".mz-status").textContent = "Find the exit" })
  gen(); k.overlay("", "Start")
}
