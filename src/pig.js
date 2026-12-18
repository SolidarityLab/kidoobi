// Pig: roll as long as you dare; a 1 loses the turn total. First to 100 wins. You against a bot. Own code.
import { icon } from "./icons.js"
import { store, tone } from "./kit.js"
export function mountPig(root) {
  root.innerHTML = `
    <div class="play">
      <div class="kd-panel pg2-board">
        <div class="pg2-scores"><div class="pg2-p" data-p="0"><span>You</span><b>0</b><i><em></em></i></div><div class="pg2-p" data-p="1"><span>Bot</span><b>0</b><i><em></em></i></div></div>
        <div class="pg2-die"></div>
        <p class="pg2-turn">Turn total <b>0</b></p>
        <div class="btns pg2-btns"><button class="kd-btn kd-btn-primary pg2-roll" data-i="dices">Roll</button><button class="kd-btn pg2-hold" data-i="hand">Hold</button></div>
      </div>
      <aside class="kd-panel panel">
        <p class="status pg2-status">Your turn</p>
        <div class="plo-meta"><span>Wins <b class="pg2-w">0</b></span><span>Losses <b class="pg2-l">0</b></span></div>
        <label class="kd-field">Target<select class="kd-select pg2-target"><option>50</option><option selected>100</option></select></label>
        <div class="btns"><button class="kd-btn pg2-new" data-i="rotate-ccw">New game</button></div>
        <p class="kd-subtle">Roll to add to your turn total. Hold to bank it. A 1 ends your turn with nothing.</p>
      </aside>
    </div>`
  const $ = s => root.querySelector(s)
  let sc, turn, tot, cur, over, busy, rec = store.get("pig", { w: 0, l: 0 })
  const T = () => +$(".pg2-target").value
  function draw(d) {
    root.querySelectorAll(".pg2-p").forEach((e, p) => { e.querySelector("b").textContent = sc[p]; e.querySelector("em").style.width = Math.min(100, sc[p] / T() * 100) + "%"; e.classList.toggle("on", p === cur && !over) })
    $(".pg2-turn b").textContent = tot
    if (d !== undefined) $(".pg2-die").innerHTML = d ? icon("dice-" + d, "pg2-ico" + (d === 1 ? " bust" : "")) : ""
    $(".pg2-roll").disabled = $(".pg2-hold").disabled = cur !== 0 || over || busy
    $(".pg2-w").textContent = rec.w; $(".pg2-l").textContent = rec.l
  }
  function reset() { sc = [0, 0]; tot = 0; cur = 0; over = false; busy = false; $(".pg2-status").textContent = "Your turn"; draw(0) }
  function roll() {
    const d = 1 + Math.floor(Math.random() * 6); tone(d === 1 ? 160 : 320 + d * 40, .07, "square", .06)
    if (d === 1) { tot = 0; draw(d); return false }
    tot += d; draw(d); return true
  }
  function bank() {
    sc[cur] += tot; tot = 0
    if (sc[cur] >= T()) { over = true; cur === 0 ? rec.w++ : rec.l++; store.set("pig", rec); $(".pg2-status").textContent = cur === 0 ? "You win" : "Bot wins"; draw(); return true }
    return false
  }
  function next() { cur = 1 - cur; tot = 0; draw(); if (cur === 1) bot(); else $(".pg2-status").textContent = "Your turn" }
  function bot() {
    busy = true; $(".pg2-status").textContent = "Bot's turn"
    const step = () => {
      if (over) return
      const need = T() - sc[1], lead = sc[0] - sc[1], limit = Math.min(need, lead > 20 ? 27 : 20)
      if (tot >= limit) { busy = false; if (!bank()) next(); return }
      if (!roll()) { busy = false; setTimeout(next, 700); return }
      setTimeout(step, 650)
    }
    setTimeout(step, 600)
  }
  $(".pg2-roll").onclick = () => { if (cur || over || busy) return; if (!roll()) { $(".pg2-status").textContent = "Rolled a 1"; busy = true; draw(); setTimeout(() => { busy = false; next() }, 800) } }
  $(".pg2-hold").onclick = () => { if (cur || over || busy || !tot) return; if (!bank()) next() }
  $(".pg2-new").onclick = reset; $(".pg2-target").onchange = reset
  reset()
}
