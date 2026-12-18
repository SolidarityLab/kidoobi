// Hot Potato: answer the prompt, tap Pass and hand the device on. Whoever holds it when time runs out loses the round. Own code.
import { tone } from "./kit.js"
const TOPICS = ["an animal", "a country", "a fruit", "a sport", "a job", "a colour", "a city", "something in a kitchen", "a musical instrument", "a body part", "a vegetable", "a means of transport", "something cold", "something round", "a film", "a game", "a drink", "a famous building", "a tool", "something you wear"]
const LETTERS = "ABCDEFGHIKLMNOPRSTW"
export function mountHotPotato(root) {
  root.innerHTML = `
    <div class="play">
      <div class="kd-panel ch-card hp-card">
        <div class="ch-top"><span class="kd-badge hp-round">Round 1</span><span class="hp-fuse"><i></i></span></div>
        <h2 class="ch-word hp-q">Ready?</h2>
        <p class="ch-hint kd-subtle hp-hint">Say an answer, then pass the device</p>
        <div class="btns ch-act hp-act" hidden><button class="kd-btn kd-btn-primary hp-pass">Pass</button></div>
        <div class="btns ch-startb hp-startb"><button class="kd-btn kd-btn-primary hp-go">Start</button></div>
      </div>
      <aside class="kd-panel panel">
        <p class="status hp-status">Sit in a circle</p>
        <label class="kd-field">Mode<select class="kd-select hp-mode"><option value="t">Topic</option><option value="l" selected>Topic + letter</option></select></label>
        <p class="kd-subtle">The fuse is hidden. It burns between 15 and 45 seconds.</p>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), view = root.closest("[data-view]")
  let end = 0, left = 0, timer = null, tick = 0, round = 1
  function prompt() {
    const t = TOPICS[Math.floor(Math.random() * TOPICS.length)]
    $(".hp-q").textContent = $(".hp-mode").value === "l" ? `Name ${t} with ${LETTERS[Math.floor(Math.random() * LETTERS.length)]}` : `Name ${t}`
  }
  function boom() {
    clearInterval(timer); timer = null; tone(90, .8, "sawtooth", .25)
    $(".hp-q").textContent = "Boom!"; $(".hp-hint").textContent = "The holder is out of this round"
    $(".hp-act").hidden = true; $(".hp-startb").hidden = false; $(".hp-go").textContent = "Next round"; $(".hp-card").classList.add("boom")
    $(".hp-round").textContent = `Round ${++round}`; $(".hp-status").textContent = "Boom"
  }
  $(".hp-go").onclick = () => {
    left = 15 + Math.random() * 30; end = left; tick = 0
    $(".hp-card").classList.remove("boom"); $(".hp-act").hidden = false; $(".hp-startb").hidden = true; $(".hp-hint").textContent = "Say an answer, then pass the device"; $(".hp-status").textContent = "Go"; prompt()
    clearInterval(timer)
    timer = setInterval(() => {
      if (view?.hidden) return
      left -= 0.05; tick -= 0.05
      if (tick <= 0) { tone(left < 5 ? 1200 : 900, .03, "square", .06); tick = left < 5 ? 0.18 : left < 12 ? 0.35 : 0.6 }
      if (left <= 0) boom()
    }, 50)
  }
  $(".hp-pass").onclick = () => { if (timer) { prompt(); tone(520, .05, "triangle", .08) } }
}
