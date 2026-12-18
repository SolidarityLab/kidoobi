// Piano: two octaves, play with mouse, touch or the keyboard; record and play back. Own code, Web Audio.
let AC = null
function note(f, sound) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)()
    const t = AC.currentTime, g = AC.createGain(), o = AC.createOscillator(), o2 = AC.createOscillator()
    o.type = sound; o2.type = "sine"; o.frequency.value = f; o2.frequency.value = f * 2
    const g2 = AC.createGain(); g2.gain.value = .25
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + 1.4)
    o.connect(g); o2.connect(g2).connect(g); g.connect(AC.destination)
    o.start(t); o2.start(t); o.stop(t + 1.5); o2.stop(t + 1.5)
  } catch {}
}
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
const KEYS = "KeyA KeyW KeyS KeyE KeyD KeyF KeyT KeyG KeyY KeyH KeyU KeyJ KeyK KeyO KeyL KeyP Semicolon Quote BracketRight Backslash".split(" ")
export function mountPiano(root) {
  const N = 24, base = 48 // C3
  const keys = Array.from({ length: N + 1 }, (_, i) => ({ m: base + i, n: NAMES[(base + i) % 12], black: NAMES[(base + i) % 12].includes("#") }))
  const whites = keys.filter(k => !k.black).length
  let wi = 0
  const html = keys.map((k, i) => { if (k.black) return `<button class="pn-k black" data-i="${i}" style="left:calc(${wi} * 100% / ${whites} - 100% / ${whites * 3.2})" aria-label="${k.n}"></button>`; return `<button class="pn-k white" data-i="${i}" style="left:calc(${wi++} * 100% / ${whites});width:calc(100% / ${whites})" aria-label="${k.n}"><span>${k.n === "C" ? "C" + Math.floor(k.m / 12 - 1) : ""}</span></button>` }).join("")
  root.innerHTML = `
    <div class="play pn-play">
      <div class="pn-col"><div class="pn-keys">${html}</div></div>
      <aside class="kd-panel panel">
        <p class="status pn-st">Play</p>
        <label class="kd-field">Sound<select class="kd-select pn-sound"><option value="triangle" selected>Soft</option><option value="square">Chip</option><option value="sawtooth">Bright</option><option value="sine">Pure</option></select></label>
        <div class="btns"><button class="kd-btn pn-rec" data-i="circle">Record</button><button class="kd-btn pn-play-b" data-i="music" disabled>Play back</button></div>
        <p class="kd-subtle">Keyboard: A W S E D F T G Y H U J K …</p>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), btns = [...root.querySelectorAll(".pn-k")], view = root.closest("[data-view]")
  let rec = null, take = []
  const freq = m => 440 * Math.pow(2, (m - 69) / 12)
  function hit(i, fromPlayback) {
    const k = keys[i]; if (!k) return
    note(freq(k.m), $(".pn-sound").value)
    const b = btns.find(x => +x.dataset.i === i); b.classList.add("on"); setTimeout(() => b.classList.remove("on"), 180)
    if (rec && !fromPlayback) take.push([performance.now() - rec, i])
  }
  btns.forEach(b => b.addEventListener("pointerdown", e => { e.preventDefault(); hit(+b.dataset.i) }))
  addEventListener("keydown", e => { if (e.repeat || !root.isConnected || view?.hidden || e.target.closest?.("select,input")) return; const i = KEYS.indexOf(e.code); if (i >= 0) { e.preventDefault(); hit(i + 12 > N ? i : i + 0) } })
  $(".pn-rec").onclick = () => {
    if (rec) { rec = null; $(".pn-rec").lastChild.textContent = "Record"; $(".pn-st").textContent = take.length ? `${take.length} notes recorded` : "Play"; $(".pn-play-b").disabled = !take.length; return }
    rec = performance.now(); take = []; $(".pn-rec").lastChild.textContent = "Stop"; $(".pn-st").textContent = "Recording…"
  }
  $(".pn-play-b").onclick = () => { take.forEach(([t, i]) => setTimeout(() => hit(i, true), t)); $(".pn-st").textContent = "Playing back" }
}
