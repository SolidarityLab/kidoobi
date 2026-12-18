// Drum Pad: a 16-step beat sequencer with synthesized drums. Own code, Web Audio, no samples.
import { store } from "./kit.js"
let AC = null
const ac = () => (AC = AC || new (window.AudioContext || window.webkitAudioContext)())
function noise(t, dur, hp, vol) {
  const a = ac(), n = a.createBufferSource(), buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  n.buffer = buf; const f = a.createBiquadFilter(); f.type = "highpass"; f.frequency.value = hp
  const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur)
  n.connect(f).connect(g).connect(a.destination); n.start(t); n.stop(t + dur)
}
const VOICES = [
  ["Kick", t => { const a = ac(), o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + .25); g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .3) }],
  ["Snare", t => { noise(t, .18, 1200, .5); const a = ac(), o = a.createOscillator(), g = a.createGain(); o.type = "triangle"; o.frequency.value = 190; g.gain.setValueAtTime(.4, t); g.gain.exponentialRampToValueAtTime(.001, t + .1); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .12) }],
  ["Hat", t => noise(t, .05, 7000, .3)],
  ["Clap", t => { for (const d of [0, .012, .024]) noise(t + d, .09, 1500, .35) }],
  ["Tom", t => { const a = ac(), o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(110, t + .2); g.gain.setValueAtTime(.6, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .25) }],
  ["Bass", t => { const a = ac(), o = a.createOscillator(), g = a.createGain(); o.type = "sawtooth"; o.frequency.value = 55; const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 400; g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(f).connect(g).connect(a.destination); o.start(t); o.stop(t + .24) }],
]
const DEMO = [[0, 4, 8, 12], [4, 12], [0, 2, 4, 6, 8, 10, 12, 14], [], [14], [0, 3, 8, 11]]
export function mountDrums(root) {
  root.innerHTML = `
    <div class="play">
      <div class="kd-panel dm-board"><div class="dm-grid">${VOICES.map(([n], v) => `<span class="dm-name">${n}</span>${Array.from({ length: 16 }, (_, s) => `<button class="dm-s${s % 4 === 0 ? " beat" : ""}" data-v="${v}" data-s="${s}" aria-label="${n} step ${s + 1}"></button>`).join("")}`).join("")}</div></div>
      <aside class="kd-panel panel">
        <p class="status dm-status">Tap steps to build a beat</p>
        <label class="kd-field">Tempo <b class="dm-bpm-v"></b><input type="range" class="dm-bpm" min="70" max="170" value="110"></label>
        <div class="btns"><button class="kd-btn kd-btn-primary dm-play" data-i="music">Play</button><button class="kd-btn dm-clear" data-i="rotate-ccw">Clear</button></div>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), view = root.closest("[data-view]"), cells = [...root.querySelectorAll(".dm-s")]
  let pat = store.get("drums", null) || DEMO.map(a => Array.from({ length: 16 }, (_, s) => a.includes(s)))
  let playing = false, step = 0, nextT = 0, timer = null
  const draw = () => cells.forEach(c => c.classList.toggle("on", pat[c.dataset.v][c.dataset.s]))
  const bpm = () => +$(".dm-bpm").value
  $(".dm-bpm-v").textContent = bpm(); $(".dm-bpm").oninput = () => { $(".dm-bpm-v").textContent = bpm() }
  cells.forEach(c => c.addEventListener("pointerdown", e => { e.preventDefault(); const v = +c.dataset.v, s = +c.dataset.s; pat[v][s] = !pat[v][s]; store.set("drums", pat); draw(); if (pat[v][s]) VOICES[v][1](ac().currentTime) }))
  function sched() {
    if (!root.isConnected || view?.hidden) return stop()
    const a = ac()
    while (nextT < a.currentTime + .12) {
      const s = step; pat.forEach((row, v) => { if (row[s]) VOICES[v][1](nextT) })
      const delay = Math.max(0, (nextT - a.currentTime) * 1000)
      setTimeout(() => { cells.forEach(c => c.classList.toggle("now", +c.dataset.s === s)) }, delay)
      nextT += 60 / bpm() / 4; step = (step + 1) % 16
    }
  }
  function stop() { playing = false; clearInterval(timer); cells.forEach(c => c.classList.remove("now")); $(".dm-play").lastChild.textContent = "Play" }
  $(".dm-play").onclick = () => {
    if (playing) return stop()
    playing = true; step = 0; nextT = ac().currentTime + .05; timer = setInterval(sched, 25); $(".dm-play").lastChild.textContent = "Stop"
  }
  $(".dm-clear").onclick = () => { pat = pat.map(r => r.map(() => false)); store.set("drums", pat); draw() }
  draw()
}
