// Ship, Captain & Crew: in three rolls find a 6 (ship), a 5 (captain) and a 4 (crew); the other two dice are your cargo. Five rounds against a bot. Own code.
import { icon } from "./icons.js"
import { store, tone } from "./kit.js"
export function mountShipCaptain(root) {
  root.innerHTML = `
    <div class="play">
      <div class="kd-panel yc-board">
        <div class="sc-crew"><span data-n="6">Ship 6</span><span data-n="5">Captain 5</span><span data-n="4">Crew 4</span></div>
        <div class="yc-dice">${[0, 1, 2, 3, 4].map(i => `<button class="yc-die" data-d="${i}" aria-label="Die ${i + 1}" disabled></button>`).join("")}</div>
        <p class="kd-subtle yc-hint sc-hint">Find 6, 5 and 4 in order. The other two dice are your cargo.</p>
        <div class="btns yc-rollb"><button class="kd-btn kd-btn-primary sc-roll" data-i="dices">Roll</button><button class="kd-btn sc-stop" data-i="hand">Keep cargo</button></div>
        <div class="pg2-scores"><div class="pg2-p" data-p="0"><span>You</span><b>0</b></div><div class="pg2-p" data-p="1"><span>Bot</span><b>0</b></div></div>
      </div>
      <aside class="kd-panel panel">
        <p class="status sc-status">Round 1 of 5 · your turn</p>
        <div class="plo-meta"><span>Wins <b class="sc-w">0</b></span><span>Losses <b class="sc-l">0</b></span></div>
        <div class="btns"><button class="kd-btn sc-new" data-i="rotate-ccw">New game</button></div>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), dice = [...root.querySelectorAll(".yc-die")]
  let d, got, rolls, tot, round, who, busy, rec = store.get("shipcaptain", { w: 0, l: 0 })
  function draw() {
    dice.forEach((b, i) => { b.innerHTML = d[i] ? icon("dice-" + d[i], "yc-ico") : ""; b.classList.toggle("held", i < got) })
    root.querySelectorAll(".sc-crew span").forEach((s, i) => s.classList.toggle("on", i < got))
    root.querySelectorAll(".pg2-p").forEach((e, p) => { e.querySelector("b").textContent = tot[p]; e.classList.toggle("on", p === who) })
    $(".sc-roll").disabled = who !== 0 || busy || rolls >= 3
    $(".sc-stop").disabled = who !== 0 || busy || got < 3 || rolls >= 3 || !rolls
    $(".sc-w").textContent = rec.w; $(".sc-l").textContent = rec.l
  }
  function startTurn() { d = [0, 0, 0, 0, 0]; got = 0; rolls = 0; draw() }
  function roll() {
    for (let i = got; i < 5; i++) d[i] = 1 + Math.floor(Math.random() * 6)
    rolls++; tone(330, .05, "square", .05)
    for (const need of [6, 5, 4]) { if (got === 6 - need) { const j = d.findIndex((v, i) => i >= got && v === need); if (j >= 0) { [d[got], d[j]] = [d[j], d[got]]; got++ } } }
    draw()
  }
  const cargo = () => got === 3 ? d[3] + d[4] : 0
  function endTurn() {
    const c = cargo(); tot[who] += c
    $(".sc-status").textContent = `${who ? "Bot" : "You"}: ${got === 3 ? `cargo ${c}` : "no crew, 0"}`
    if (who === 0) { who = 1; busy = true; draw(); setTimeout(botTurn, 900) }
    else if (round === 5) { who = -1; busy = false; const w = tot[0] > tot[1]; if (tot[0] !== tot[1]) { w ? rec.w++ : rec.l++; store.set("shipcaptain", rec) } $(".sc-status").textContent = tot[0] === tot[1] ? "Draw" : w ? "You win" : "Bot wins"; draw() }
    else setTimeout(() => { round++; who = 0; busy = false; startTurn(); $(".sc-status").textContent = `Round ${round} of 5 · your turn` }, 900)
  }
  function botTurn() {
    startTurn(); who = 1
    const step = () => { roll(); if (rolls < 3 && (got < 3 || cargo() < 8)) setTimeout(step, 700); else setTimeout(endTurn, 700) }
    setTimeout(step, 400)
  }
  $(".sc-roll").onclick = () => { if (who || busy || rolls >= 3) return; roll(); if (rolls >= 3) { busy = true; draw(); setTimeout(endTurn, 700) } }
  $(".sc-stop").onclick = () => { if (who || busy || got < 3) return; busy = true; endTurn() }
  function reset() { tot = [0, 0]; round = 1; who = 0; busy = false; startTurn(); $(".sc-status").textContent = "Round 1 of 5 · your turn" }
  $(".sc-new").onclick = reset
  reset()
}
