// Ear Trainer: listen to two notes and name the interval, or say whether the second is higher or lower. Own code, Web Audio.
import { store } from "./kit.js"
let AC = null
function play(f, t, dur = .7) {
  AC = AC || new (window.AudioContext || window.webkitAudioContext)()
  const a = AC, o = a.createOscillator(), g = a.createGain(), st = a.currentTime + t
  o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(.25, st + .02); g.gain.exponentialRampToValueAtTime(.001, st + dur)
  o.connect(g).connect(a.destination); o.start(st); o.stop(st + dur + .05)
}
const IV = [["Unison", 0], ["Minor 2nd", 1], ["Major 2nd", 2], ["Minor 3rd", 3], ["Major 3rd", 4], ["Perfect 4th", 5], ["Tritone", 6], ["Perfect 5th", 7], ["Minor 6th", 8], ["Major 6th", 9], ["Minor 7th", 10], ["Major 7th", 11], ["Octave", 12]]
const SETS = { easy: ["Major 3rd", "Perfect 5th", "Octave"], medium: ["Major 2nd", "Major 3rd", "Perfect 4th", "Perfect 5th", "Major 6th", "Octave"], hard: IV.map(x => x[0]).slice(1) }
export function mountEarTrainer(root) {
  root.innerHTML = `
    <div class="play qz-play">
      <div class="qz-card kd-panel et-card">
        <div class="qz-top"><span class="kd-badge et-mode">Intervals</span><span class="qz-n et-n"></span></div>
        <div class="btns et-playb"><button class="kd-btn kd-btn-primary et-play" data-i="music">Play</button></div>
        <div class="qz-answers et-a"></div>
      </div>
      <aside class="kd-panel panel">
        <p class="status et-status">Listen, then answer</p>
        <div class="plo-meta"><span>Right <b class="et-r">0</b></span><span>Streak <b class="et-k">0</b></span><span>Best <b class="et-b">0</b></span></div>
        <label class="kd-field">Mode<select class="kd-select et-m"><option value="hl">Higher or lower</option><option value="easy" selected>Intervals · easy</option><option value="medium">Intervals · medium</option><option value="hard">Intervals · all</option></select></label>
      </aside>
    </div>`
  const $ = s => root.querySelector(s)
  let q, right = 0, streak = 0, lock = false, best = store.get("ear-best")
  $(".et-b").textContent = best
  function next() {
    const m = $(".et-m").value, base = 196 * Math.pow(2, Math.floor(Math.random() * 12) / 12)
    if (m === "hl") { let s; do s = Math.floor(Math.random() * 9) - 4; while (!s); q = { base, semi: s, ans: s > 0 ? "Higher" : "Lower", opts: ["Lower", "Higher"] } }
    else { const names = SETS[m], ans = names[Math.floor(Math.random() * names.length)]; q = { base, semi: IV.find(x => x[0] === ans)[1], ans, opts: names } }
    $(".et-mode").textContent = m === "hl" ? "Higher or lower" : "Intervals"
    $(".et-a").innerHTML = q.opts.map(o => `<button class="kd-btn qz-opt">${o}</button>`).join("")
    lock = false; hear()
  }
  function hear() { play(q.base, 0); play(q.base * Math.pow(2, q.semi / 12), .75) }
  $(".et-a").addEventListener("click", e => {
    const b = e.target.closest(".qz-opt"); if (!b || lock) return; lock = true
    const ok = b.textContent === q.ans
    if (ok) { right++; streak++ } else streak = 0
    if (streak > best) { best = streak; store.set("ear-best", best); $(".et-b").textContent = best }
    $(".et-r").textContent = right; $(".et-k").textContent = streak
    ;[...$(".et-a").children].forEach(x => { x.disabled = true; if (x.textContent === q.ans) x.classList.add("ok") }); if (!ok) b.classList.add("bad")
    $(".et-status").textContent = ok ? "Correct" : `It was ${q.ans}`
    setTimeout(next, ok ? 900 : 1800)
  })
  $(".et-play").onclick = () => { if (!q) next(); else hear() }
  $(".et-m").onchange = () => { streak = 0; $(".et-k").textContent = 0; next() }
}
