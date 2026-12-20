// PLO Sit & Go: you against 5 bots, play money only. Engine in plo-engine.js, bots think in plo-worker.js.
import * as P from "./plo-engine.js"

const ORDER = ["red", "orange", "yellow", "green", "blue", "violet"]
const COL = { red: "#ef6f6c", orange: "#f2a65a", yellow: "#e8d06b", green: "#6fcf7a", blue: "#5cb0ff", violet: "#b58cf0" }
// seat centres in % of the table: you at the bottom, then clockwise
const POS = [[50, 86], [10, 64], [14, 20], [50, 8], [86, 20], [90, 64]]
const POSM = [[50, 89], [14, 69], [14, 27], [50, 8], [86, 27], [86, 69]]
const RFILE = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "j", "q", "k", "a"]
const cardSrc = c => `cards/${"SHDC"[c & 3]}${RFILE[c >> 2]}.svg`
const cardAlt = c => P.cardStr(c).replace("T", "10")
const STORE = "kidoobi-plo-v0"

import { botDecide1 } from "./plo-bot1.js"
export function mountPLO(root) {
  root.innerHTML = `
    <div class="play plo">
      <div class="plo-col">
        <div class="plo-table" id="pl-table">
          <div class="plo-center"><div class="plo-board" id="pl-board"></div><div class="plo-pot" id="pl-pot">Pot 0</div></div>
          <div id="pl-seats"></div>
          <div class="plo-over" id="pl-over" hidden><div class="kd-panel"><h2 id="pl-ot"></h2><p class="kd-muted" id="pl-op"></p><button class="kd-btn kd-btn-primary" id="pl-again">New game</button></div></div>
        </div>
        <div class="plo-bar">
          <div class="plo-row">
            <button class="kd-btn" id="pl-fold">Fold</button>
            <button class="kd-btn" id="pl-call">Check</button>
            <button class="kd-btn kd-btn-primary plo-raise" id="pl-raise">Raise</button>
          </div>
          <div class="plo-row">
            <div class="plo-sizes"><button class="kd-btn" data-f="0">Min</button><button class="kd-btn" data-f=".5">½</button><button class="kd-btn" data-f=".75">¾</button><button class="kd-btn" data-f="1">Pot</button></div>
            <input type="range" id="pl-amt" min="0" max="0" step="1" aria-label="Raise to">
            <span class="plo-amt" id="pl-amtv">0</span>
          </div>
        </div>
      </div>
      <aside class="kd-panel panel">
        <p class="status" id="pl-status"></p>
        <div class="plo-badges"><span class="kd-badge kd-badge-accent">Play money</span><span class="kd-badge">5 bots</span></div>
        <div class="plo-meta"><span>Blinds <b id="pl-bl">10 / 20</b></span><span>Hand <b id="pl-hand">0</b></span><span>Left <b id="pl-left">6</b></span></div>
        <label class="plo-eq"><span><input type="checkbox" id="pl-eqon"> Equity</span><b id="pl-eq"></b></label>
        <label class="kd-field">Level
          <select class="kd-select" id="pl-level"><option value="easy">Easy</option><option value="normal" selected>Normal</option><option value="hard">Hard</option></select>
        </label>
        <label class="kd-field">Speed
          <select class="kd-select" id="pl-speed"><option value="1400">Slow</option><option value="800" selected>Normal</option><option value="250">Fast</option></select>
        </label>
        <div class="plo-log" id="pl-log"></div>
        <div class="plo-btns">
          <button class="kd-btn kd-btn-primary" id="pl-new">New game</button>
          <button class="kd-btn kd-btn-ghost" id="pl-copy" title="Copy hand history as JSON">Copy hands</button>
        </div>
      </aside>
    </div>`
  const $ = id => root.querySelector("#pl-" + id)

  // bots think in a worker; if a worker cannot start, they think here
  let worker = null, reqId = 0
  const waiting = new Map()
  try {
    worker = new Worker("plo-worker.js")
    worker.onmessage = e => { const f = waiting.get(e.data.id); waiting.delete(e.data.id); f && f(e.data.out) }
    worker.onerror = () => { worker = null; for (const f of waiting.values()) f(null); waiting.clear() }
  } catch { worker = null }
  function ask(msg, local) {
    return new Promise(res => {
      if (!worker) return setTimeout(() => res(local()), 0)
      const id = ++reqId
      waiting.set(id, out => res(out ?? local()))
      worker.postMessage({ id, ...msg })
    })
  }

  let hist = []
  try { hist = JSON.parse(localStorage.getItem(STORE) || "[]") } catch { hist = [] }
  let s = null, timer = null, game = 0, eqKey = ""
  const mobile = () => matchMedia("(max-width: 600px)").matches

  function seats() {
    const bots = P.shuffle(ORDER.slice()).slice(0, 5)
    return [{ name: "You", human: true }, ...bots.map(p => ({ name: P.PERSONAS[p].name, persona: p }))]
  }
  function newGame() {
    clearTimeout(timer); game++
    s = P.newTournament({ seats: seats(), difficulty: $("level").value })
    $("over").hidden = true
    nextHand()
  }
  function nextHand() {
    if (s.finished) return render()
    P.startHand(s)
    loop()
  }
  function saveHand() {
    const h = s.hands[s.hands.length - 1]
    if (!h || h.saved) return
    h.saved = true
    const { saved, ...rec } = h
    hist.push(rec)
    if (hist.length > 500) hist = hist.slice(-500)
    try { localStorage.setItem(STORE, JSON.stringify(hist)) } catch {}
  }
  function loop() {
    clearTimeout(timer)
    render()
    if (s.handOver) saveHand()
    if (s.finished) return showEnd()
    if (s.handOver) { timer = setTimeout(nextHand, s.players[0].out ? 700 : 2600); return }
    const p = s.players[s.toAct]
    if (p.human) return
    const g = game, delay = s.players[0].out ? 120 : +$("speed").value
    timer = setTimeout(async () => {
      const snap = JSON.parse(JSON.stringify(s))
      const d = await ask({ kind: "bot", s: snap }, () => s.difficulty === "easy" ? P.botDecide(s) : botDecide1(s))
      if (g !== game || s.handOver || s.players[s.toAct] !== p) return
      P.act(s, d)
      loop()
    }, delay)
  }
  function human(type, to) {
    if (!s || s.handOver || !s.players[s.toAct]?.human) return
    P.act(s, { type, to })
    loop()
  }

  const img = (c, cls = "") => c == null ? `<i class="plo-card back ${cls}"></i>` : `<img class="plo-card ${cls}" src="${cardSrc(c)}" alt="${cardAlt(c)}" draggable="false">`
  function render() {
    if (!s) return
    const [sb, bb] = P.blinds(s)
    $("bl").textContent = `${sb} / ${bb}`
    $("hand").textContent = s.handNo
    $("left").textContent = P.alive(s).length
    $("board").innerHTML = [0, 1, 2, 3, 4].map(k => s.board[k] != null ? img(s.board[k]) : `<i class="plo-card slot"></i>`).join("")
    $("pot").textContent = `Pot ${P.pot(s)}`
    const pos = mobile() ? POSM : POS
    const show = s.handOver && s.street === 4
    const winners = new Set(s.winners.map(w => w.seat))
    let html = ""
    s.players.forEach((p, i) => {
      const [x, y] = pos[i]
      const cls = ["plo-seat", p.human ? "hero" : "", i === s.toAct ? "turn" : "", p.folded && !p.out ? "fold" : "", p.out ? "out" : "", winners.has(i) ? "won" : ""].join(" ")
      const cards = p.out || (p.folded && !p.human) ? "" : p.hole.map(c => img(p.human || (show && !p.folded) ? c : null)).join("")
      const dot = p.human ? "" : `<i class="plo-dot" style="background:${COL[p.persona]}"></i>`
      const name = p.human ? "You" : `Bot ${p.name}`
      const sub = p.out ? `Place ${p.place}` : p.chips
      const tag = winners.has(i) ? `Wins ${s.winners.find(w => w.seat === i).amount}` : p.lastAction
      html += `<div class="${cls}" style="left:${x}%;top:${y}%"><div class="plo-hand">${cards}</div><div class="plo-plate"><b>${dot}${name}</b><span>${sub}</span></div>${tag ? `<span class="plo-tag">${tag}</span>` : ""}</div>`
      if (p.bet > 0) html += `<span class="plo-chip" style="left:${x + (50 - x) * .3}%;top:${y + (50 - y) * .3}%">${p.bet}</span>`
      if (i === s.button) html += `<span class="plo-btn" style="left:${x + (50 - x) * .28 + (x <= 50 ? 7 : -7)}%;top:${y + (50 - y) * .28}%">D</span>`
    })
    $("seats").innerHTML = html
    $("log").innerHTML = s.log.slice(-40).map(t => `<div>${t}</div>`).join("")
    $("log").scrollTop = 1e9
    controls()
  }
  function controls() {
    const mine = s && !s.handOver && s.players[s.toAct]?.human
    root.querySelectorAll(".plo-bar button, .plo-bar input").forEach(b => { b.disabled = !mine })
    const me = s.players[0]
    if (!mine) {
      $("call").textContent = "Check"; $("raise").textContent = "Raise"; $("amtv").textContent = "–"
      $("eq").textContent = ""
      $("status").textContent = s.finished ? "Game over" : me.out ? `Out · place ${me.place}` : s.handOver
        ? s.winners.map(w => `${w.seat === 0 ? "You win" : `Bot ${s.players[w.seat].name} wins`} ${w.amount}`).join(" · ")
        : `Bot ${s.players[s.toAct].name} is thinking`
      return
    }
    const L = P.legal(s)
    $("status").textContent = `Your turn · ${["Preflop", "Flop", "Turn", "River"][s.street]}`
    $("call").textContent = L.canCheck ? "Check" : `Call ${L.toCall}`
    const r = $("amt"), key = s.handNo + "-" + s.street
    r.min = L.minTo; r.max = L.maxTo
    if (+r.value < L.minTo || +r.value > L.maxTo || r.dataset.k !== key) { r.value = L.minTo; r.dataset.k = key }
    root.querySelectorAll(".plo-sizes button, #pl-raise, #pl-amt").forEach(b => { b.disabled = !L.canRaise })
    updAmt()
    equityHint(L)
  }
  async function equityHint() {
    if (!$("eqon").checked) { $("eq").textContent = ""; return }
    const me = s.players[0], key = `${game}-${s.handNo}-${s.street}`
    if (key === eqKey) return
    eqKey = key; $("eq").textContent = "…"
    const opps = Math.min(5, s.players.filter(p => !p.human && !p.out && !p.folded).length)
    const msg = { kind: "equity", hole: me.hole, board: s.board.slice(), opps, samples: 500 }
    const out = await ask(msg, () => ({ eq: P.equity(msg.hole, msg.board, opps, 500) }))
    if (eqKey === key) $("eq").textContent = `${Math.round(out.eq * 100)}%`
  }
  function updAmt() {
    const L = P.legal(s), v = +$("amt").value, p = s.players[s.toAct]
    $("amtv").textContent = v
    $("raise").textContent = `${s.curBet === 0 ? "Bet" : "Raise"} ${v}${v === p.bet + p.chips ? " all-in" : ""}`
    if (!L.canRaise) $("raise").textContent = "Raise"
  }
  function preset(f) {
    const L = P.legal(s)
    const to = f === 0 ? L.minTo : s.curBet + Math.round((P.pot(s) + L.toCall) * f)
    $("amt").value = Math.max(L.minTo, Math.min(L.maxTo, to)); updAmt()
  }
  function showEnd() {
    render()
    const me = s.players[0], w = s.players.find(p => p.place === 1)
    $("ot").textContent = me.place === 1 ? "You win" : `Place ${me.place} of 6`
    $("op").textContent = me.place === 1 ? `${s.handNo} hands` : `Winner: Bot ${w.name} · ${s.handNo} hands`
    $("over").hidden = false
  }

  $("new").onclick = newGame; $("again").onclick = newGame
  $("fold").onclick = () => human("fold")
  $("call").onclick = () => human("call")
  $("raise").onclick = () => human("raise", +$("amt").value)
  root.querySelectorAll(".plo-sizes button").forEach(b => { b.onclick = () => preset(+b.dataset.f) })
  $("amt").oninput = updAmt
  $("eqon").onchange = () => { eqKey = ""; s && controls() }
  $("level").onchange = () => {
    if (s) s.difficulty = $("level").value
    $("eqon").checked = $("level").value === "easy"; eqKey = ""; s && controls()
  }
  $("copy").onclick = async () => {
    try { await navigator.clipboard.writeText(JSON.stringify({ format: STORE, hands: hist }, null, 1)); $("copy").textContent = "Copied" }
    catch { $("copy").textContent = "Copy failed" }
    setTimeout(() => { $("copy").textContent = "Copy hands" }, 1500)
  }
  addEventListener("keydown", e => {
    if (!root.offsetParent || e.ctrlKey || e.metaKey || e.altKey || /SELECT|INPUT/.test(e.target.tagName)) return
    const k = e.key.toLowerCase()
    if (k === "f") human("fold"); else if (k === "c") human("call"); else if (k === "r" && !$("raise").disabled) human("raise", +$("amt").value)
  })
  addEventListener("resize", () => s && render())
  newGame()
}
