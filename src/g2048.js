// 2048: slide tiles, merge equal numbers. Own code of the well-known open game mechanic.
import { store } from "./kit.js"
export function mount2048(root) {
  root.innerHTML = `
    <div class="play">
      <div class="board-wrap"><div class="g2-board" tabindex="0">${Array.from({ length: 16 }, () => `<div class="g2-c"></div>`).join("")}</div></div>
      <aside class="kd-panel panel">
        <p class="status g2-status">Arrow keys or swipe</p>
        <div class="plo-meta"><span>Score <b class="g2-s">0</b></span><span>Best <b class="g2-b">0</b></span></div>
        <div class="btns"><button class="kd-btn kd-btn-primary g2-new" data-i="rotate-ccw">New game</button><button class="kd-btn g2-undo" data-i="undo-2">Undo</button></div>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), cells = [...root.querySelectorAll(".g2-c")], view = root.closest("[data-view]")
  let g, score, prev = null, best = store.get("2048-best"), won = false
  $(".g2-b").textContent = best
  const add = () => { const e = g.map((v, i) => v ? -1 : i).filter(i => i >= 0); if (e.length) g[e[Math.floor(Math.random() * e.length)]] = Math.random() < .9 ? 2 : 4 }
  function draw(news = []) {
    cells.forEach((c, i) => { const v = g[i]; c.textContent = v || ""; c.className = "g2-c" + (v ? ` v${Math.min(v, 4096)}` : "") + (news.includes(i) ? " pop" : "") })
    $(".g2-s").textContent = score
  }
  function reset() { g = Array(16).fill(0); score = 0; prev = null; won = false; add(); add(); $(".g2-status").textContent = "Arrow keys or swipe"; draw() }
  const canMove = () => g.some((v, i) => !v || (i % 4 < 3 && g[i + 1] === v) || (i < 12 && g[i + 4] === v))
  function move(dir) {
    const idx = r => [0, 1, 2, 3].map(c => dir === "left" ? r * 4 + c : dir === "right" ? r * 4 + 3 - c : dir === "up" ? c * 4 + r : (3 - c) * 4 + r)
    const before = g.slice(), sc = score, merged = []
    for (let r = 0; r < 4; r++) {
      const ix = idx(r), line = ix.map(i => g[i]).filter(Boolean), out = []
      for (let j = 0; j < line.length; j++) { if (line[j] === line[j + 1]) { out.push(line[j] * 2); score += line[j] * 2; merged.push(ix[out.length - 1]); j++ } else out.push(line[j]) }
      ix.forEach((i, j) => g[i] = out[j] || 0)
    }
    if (g.every((v, i) => v === before[i])) return
    prev = { g: before, score: sc }
    add(); draw(merged)
    if (score > best) { best = score; store.set("2048-best", best); $(".g2-b").textContent = best }
    if (!won && g.includes(2048)) { won = true; $(".g2-status").textContent = "2048! Keep going" }
    if (!canMove()) $(".g2-status").textContent = "No moves left"
  }
  const KEYS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down" }
  addEventListener("keydown", e => { if (!root.isConnected || view?.hidden || !KEYS[e.code] || e.target.closest?.("select,input")) return; e.preventDefault(); move(KEYS[e.code]) })
  const board = $(".g2-board"); board.style.touchAction = "none"
  let sw = null
  board.addEventListener("pointerdown", e => { sw = [e.clientX, e.clientY] })
  board.addEventListener("pointerup", e => { if (!sw) return; const dx = e.clientX - sw[0], dy = e.clientY - sw[1]; sw = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up")) })
  $(".g2-new").onclick = reset
  $(".g2-undo").onclick = () => { if (!prev) return; g = prev.g; score = prev.score; prev = null; draw() }
  reset()
}
