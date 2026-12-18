// Yacht: the traditional dice game. Five dice, up to three rolls, fill each of 12 categories once. Own code.
import { icon } from "./icons.js"
import { store, tone } from "./kit.js"
const cnt = d => { const c = [0, 0, 0, 0, 0, 0, 0]; d.forEach(v => c[v]++); return c }
const sum = d => d.reduce((a, b) => a + b, 0)
const CATS = [
  ["Ones", d => d.filter(v => v === 1).length], ["Twos", d => 2 * d.filter(v => v === 2).length], ["Threes", d => 3 * d.filter(v => v === 3).length],
  ["Fours", d => 4 * d.filter(v => v === 4).length], ["Fives", d => 5 * d.filter(v => v === 5).length], ["Sixes", d => 6 * d.filter(v => v === 6).length],
  ["Full House", d => { const c = cnt(d).filter(Boolean).sort(); return c.length === 2 && c[0] === 2 ? sum(d) : 0 }],
  ["Four of a Kind", d => { const i = cnt(d).findIndex(n => n >= 4); return i > 0 ? 4 * i : 0 }],
  ["Little Straight", d => [...d].sort().join("") === "12345" ? 30 : 0],
  ["Big Straight", d => [...d].sort().join("") === "23456" ? 30 : 0],
  ["Choice", sum],
  ["Yacht", d => cnt(d).some(n => n === 5) ? 50 : 0],
]
export function mountYacht(root) {
  root.innerHTML = `
    <div class="play">
      <div class="kd-panel yc-board">
        <div class="yc-dice">${[0, 1, 2, 3, 4].map(i => `<button class="yc-die" data-i="${i}" aria-label="Die ${i + 1}"></button>`).join("")}</div>
        <p class="kd-subtle yc-hint">Tap dice to hold them</p>
        <div class="btns yc-rollb"><button class="kd-btn kd-btn-primary yc-roll" data-i="dices">Roll</button></div>
        <table class="yc-table"><tbody>${CATS.map(([n], i) => `<tr data-c="${i}"><th>${n}</th><td class="yc-pre"></td><td class="yc-val"></td></tr>`).join("")}</tbody>
        <tfoot><tr><th>Total</th><td></td><td class="yc-total">0</td></tr></tfoot></table>
      </div>
      <aside class="kd-panel panel">
        <p class="status yc-status">Roll the dice</p>
        <div class="plo-meta"><span>Best <b class="yc-best">0</b></span></div>
        <div class="btns"><button class="kd-btn yc-new" data-i="rotate-ccw">New game</button></div>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), dice = [...root.querySelectorAll(".yc-die")], rows = [...root.querySelectorAll(".yc-table tbody tr")]
  let d, held, rolls, filled, best = store.get("yacht-best")
  $(".yc-best").textContent = best
  function draw() {
    dice.forEach((b, i) => { b.innerHTML = d[i] ? icon("dice-" + d[i], "yc-ico") : ""; b.classList.toggle("held", held[i]); b.disabled = !rolls || rolls >= 3 && false })
    rows.forEach((r, i) => {
      const f = filled[i] != null
      r.classList.toggle("done", f); r.classList.toggle("can", !f && rolls > 0)
      r.querySelector(".yc-val").textContent = f ? filled[i] : ""
      r.querySelector(".yc-pre").textContent = !f && rolls ? CATS[i][1](d) : ""
    })
    $(".yc-total").textContent = filled.reduce((a, b) => a + (b || 0), 0)
    $(".yc-roll").disabled = rolls >= 3
    $(".yc-roll").lastChild.textContent = rolls ? ` Roll (${3 - rolls} left)` : " Roll"
  }
  function reset() { d = [0, 0, 0, 0, 0]; held = [false, false, false, false, false]; rolls = 0; filled = Array(12).fill(null); $(".yc-status").textContent = "Roll the dice"; draw() }
  $(".yc-roll").onclick = () => {
    if (rolls >= 3 || filled.every(v => v != null)) return
    d = d.map((v, i) => held[i] && rolls ? v : 1 + Math.floor(Math.random() * 6)); rolls++
    tone(300 + Math.random() * 100, .05, "square", .06)
    $(".yc-status").textContent = rolls < 3 ? "Hold dice or pick a score" : "Pick a score"; draw()
  }
  dice.forEach((b, i) => b.onclick = () => { if (!rolls) return; held[i] = !held[i]; draw() })
  rows.forEach((r, i) => r.onclick = () => {
    if (!rolls || filled[i] != null) return
    filled[i] = CATS[i][1](d); rolls = 0; held = held.map(() => false); d = [0, 0, 0, 0, 0]
    if (filled.every(v => v != null)) {
      const t = filled.reduce((a, b) => a + b, 0)
      if (t > best) { best = t; store.set("yacht-best", best); $(".yc-best").textContent = best }
      $(".yc-status").textContent = `Game over · ${t}`
    } else $(".yc-status").textContent = "Roll the dice"
    draw()
  })
  $(".yc-new").onclick = reset
  reset()
}
