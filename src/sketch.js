// Sketch: one player draws the secret word, the group guesses before time runs out. Own code.
import { shell, store } from "./kit.js"
import { WORDS } from "./charades.js"
export function mountSketch(root) {
  const W = 800, H = 560
  const k = shell(root, {
    w: W, h: H,
    hud: `<span>Time <b class="sk-t">60</b></span><span>Guessed <b class="sk-g">0</b></span>`,
    panel: `<p class="status sk-status">Draw, no letters</p>
      <div class="sk-word kd-panel"><span class="kd-subtle">Hold to see the word</span><b class="sk-w">–</b></div>
      <div class="btns"><button class="kd-btn kd-btn-primary sk-got">Guessed</button><button class="kd-btn sk-skip" data-i="undo-2">Skip</button></div>
      <div class="sk-cols"></div>
      <div class="btns"><button class="kd-btn sk-clear" data-i="rotate-ccw">Clear</button></div>
      <label class="kd-field">Time<select class="kd-select sk-time"><option value="60" selected>60 s</option><option value="90">90 s</option></select></label>
      <div class="plo-meta"><span>Best <b class="sk-best">0</b></span></div>`,
    start: "Start",
  })
  const { ctx, canvas, P } = k
  const COLS = [P.ink, P.accent, P.info, P.success, P.warning, P.danger]
  let col = COLS[0], width = 6, deck = [], got = 0, left = 0, timer = null, best = store.get("sketch-best")
  k.$(".sk-best").textContent = best
  k.$(".sk-cols").innerHTML = COLS.map((c, i) => `<button class="sk-col${i ? "" : " on"}" style="background:${c}" data-n="${i}" aria-label="Colour ${i + 1}"></button>`).join("") + `<button class="sk-col sk-eraser" data-n="-1" aria-label="Eraser"></button>`
  k.$(".sk-cols").addEventListener("click", e => { const b = e.target.closest(".sk-col"); if (!b) return; root.querySelectorAll(".sk-col").forEach(x => x.classList.remove("on")); b.classList.add("on"); const n = +b.dataset.n; col = n < 0 ? P.bg100 : COLS[n]; width = n < 0 ? 28 : 6 })
  const clear = () => { ctx.fillStyle = P.bg100; ctx.fillRect(0, 0, W, H) }
  clear()
  canvas.style.touchAction = "none"
  let last = null
  canvas.addEventListener("pointerdown", e => { if (!timer) return; last = k.point(e); canvas.setPointerCapture(e.pointerId); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(last.x, last.y, width / 2, 0, 7); ctx.fill() })
  canvas.addEventListener("pointermove", e => { if (!last) return; const p = k.point(e); ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p })
  canvas.addEventListener("pointerup", () => { last = null })
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]] } return a }
  const next = () => { clear(); k.$(".sk-w").textContent = deck.length ? deck.pop() : "–" }
  function end() {
    clearInterval(timer); timer = null
    if (got > best) { best = got; store.set("sketch-best", best); k.$(".sk-best").textContent = best }
    k.$(".sk-status").textContent = "Time"; k.overlay(`${got} guessed`, "Next player")
  }
  k.onStart(() => {
    deck = shuffle(["Animals", "Objects", "Jobs", "Sports", "Movies"].flatMap(c => WORDS[c])); got = 0; left = +k.$(".sk-time").value
    k.$(".sk-g").textContent = 0; k.$(".sk-t").textContent = left; k.hide(); k.$(".sk-status").textContent = "Draw, no letters"; next()
    clearInterval(timer)
    timer = setInterval(() => { if (!k.visible()) return; k.$(".sk-t").textContent = --left; if (left <= 0) end() }, 1000)
  })
  k.$(".sk-got").onclick = () => { if (!timer) return; k.$(".sk-g").textContent = ++got; next() }
  k.$(".sk-skip").onclick = () => { if (timer) next() }
  k.$(".sk-clear").onclick = clear
  const wb = k.$(".sk-word"); wb.addEventListener("pointerdown", () => wb.classList.add("show")); for (const t of ["pointerup", "pointerleave", "pointercancel"]) wb.addEventListener(t, () => wb.classList.remove("show"))
  k.overlay("Show the word only to the artist", "Start")
}
