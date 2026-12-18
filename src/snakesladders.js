// Snakes & Ladders: the traditional race board. You against up to three bots. Own code and board.
import { icon } from "./icons.js"
import { tone } from "./kit.js"
const JUMPS = { 3: 22, 8: 30, 28: 84, 21: 42, 50: 67, 71: 92, 80: 99, 17: 4, 54: 34, 62: 19, 64: 60, 87: 36, 93: 73, 95: 75, 98: 79 }
const COL = ["var(--accent)", "var(--info)", "var(--success)", "var(--warning)"], NAMES = ["You", "Bot Blue", "Bot Green", "Bot Yellow"]
const xy = n => { const i = n - 1, row = Math.floor(i / 10), col = row % 2 ? 9 - (i % 10) : i % 10; return [col * 10 + 5, (9 - row) * 10 + 5] }
export function mountSnakesLadders(root) {
  let board = `<rect width="100" height="100" rx="2" fill="var(--bg-200)"/>`
  for (let n = 1; n <= 100; n++) { const [x, y] = xy(n); board += `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="${(Math.floor((n - 1) / 10) + n) % 2 ? "var(--bg-300)" : "var(--bg-200)"}"/><text x="${x - 4}" y="${y - 2}" font-size="2.6" fill="var(--ink-subtle)">${n}</text>` }
  for (const [a, b] of Object.entries(JUMPS)) {
    const [x1, y1] = xy(+a), [x2, y2] = xy(b)
    if (b > a) { const dx = y2 - y1, dy = x1 - x2, L = Math.hypot(dx, dy), ox = dx / L * 1.6, oy = dy / L * 1.6; board += `<g stroke="var(--warning)" stroke-width=".8" stroke-linecap="round"><line x1="${x1 + ox}" y1="${y1 + oy}" x2="${x2 + ox}" y2="${y2 + oy}"/><line x1="${x1 - ox}" y1="${y1 - oy}" x2="${x2 - ox}" y2="${y2 - oy}"/>${Array.from({ length: Math.floor(Math.hypot(x2 - x1, y2 - y1) / 3) }, (_, k, n = Math.floor(Math.hypot(x2 - x1, y2 - y1) / 3)) => { const t = (k + .5) / n, mx = x1 + (x2 - x1) * t, my = y1 + (y2 - y1) * t; return `<line x1="${mx + ox}" y1="${my + oy}" x2="${mx - ox}" y2="${my - oy}"/>` }).join("")}</g>` }
    else { const mx = (x1 + x2) / 2 + (y2 - y1) * .25, my = (y1 + y2) / 2 - (x2 - x1) * .25; board += `<path d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}" stroke="var(--danger)" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".85"/><circle cx="${x1}" cy="${y1}" r="1.8" fill="var(--danger)"/>` }
  }
  root.innerHTML = `
    <div class="play">
      <div class="board-wrap"><svg class="sl-board" viewBox="0 0 100 100" role="img" aria-label="Snakes and ladders board">${board}<g class="sl-tokens"></g></svg></div>
      <aside class="kd-panel panel">
        <p class="status sl-status">Your turn</p>
        <div class="ld-die sl-die"></div>
        <div class="btns"><button class="kd-btn kd-btn-primary sl-roll" data-i="dices">Roll</button><button class="kd-btn sl-new" data-i="rotate-ccw">New game</button></div>
        <label class="kd-field">Players<select class="kd-select sl-n"><option value="2">2</option><option value="3">3</option><option value="4" selected>4</option></select></label>
        <ul class="ld-players sl-players"></ul>
      </aside>
    </div>`
  const $ = s => root.querySelector(s)
  let pos, cur, n, over, busy
  function draw() {
    const groups = {}; pos.forEach((p, i) => { (groups[p] = groups[p] || []).push(i) })
    $(".sl-tokens").innerHTML = pos.map((p, i) => { if (!p) return ""; const [x, y] = xy(p), g = groups[p], k = g.indexOf(i), off = g.length > 1 ? [[-2, -2], [2, -2], [-2, 2], [2, 2]][k] : [0, 0]; return `<circle cx="${x + off[0]}" cy="${y + off[1]}" r="2.6" fill="${COL[i]}" stroke="var(--bg-000)" stroke-width=".6"/>` }).join("")
    $(".sl-players").innerHTML = pos.map((p, i) => `<li class="${i === cur && !over ? "on" : ""}"><i style="background:${COL[i]}"></i>${NAMES[i]}<span>${p || "–"}</span></li>`).join("")
    $(".sl-roll").disabled = cur !== 0 || over || busy
  }
  function reset() { n = +$(".sl-n").value; pos = Array(n).fill(0); cur = 0; over = false; busy = false; $(".sl-die").innerHTML = ""; $(".sl-status").textContent = "Your turn"; draw() }
  function turn() {
    busy = true
    const d = 1 + Math.floor(Math.random() * 6); $(".sl-die").innerHTML = icon("dice-" + d, "die"); $(".sl-die").style.color = COL[cur]; tone(300 + d * 30, .06, "square", .05)
    let p = pos[cur] + d; if (p > 100) p = pos[cur]
    pos[cur] = p; draw()
    setTimeout(() => {
      if (JUMPS[p]) { const up = JUMPS[p] > p; pos[cur] = JUMPS[p]; tone(up ? 700 : 180, .2, "triangle"); $(".sl-status").textContent = `${NAMES[cur]} ${up ? "climbs" : "slides"} to ${pos[cur]}`; draw() }
      if (pos[cur] === 100) { over = true; busy = false; $(".sl-status").textContent = cur ? `${NAMES[cur]} wins` : "You win"; draw(); return }
      setTimeout(() => {
        if (d !== 6) cur = (cur + 1) % n
        busy = false; draw()
        if (cur) { $(".sl-status").textContent = `${NAMES[cur]}'s turn`; setTimeout(turn, 500) } else $(".sl-status").textContent = d === 6 ? "Six! Roll again" : "Your turn"
      }, JUMPS[p] ? 600 : 300)
    }, 450)
  }
  $(".sl-roll").onclick = () => { if (!cur && !over && !busy) turn() }
  $(".sl-new").onclick = reset; $(".sl-n").onchange = reset
  reset()
}
