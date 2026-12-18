// Who Am I?: hold the device to your forehead; the others act and give clues until you guess who you are. Own code and lists.
import { store } from "./kit.js"
import { WORDS } from "./charades.js"
const EXTRA = { Characters: "king|queen|knight|wizard|pirate|robot|astronaut|detective|vampire|superhero|cowboy|mermaid|dragon|ghost|ninja|chef|clown|scientist|explorer|alien".split("|") }
export function mountWhoAmI(root) {
  const POOL = { ...EXTRA, Animals: WORDS.Animals, Jobs: WORDS.Jobs }
  root.innerHTML = `
    <div class="play">
      <div class="kd-panel ch-card wa-card">
        <div class="ch-top"><span class="kd-badge wa-cat">–</span><b class="ch-time wa-time">60</b></div>
        <h2 class="ch-word wa-word">Who am I?</h2>
        <p class="ch-hint kd-subtle wa-hint">Hold the screen to your forehead, facing the group</p>
        <div class="wa-act" hidden><button class="kd-btn wa-pass">Pass</button><button class="kd-btn kd-btn-primary wa-ok">Correct</button></div>
        <div class="btns ch-startb wa-startb"><button class="kd-btn kd-btn-primary wa-go">Start</button></div>
      </div>
      <aside class="kd-panel panel">
        <p class="status wa-status">Others give clues, no names</p>
        <div class="plo-meta"><span>Correct <b class="wa-c">0</b></span><span>Best <b class="wa-b">0</b></span></div>
        <label class="kd-field">Deck<select class="kd-select wa-deck"><option value="">Mixed</option>${Object.keys(POOL).map(c => `<option>${c}</option>`).join("")}</select></label>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), view = root.closest("[data-view]")
  let deck = [], c = 0, left = 0, timer = null, best = store.get("whoami-best")
  $(".wa-b").textContent = best
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]] } return a }
  const next = () => { if (!deck.length) return end(); const [cat, w] = deck.pop(); $(".wa-cat").textContent = cat; $(".wa-word").textContent = w }
  function end() {
    clearInterval(timer); timer = null; $(".wa-act").hidden = true; $(".wa-startb").hidden = false; $(".wa-go").textContent = "Next player"
    $(".wa-word").textContent = `${c} correct`; $(".wa-cat").textContent = "Time"
    if (c > best) { best = c; store.set("whoami-best", best); $(".wa-b").textContent = best }
  }
  $(".wa-go").onclick = () => {
    const d = $(".wa-deck").value
    deck = shuffle(Object.entries(POOL).filter(([k]) => !d || k === d).flatMap(([k, ws]) => ws.map(w => [k, w]))); c = 0; $(".wa-c").textContent = 0
    left = 60; $(".wa-time").textContent = left; $(".wa-act").hidden = false; $(".wa-startb").hidden = true; next()
    clearInterval(timer); timer = setInterval(() => { if (view?.hidden) return; $(".wa-time").textContent = --left; if (left <= 0) end() }, 1000)
  }
  $(".wa-ok").onclick = () => { if (timer) { $(".wa-c").textContent = ++c; next() } }
  $(".wa-pass").onclick = () => { if (timer) next() }
}
