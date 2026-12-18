// Snake: classic grid snake, own code.
import { shell, store, rr } from "./kit.js"
export function mountSnake(root) {
  const N = 20, S = 30
  const k = shell(root, {
    w: N * S, h: N * S,
    hud: `<span>Score <b class="sn-score">0</b></span><span>Best <b class="sn-best">0</b></span>`,
    panel: `<p class="status sn-status">Arrow keys or WASD</p>
      <label class="kd-field">Speed<select class="kd-select sn-speed"><option value="9">Slow</option><option value="13" selected>Normal</option><option value="18">Fast</option></select></label>
      <label class="kd-field">Walls<select class="kd-select sn-walls"><option value="1" selected>Solid</option><option value="0">Wrap</option></select></label>`,
    touch: [["left", "chevron-left"], ["up", "chevron-up"], ["down", "chevron-down"], ["right", "chevron-right"]],
    keymap: { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down" },
  })
  const { ctx, P } = k
  const D = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }
  let snake, dir, queue, food, score, t, best = store.get("snake-best")
  k.$(".sn-best").textContent = best
  const free = () => { let p; do p = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)]; while (snake.some(s => s[0] === p[0] && s[1] === p[1])); return p }
  function reset() { snake = [[8, 10], [7, 10], [6, 10]]; dir = D.right; queue = []; score = 0; t = 0; food = free(); k.$(".sn-score").textContent = 0 }
  k.onKey = name => {
    const d = D[name]; if (!d) return
    const last = queue.length ? queue[queue.length - 1] : dir
    if (d[0] === -last[0] && d[1] === -last[1]) return
    if (queue.length < 3) queue.push(d)
    if (!k.running) start()
  }
  function start() { reset(); k.running = true; k.hide(); k.$(".sn-status").textContent = "Go" }
  function over() {
    k.running = false
    if (score > best) { best = score; store.set("snake-best", best); k.$(".sn-best").textContent = best }
    k.$(".sn-status").textContent = "Game over"; k.overlay(`Score ${score}`, "Play again")
  }
  function step() {
    if (queue.length) dir = queue.shift()
    let h = [snake[0][0] + dir[0], snake[0][1] + dir[1]]
    if (k.$(".sn-walls").value === "0") h = [(h[0] + N) % N, (h[1] + N) % N]
    else if (h[0] < 0 || h[1] < 0 || h[0] >= N || h[1] >= N) return over()
    if (snake.slice(0, -1).some(s => s[0] === h[0] && s[1] === h[1])) return over()
    snake.unshift(h)
    if (h[0] === food[0] && h[1] === food[1]) { score++; k.$(".sn-score").textContent = score; food = free() } else snake.pop()
  }
  k.loop(dt => { t += dt; const p = 1 / +k.$(".sn-speed").value; while (t >= p && k.running) { t -= p; step() } }, () => {
    ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, N * S, N * S)
    ctx.fillStyle = P.bg200; for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if ((x + y) % 2) ctx.fillRect(x * S, y * S, S, S)
    ctx.fillStyle = P.warning; ctx.beginPath(); ctx.arc(food[0] * S + S / 2, food[1] * S + S / 2, S * .36, 0, 7); ctx.fill()
    snake.forEach((s, i) => { ctx.fillStyle = i ? P.accent : P.accentText; rr(ctx, s[0] * S + 2, s[1] * S + 2, S - 4, S - 4, 7); ctx.fill() })
    const h = snake[0]; ctx.fillStyle = P.onAccent
    ctx.beginPath(); ctx.arc(h[0] * S + S / 2 + dir[0] * 5 - dir[1] * 6, h[1] * S + S / 2 + dir[1] * 5 - dir[0] * 6, 3, 0, 7); ctx.arc(h[0] * S + S / 2 + dir[0] * 5 + dir[1] * 6, h[1] * S + S / 2 + dir[1] * 5 + dir[0] * 6, 3, 0, 7); ctx.fill()
  })
  // swipe on the board
  let sw = null
  k.canvas.addEventListener("pointerdown", e => { sw = [e.clientX, e.clientY] })
  k.canvas.addEventListener("pointerup", e => { if (!sw) return; const dx = e.clientX - sw[0], dy = e.clientY - sw[1]; sw = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return; k.onKey(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up")) })
  k.onStart(start)
  reset(); k.overlay("", "Start")
}
