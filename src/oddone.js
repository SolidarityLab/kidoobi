// Odd One Out: everyone gets the same secret word except one player, who gets a close one. Describe, discuss, vote. Own code and word pairs.
import { icon } from "./icons.js"
const PAIRS = "coffee/tea|cat/dog|beach/pool|piano/guitar|train/bus|apple/pear|winter/autumn|doctor/nurse|football/rugby|pizza/burger|moon/sun|lake/river|book/magazine|chess/checkers|violin/cello|snow/rain|castle/palace|rocket/plane|lion/tiger|wolf/fox|bread/cake|mountain/hill|shark/dolphin|ship/submarine|bicycle/scooter|candle/lamp|cinema/theatre|museum/library|spoon/fork|desert/jungle|ghost/zombie|pirate/ninja|eagle/owl|sock/glove|cheese/butter|garden/park|camera/phone|tennis/badminton|bee/wasp|milk/juice".split("|").map(p => p.split("/"))
export function mountOddOne(root) {
  root.innerHTML = `
    <div class="play">
      <div class="kd-panel ww-card"><div class="ww-body"></div></div>
      <aside class="kd-panel panel">
        <p class="status oo-status">Deal words</p>
        <label class="kd-field">Players<select class="kd-select oo-n">${Array.from({ length: 10 }, (_, i) => i + 3).map(n => `<option${n === 5 ? " selected" : ""}>${n}</option>`).join("")}</select></label>
        <div class="btns"><button class="kd-btn kd-btn-primary oo-deal" data-i="users">Deal</button><button class="kd-btn oo-reveal" data-i="eye" disabled>Reveal</button></div>
        <p class="kd-subtle">Take turns describing your word in one sentence. Then vote for the odd one out.</p>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), body = $(".ww-body")
  let words = [], odd = 0, idx = 0, pair
  body.innerHTML = `<div class="ww-center">${icon("users", "ww-big")}<h2>Odd One Out</h2><p class="kd-subtle">Pass the device around. One player has a different word.</p></div>`
  function pass() {
    if (idx >= words.length) { body.innerHTML = `<div class="ww-center">${icon("users", "ww-big")}<h2>Everyone has a word</h2><p class="kd-subtle">Describe, discuss, vote. Then reveal.</p></div>`; $(".oo-status").textContent = "Discuss and vote"; $(".oo-reveal").disabled = false; return }
    $(".oo-status").textContent = `Player ${idx + 1} of ${words.length}`
    body.innerHTML = `<div class="ww-center"><h2>Player ${idx + 1}</h2><p class="kd-subtle">Make sure nobody else is looking.</p><button class="kd-btn kd-btn-primary oo-show" data-i="eye">Show my word</button></div>`
    body.querySelector(".oo-show").onclick = () => {
      body.innerHTML = `<div class="ww-center">${icon("eye", "ww-big")}<h2 class="oo-word"></h2><button class="kd-btn oo-hide">Hide and pass</button></div>`
      body.querySelector(".oo-word").textContent = words[idx]
      body.querySelector(".oo-hide").onclick = () => { idx++; pass() }
    }
  }
  $(".oo-deal").onclick = () => {
    const n = +$(".oo-n").value; pair = PAIRS[Math.floor(Math.random() * PAIRS.length)]; if (Math.random() < .5) pair = [pair[1], pair[0]]
    odd = Math.floor(Math.random() * n); words = Array.from({ length: n }, (_, i) => i === odd ? pair[1] : pair[0]); idx = 0; $(".oo-reveal").disabled = true; pass()
  }
  $(".oo-reveal").onclick = () => {
    body.innerHTML = `<div class="ww-center ww-role" style="--c:var(--warning)">${icon("user", "ww-big")}<h2>Player ${odd + 1}</h2><p>had <b class="oo-a"></b>, everyone else had <b class="oo-b"></b>.</p></div>`
    body.querySelector(".oo-a").textContent = pair[1]; body.querySelector(".oo-b").textContent = pair[0]
    $(".oo-status").textContent = "Revealed"; $(".oo-reveal").disabled = true
  }
}
