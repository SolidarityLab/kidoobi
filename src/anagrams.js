// Anagrams: unscramble the word by tapping the letters in order. 90-second rounds. Own code, own word lists.
import { store, tone } from "./kit.js"
import { WORDS } from "./charades.js"
export function mountAnagrams(root) {
  const POOL = Object.entries(WORDS).flatMap(([c, ws]) => ws.filter(w => /^[a-z]{4,9}$/.test(w)).map(w => [c, w]))
  root.innerHTML = `
    <div class="play qz-play">
      <div class="qz-card kd-panel ag-card">
        <div class="qz-top"><span class="kd-badge ag-cat">–</span><b class="ch-time ag-time">90</b></div>
        <div class="ag-ans"></div>
        <div class="ag-tiles"></div>
        <div class="btns ag-ctl"><button class="kd-btn ag-back" data-i="undo-2">Back</button><button class="kd-btn ag-skip">Skip</button></div>
        <div class="btns ms-startb ag-startb"><button class="kd-btn kd-btn-primary ag-go">Start</button></div>
      </div>
      <aside class="kd-panel panel">
        <p class="status ag-status">90 seconds</p>
        <div class="plo-meta"><span>Solved <b class="ag-s">0</b></span><span>Best <b class="ag-best">0</b></span></div>
        <p class="kd-subtle">The category is your hint. You can also type on the keyboard.</p>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), view = root.closest("[data-view]")
  let word, tiles, used, score = 0, left = 0, timer = null, best = store.get("anagrams-best")
  $(".ag-best").textContent = best
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]] } return a }
  function next() {
    const [c, w] = POOL[Math.floor(Math.random() * POOL.length)]; word = w; used = []
    do tiles = shuffle(w.split("")); while (tiles.join("") === w)
    $(".ag-cat").textContent = c; draw()
  }
  function draw() {
    $(".ag-ans").innerHTML = word.split("").map((_, i) => `<span>${used[i] !== undefined ? tiles[used[i]] : ""}</span>`).join("")
    $(".ag-tiles").innerHTML = tiles.map((t, i) => `<button class="kd-btn ag-t" data-n="${i}" ${used.includes(i) ? "disabled" : ""}>${t}</button>`).join("")
  }
  function pick(i) {
    if (!timer || used.includes(i)) return
    used.push(i); tone(400 + used.length * 40, .04, "triangle", .05); draw()
    if (used.length === word.length) {
      if (used.map(j => tiles[j]).join("") === word) { score++; $(".ag-s").textContent = score; tone(780, .15, "triangle"); setTimeout(next, 250) }
      else { $(".ag-ans").classList.add("bad"); setTimeout(() => { $(".ag-ans").classList.remove("bad"); used = []; draw() }, 450) }
    }
  }
  function end() {
    clearInterval(timer); timer = null; $(".ag-startb").hidden = false; $(".ag-go").textContent = "Play again"; $(".ag-status").textContent = `Time · the word was ${word}`
    if (score > best) { best = score; store.set("anagrams-best", best); $(".ag-best").textContent = best }
  }
  $(".ag-tiles").addEventListener("click", e => { const b = e.target.closest("[data-n]"); if (b) pick(+b.dataset.n) })
  $(".ag-back").onclick = () => { used.pop(); draw() }
  $(".ag-skip").onclick = () => { if (timer) next() }
  addEventListener("keydown", e => {
    if (!root.isConnected || view?.hidden || !timer) return
    if (e.key === "Backspace") { used.pop(); draw(); e.preventDefault(); return }
    const i = tiles.findIndex((t, j) => t === e.key.toLowerCase() && !used.includes(j)); if (i >= 0) { pick(i); e.preventDefault() }
  })
  $(".ag-go").onclick = () => {
    score = 0; $(".ag-s").textContent = 0; left = 90; $(".ag-time").textContent = left; $(".ag-startb").hidden = true; $(".ag-status").textContent = "Go"; next()
    clearInterval(timer); timer = setInterval(() => { if (view?.hidden) return; $(".ag-time").textContent = --left; if (left <= 0) end() }, 1000)
  }
  word = "start"; tiles = []; used = []
}
