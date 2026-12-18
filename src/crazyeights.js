// Crazy Eights: match the suit or rank; eights are wild. First to empty their hand wins. You against a bot. Own code.
import { tone, store } from "./kit.js"
const SUITS = ["♠", "♥", "♦", "♣"], FILE = { "♠": "S", "♥": "H", "♦": "D", "♣": "C" }, RF = ["a", "2", "3", "4", "5", "6", "7", "8", "9", "10", "j", "q", "k"]
const src = c => `cards/${FILE[c.s]}${RF[c.r]}.svg`
export function mountCrazyEights(root) {
  root.innerHTML = `
    <div class="ce">
      <div class="ce-bot"></div>
      <div class="ce-mid"><button class="card back ce-stock" aria-label="Draw"><i></i></button><div class="ce-pile"></div><div class="ce-suit"></div></div>
      <div class="ce-hand"></div>
      <div class="ce-pick" hidden>${SUITS.map(s => `<button class="kd-btn ce-s" data-s="${s}" style="color:${s === "♥" ? "#c43a64" : s === "♦" ? "#1a7fb5" : s === "♣" ? "#1f8a5a" : "var(--ink)"}">${s}</button>`).join("")}</div>
      <div class="sol-top"><p class="status ce-status">Your turn</p><div class="btns"><span class="kd-subtle ce-rec"></span><button class="kd-btn ce-pass" disabled>Pass</button><button class="kd-btn kd-btn-primary ce-new" data-i="rotate-ccw">New game</button></div></div>
    </div>`
  const $ = s => root.querySelector(s)
  let stock, pile, hands, suit, turn, drew, over, rec = store.get("eights", { w: 0, l: 0 })
  const top = () => pile[pile.length - 1]
  const ok = c => c.r === 7 || c.s === suit || c.r === top().r
  function deal() {
    stock = []; for (const s of SUITS) for (let r = 0; r < 13; r++) stock.push({ s, r })
    for (let i = stock.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [stock[i], stock[j]] = [stock[j], stock[i]] }
    hands = [stock.splice(0, 7), stock.splice(0, 7)]
    let f; do { f = stock.shift(); if (f.r === 7) stock.push(f) } while (f.r === 7)
    pile = [f]; suit = f.s; turn = 0; drew = false; over = false; $(".ce-status").textContent = "Your turn"; draw()
  }
  function take(p) { if (!stock.length) { const t = pile.pop(); stock = pile.sort(() => Math.random() - .5); pile = [t] } if (stock.length) hands[p].push(stock.pop()) }
  function draw() {
    $(".ce-bot").innerHTML = hands[1].map(() => `<div class="card back"></div>`).join("")
    $(".ce-pile").innerHTML = `<div class="card face"><img src="${src(top())}" alt="" draggable="false"></div>`
    $(".ce-suit").textContent = top().r === 7 ? suit : ""
    $(".ce-stock i").textContent = stock.length
    $(".ce-hand").innerHTML = hands[0].sort((a, b) => SUITS.indexOf(a.s) - SUITS.indexOf(b.s) || a.r - b.r).map((c, i) => `<button class="card face${!over && turn === 0 && ok(c) ? " can" : ""}" data-n="${i}"><img src="${src(c)}" alt="" draggable="false"></button>`).join("")
    $(".ce-pass").disabled = over || turn !== 0 || !drew
    $(".ce-rec").textContent = `W ${rec.w} · L ${rec.l}`
  }
  function play(p, c) {
    hands[p].splice(hands[p].indexOf(c), 1); pile.push(c); suit = c.s; tone(p ? 300 : 420, .05, "square", .05)
    if (!hands[p].length) { over = true; p ? rec.l++ : rec.w++; store.set("eights", rec); $(".ce-status").textContent = p ? "Bot wins" : "You win"; draw(); return true }
    return false
  }
  function bot() {
    turn = 1; $(".ce-status").textContent = "Bot's turn"; draw()
    setTimeout(() => {
      let c = hands[1].filter(ok).sort((a, b) => (a.r === 7) - (b.r === 7))[0]
      if (!c) { take(1); c = ok(hands[1][hands[1].length - 1]) ? hands[1][hands[1].length - 1] : null }
      if (c) {
        if (play(1, c)) return
        if (c.r === 7) { const n = {}; hands[1].forEach(x => n[x.s] = (n[x.s] || 0) + 1); suit = Object.keys(n).sort((a, b) => n[b] - n[a])[0] || c.s; $(".ce-status").textContent = `Bot chose ${suit}` }
      }
      turn = 0; drew = false; if (!c) $(".ce-status").textContent = "Bot drew. Your turn"; else if (c.r !== 7) $(".ce-status").textContent = "Your turn"
      draw()
    }, 700)
  }
  $(".ce-hand").addEventListener("click", e => {
    const b = e.target.closest("[data-n]"); if (!b || over || turn) return
    const c = hands[0][+b.dataset.n]; if (!ok(c)) return
    if (play(0, c)) return
    if (c.r === 7) { $(".ce-pick").hidden = false; turn = -1; $(".ce-status").textContent = "Choose a suit"; draw(); return }
    bot()
  })
  $(".ce-pick").addEventListener("click", e => { const b = e.target.closest("[data-s]"); if (!b) return; suit = b.dataset.s; $(".ce-pick").hidden = true; bot() })
  $(".ce-stock").onclick = () => { if (over || turn || drew) return; take(0); drew = true; $(".ce-status").textContent = hands[0].some(ok) ? "Play or pass" : "No match. Pass"; draw() }
  $(".ce-pass").onclick = () => { if (!drew || turn) return; bot() }
  $(".ce-new").onclick = () => { $(".ce-pick").hidden = true; deal() }
  deal()
}
