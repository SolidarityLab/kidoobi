// Math Sprint: solve as many sums as you can in 60 seconds. Own code.
import { store, tone } from "./kit.js"
export function mountMathSprint(root) {
  root.innerHTML = `
    <div class="play qz-play">
      <div class="qz-card kd-panel ms-card">
        <div class="qz-top"><span class="kd-badge ms-lv">–</span><b class="ch-time ms-time">60</b></div>
        <h2 class="ms-q">Ready?</h2>
        <div class="ms-in" aria-live="polite"></div>
        <div class="ms-pad">${[7, 8, 9, 4, 5, 6, 1, 2, 3, "−", 0, "⌫"].map(k => `<button class="kd-btn ms-k" data-k="${k}">${k}</button>`).join("")}</div>
        <div class="btns ms-startb"><button class="kd-btn kd-btn-primary ms-go">Start</button></div>
      </div>
      <aside class="kd-panel panel">
        <p class="status ms-status">60 seconds</p>
        <div class="plo-meta"><span>Score <b class="ms-s">0</b></span><span>Best <b class="ms-best">0</b></span></div>
        <label class="kd-field">Level<select class="kd-select ms-level"><option value="1">Easy</option><option value="2" selected>Medium</option><option value="3">Hard</option></select></label>
        <p class="kd-subtle">Type the answer. It is checked as you type.</p>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), view = root.closest("[data-view]")
  let q, input = "", score = 0, left = 0, timer = null, bests = store.get("math-best", {})
  const lvl = () => $(".ms-level").value
  const showBest = () => { $(".ms-best").textContent = bests[lvl()] || 0; $(".ms-lv").textContent = $(".ms-level").selectedOptions[0].text }
  showBest()
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
  function make() {
    const L = +lvl(), op = ["+", "−", "×", "÷"][Math.floor(Math.random() * (L === 1 ? 2 : 4))]
    let a, b, ans
    if (op === "+") { a = R(2, L === 1 ? 20 : L === 2 ? 99 : 499); b = R(2, L === 1 ? 20 : L === 2 ? 99 : 499); ans = a + b }
    if (op === "−") { a = R(5, L === 1 ? 30 : L === 2 ? 120 : 600); b = R(2, a); ans = a - b; if (L === 3 && Math.random() < .4) [a, b, ans] = [b, a, b - a] }
    if (op === "×") { a = R(2, L === 2 ? 12 : 25); b = R(2, L === 2 ? 12 : 19); ans = a * b }
    if (op === "÷") { b = R(2, L === 2 ? 12 : 19); ans = R(2, L === 2 ? 12 : 25); a = b * ans }
    q = { t: `${a} ${op} ${b}`, ans: String(ans) }; input = ""
    $(".ms-q").textContent = q.t + " ="; $(".ms-in").textContent = ""
  }
  function type(k) {
    if (!timer) return
    if (k === "⌫") input = input.slice(0, -1); else if (k === "−") input = input.startsWith("-") ? input.slice(1) : "-" + input; else if (input.length < 6) input += k
    $(".ms-in").textContent = input
    if (input === q.ans) { score++; $(".ms-s").textContent = score; tone(660, .07, "triangle"); setTimeout(make, 120) }
  }
  function end() {
    clearInterval(timer); timer = null; $(".ms-startb").hidden = false; $(".ms-go").textContent = "Play again"
    $(".ms-q").textContent = `${score} solved`; $(".ms-in").textContent = ""; $(".ms-status").textContent = "Time"
    if (score > (bests[lvl()] || 0)) { bests[lvl()] = score; store.set("math-best", bests); showBest() }
  }
  $(".ms-go").onclick = () => {
    score = 0; $(".ms-s").textContent = 0; left = 60; $(".ms-time").textContent = left; $(".ms-startb").hidden = true; $(".ms-status").textContent = "Go"; make()
    timer = setInterval(() => { if (view?.hidden) return; $(".ms-time").textContent = --left; if (left <= 0) end() }, 1000)
  }
  root.querySelectorAll(".ms-k").forEach(b => b.addEventListener("pointerdown", e => { e.preventDefault(); type(b.dataset.k) }))
  addEventListener("keydown", e => {
    if (!root.isConnected || view?.hidden || !timer || e.target.closest?.("select,input")) return
    if (/^[0-9]$/.test(e.key)) type(e.key); else if (e.key === "Backspace") type("⌫"); else if (e.key === "-") type("−"); else return
    e.preventDefault()
  })
  $(".ms-level").onchange = () => { if (timer) end(); showBest() }
}
