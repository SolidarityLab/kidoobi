// Charades: one player acts out the word, the group guesses before time runs out. Own word lists.
import { store } from "./kit.js"
export const WORDS = {
  Animals: "cat dog horse elephant giraffe monkey penguin kangaroo snake frog rabbit lion tiger bear shark dolphin eagle owl chicken duck cow pig sheep crab spider butterfly bee mouse camel octopus turtle crocodile bat squirrel peacock flamingo gorilla".split(" "),
  Actions: "swimming|dancing|sleeping|cooking|driving|running|jumping|reading|writing|singing|laughing|crying|painting|fishing|skiing|surfing|climbing|sneezing|yawning|juggling|knitting|typing|whistling|clapping|boxing|rowing|digging|sweeping|shaving|brushing teeth|taking a selfie".split("|"),
  Objects: "umbrella guitar telephone camera scissors ladder toothbrush pillow mirror candle bicycle balloon hammer piano clock backpack key lamp kite sandwich newspaper wallet glasses helmet broom bucket rope tent compass".split(" "),
  Jobs: "doctor|teacher|pilot|chef|firefighter|police officer|farmer|painter|photographer|dentist|astronaut|waiter|mechanic|plumber|builder|judge|magician|lifeguard|barber|postman|scientist|gardener".split("|"),
  Sports: "football tennis basketball golf boxing skiing swimming cycling baseball volleyball archery bowling surfing skating fencing wrestling rowing diving gymnastics karate climbing hockey".split(" "),
  Movies: "superhero pirate robot dinosaur ghost wizard detective cowboy alien vampire zombie knight princess spy ninja mummy".split(" "),
}
export function mountCharades(root) {
  root.innerHTML = `
    <div class="play">
      <div class="kd-panel ch-card">
        <div class="ch-top"><span class="kd-badge ch-cat">–</span><b class="ch-time">60</b></div>
        <h2 class="ch-word">Ready?</h2>
        <p class="kd-subtle ch-hint">Hold the screen so only the actor sees the word</p>
        <div class="btns ch-act" hidden><button class="kd-btn ch-skip" data-i="undo-2">Skip</button><button class="kd-btn kd-btn-primary ch-got">Got it</button></div>
        <div class="btns ch-startb"><button class="kd-btn kd-btn-primary ch-go">Start</button></div>
      </div>
      <aside class="kd-panel panel">
        <p class="status ch-status">Act it out, no words</p>
        <div class="plo-meta"><span>Got <b class="ch-ok">0</b></span><span>Skipped <b class="ch-sk">0</b></span><span>Best <b class="ch-best">0</b></span></div>
        <label class="kd-field">Category<select class="kd-select ch-c"><option value="">All</option>${Object.keys(WORDS).map(c => `<option>${c}</option>`).join("")}</select></label>
        <label class="kd-field">Time<select class="kd-select ch-t"><option value="45">45 s</option><option value="60" selected>60 s</option><option value="90">90 s</option></select></label>
      </aside>
    </div>`
  const $ = s => root.querySelector(s)
  let deck = [], ok = 0, sk = 0, left = 0, timer = null, best = store.get("charades-best")
  $(".ch-best").textContent = best
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]] } return a }
  function draw() {
    if (!deck.length) return end()
    const [c, w] = deck.pop(); $(".ch-cat").textContent = c; $(".ch-word").textContent = w
  }
  function end() {
    clearInterval(timer); timer = null
    $(".ch-act").hidden = true; $(".ch-startb").hidden = false; $(".ch-go").textContent = "Next player"
    $(".ch-word").textContent = `${ok} guessed`; $(".ch-cat").textContent = "Time"
    if (ok > best) { best = ok; store.set("charades-best", best); $(".ch-best").textContent = best }
  }
  function start() {
    const cat = $(".ch-c").value
    deck = shuffle(Object.entries(WORDS).filter(([c]) => !cat || c === cat).flatMap(([c, ws]) => ws.map(w => [c, w])))
    ok = 0; sk = 0; $(".ch-ok").textContent = 0; $(".ch-sk").textContent = 0
    left = +$(".ch-t").value; $(".ch-time").textContent = left
    $(".ch-act").hidden = false; $(".ch-startb").hidden = true; draw()
    timer = setInterval(() => {
      if (root.closest("[data-view]")?.hidden) return
      $(".ch-time").textContent = --left; if (left <= 0) end()
    }, 1000)
  }
  $(".ch-go").onclick = start
  $(".ch-got").onclick = () => { $(".ch-ok").textContent = ++ok; draw() }
  $(".ch-skip").onclick = () => { $(".ch-sk").textContent = ++sk; draw() }
}
