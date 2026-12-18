// Treasure Hunt: dig for three hidden chests; each hole tells how warm you are. Limited digs. Own code.
import { store, tone } from "./kit.js"
export function mountTreasure(root) {
  const N = 10
  root.innerHTML = `
    <div class="play">
      <div class="board-wrap"><div class="th-grid">${Array.from({ length: N * N }, (_, i) => `<button class="th-c" data-n="${i}" aria-label="Dig"></button>`).join("")}</div></div>
      <aside class="kd-panel panel">
        <p class="status th-status">Dig to find 3 chests</p>
        <div class="plo-meta"><span>Found <b class="th-f">0</b> / 3</span><span>Digs <b class="th-d">0</b></span><span>Best <b class="th-best">–</b></span></div>
        <div class="th-legend"><span style="--c:var(--danger)">Hot</span><span style="--c:var(--warning)">Warm</span><span style="--c:var(--info)">Cool</span><span style="--c:var(--bg-300)">Cold</span></div>
        <label class="kd-field">Digs<select class="kd-select th-max"><option value="30">30</option><option value="22" selected>22</option><option value="16">16</option></select></label>
        <div class="btns"><button class="kd-btn kd-btn-primary th-new" data-i="rotate-ccw">New map</button></div>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), cells = [...root.querySelectorAll(".th-c")]
  let chests, dug, found, digs, max, over, best = store.get("treasure-best", 0)
  $(".th-best").textContent = best || "–"
  function reset() {
    chests = new Set(); while (chests.size < 3) chests.add(Math.floor(Math.random() * N * N))
    dug = new Set(); found = 0; digs = 0; max = +$(".th-max").value; over = false
    cells.forEach(c => { c.className = "th-c"; c.textContent = ""; c.disabled = false; c.style.removeProperty("--c") })
    $(".th-f").textContent = 0; $(".th-d").textContent = `0 / ${max}`; $(".th-status").textContent = "Dig to find 3 chests"
  }
  const dist = i => Math.min(...[...chests].filter(c => !dug.has(c)).map(c => Math.abs(c % N - i % N) + Math.abs(Math.floor(c / N) - Math.floor(i / N))))
  cells.forEach((c, i) => c.onclick = () => {
    if (over || dug.has(i)) return
    dug.add(i); digs++; c.disabled = true
    if (chests.has(i)) { found++; c.classList.add("chest"); tone(880, .2, "triangle"); $(".th-f").textContent = found }
    else { const d = dist(i); c.classList.add("dug"); c.style.setProperty("--c", d <= 1 ? "var(--danger)" : d <= 3 ? "var(--warning)" : d <= 5 ? "var(--info)" : "var(--bg-300)"); c.textContent = d <= 9 ? d : ""; tone(200 + Math.max(0, 8 - d) * 60, .05, "square", .05) }
    $(".th-d").textContent = `${digs} / ${max}`
    if (found === 3) { over = true; $(".th-status").textContent = `All found in ${digs} digs`; if (!best || digs < best) { best = digs; store.set("treasure-best", best); $(".th-best").textContent = best } }
    else if (digs >= max) { over = true; $(".th-status").textContent = `Out of digs · ${found} / 3`; chests.forEach(x => { if (!dug.has(x)) cells[x].classList.add("missed") }) }
  })
  $(".th-new").onclick = reset; $(".th-max").onchange = reset
  reset()
}
