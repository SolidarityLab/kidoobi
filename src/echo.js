// Echo: listen to the melody, play it back; each round adds one note. Own code, tones from Web Audio.
import { store, tone } from "./kit.js"
export function mountEcho(root) {
  const NOTES = [329.63, 261.63, 392.0, 164.81], COL = ["var(--accent)", "var(--info)", "var(--success)", "var(--warning)"]
  root.innerHTML = `
    <div class="play">
      <div class="board-wrap"><div class="ec-pads">${COL.map((c, i) => `<button class="ec-pad" data-i="${i}" style="--c:${c}" aria-label="Pad ${i + 1}"></button>`).join("")}<div class="ec-mid"><b class="ec-n">0</b></div></div></div>
      <aside class="kd-panel panel">
        <p class="status ec-status">Press Start</p>
        <div class="plo-meta"><span>Best <b class="ec-best">0</b></span></div>
        <label class="kd-field">Speed<select class="kd-select ec-speed"><option value="650">Slow</option><option value="480" selected>Normal</option><option value="330">Fast</option></select></label>
        <div class="btns"><button class="kd-btn kd-btn-primary ec-go">Start</button></div>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), pads = [...root.querySelectorAll(".ec-pad")]
  let seq = [], pos = 0, input = false, best = store.get("echo-best")
  $(".ec-best").textContent = best
  const lit = (i, ms) => { pads[i].classList.add("on"); tone(NOTES[i], ms / 1000, "triangle", .2); setTimeout(() => pads[i].classList.remove("on"), ms * .8) }
  function play() {
    input = false; $(".ec-status").textContent = "Listen"
    const gap = +$(".ec-speed").value
    seq.forEach((n, j) => setTimeout(() => lit(n, gap * .8), 500 + j * gap))
    setTimeout(() => { input = true; pos = 0; $(".ec-status").textContent = "Your turn" }, 500 + seq.length * gap)
  }
  function next() { seq.push(Math.floor(Math.random() * 4)); $(".ec-n").textContent = seq.length - 1; play() }
  pads.forEach((p, i) => p.addEventListener("pointerdown", () => {
    if (!input) return
    lit(i, 260)
    if (seq[pos] !== i) {
      input = false; tone(110, .5, "sawtooth", .12)
      const n = seq.length - 1
      if (n > best) { best = n; store.set("echo-best", best); $(".ec-best").textContent = best }
      $(".ec-status").textContent = `Wrong note · ${n}`; $(".ec-go").textContent = "Play again"; return
    }
    if (++pos === seq.length) { input = false; $(".ec-n").textContent = seq.length; setTimeout(next, 700) }
  }))
  $(".ec-go").addEventListener("click", () => { seq = []; $(".ec-go").textContent = "Restart"; next() })
}
