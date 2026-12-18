// Reaction Duel: two players, one device. Wait for the colour, then tap your side first. Tapping early gives the point away. First to 5. Own code.
import { tone } from "./kit.js"
export function mountReaction(root) {
  root.innerHTML = `
    <div class="rd">
      <button class="rd-side rd-a" data-p="1"><span class="rd-sc">0</span><span class="rd-msg">Player 2</span></button>
      <div class="rd-mid"><button class="kd-btn kd-btn-primary rd-go">Start</button><span class="rd-time"></span></div>
      <button class="rd-side rd-b" data-p="0"><span class="rd-sc">0</span><span class="rd-msg">Player 1</span></button>
    </div>`
  const $ = s => root.querySelector(s), sides = [$(".rd-b"), $(".rd-a")]
  let sc, state = "idle", t0 = 0, timer = null
  const show = () => sides.forEach((s, p) => s.querySelector(".rd-sc").textContent = sc[p])
  const msg = (p, m) => sides[p].querySelector(".rd-msg").textContent = m
  function round() {
    state = "wait"; root.querySelector(".rd").classList.remove("go"); sides.forEach((s, p) => { msg(p, "Wait…"); s.classList.remove("win", "lose") })
    $(".rd-go").hidden = true; $(".rd-time").textContent = ""
    timer = setTimeout(() => { state = "go"; t0 = performance.now(); root.querySelector(".rd").classList.add("go"); sides.forEach((_, p) => msg(p, "Tap!")); tone(880, .12, "square", .1) }, 1500 + Math.random() * 3500)
  }
  function point(p, why) {
    clearTimeout(timer); sc[p]++; show(); state = "done"
    sides[p].classList.add("win"); sides[1 - p].classList.add("lose")
    msg(p, why); msg(1 - p, why === "Too early!" ? "" : "Too slow")
    if (why === "Too early!") { msg(1 - p, "Too early!"); msg(p, "Point") }
    if (sc[p] >= 5) { msg(p, "Winner"); msg(1 - p, ""); $(".rd-go").textContent = "New match"; $(".rd-go").hidden = false; state = "idle"; return }
    setTimeout(round, 1600)
  }
  sides.forEach((s, p) => s.addEventListener("pointerdown", e => {
    e.preventDefault()
    if (state === "wait") { tone(120, .2, "sawtooth", .1); point(1 - p, "Too early!") }
    else if (state === "go") { const ms = Math.round(performance.now() - t0); $(".rd-time").textContent = `${ms} ms`; tone(660, .1, "triangle"); point(p, `${ms} ms`) }
  }))
  $(".rd-go").onclick = () => { if (state === "idle") { sc = [0, 0]; show(); round() } }
  sc = [0, 0]
}
