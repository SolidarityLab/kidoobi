// PLO Sit & Go: играчът срещу 5 бота с характери по цветовете на спектъра. Игрални пари, без сървър.
import { PLO } from "./plo-engine.js"

const COL = { red: "#e63946", orange: "#f4862a", yellow: "#e0b100", green: "#2a9d4b", blue: "#2c6fd6", violet: "#7b3fc4" }
const ORDER = ["red", "orange", "yellow", "green", "blue", "violet"]
// Места около масата в проценти: 0 е играчът долу, после по часовниковата стрелка.
const POS = [[50, 90], [11, 70], [11, 24], [50, 7], [89, 24], [89, 70]]
const POSM = [[50, 91], [17, 72], [17, 28], [50, 8], [83, 28], [83, 72]]
// Лица на картите от dist/cards (cards-lite, MIT): боя S/H/D/C, ранг a, 2…10, j, q, k.
const FILE = "SHDC", RFILE = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "j", "q", "k", "a"]
const RNAME = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "Jack", "Queen", "King", "Ace"]
const SNAME = ["spades", "hearts", "diamonds", "clubs"]
const STORE = "kidoobi-plo-hands", KEEP = 300
// Двигателят пише в трето лице; за играча „You“ оправяме глагола.
const youForm = t => t.replace(/^You (shows|wins|is out)/, (m, v) => "You " + ({ shows: "show", wins: "win", "is out": "are out" })[v])

export function mountPLO(root) {
  root.innerHTML = `
    <div class="plo-top">
      <p class="status" id="po-meta"></p>
      <div class="btns">
        <select id="po-diff" class="kd-select" aria-label="Bot level"><option value="easy">Easy</option><option value="normal" selected>Normal</option><option value="hard">Hard</option></select>
        <select id="po-speed" class="kd-select" aria-label="Bot speed"><option value="1400">Slow</option><option value="800" selected>Normal speed</option><option value="250">Fast</option></select>
        <button id="po-new" class="kd-btn kd-btn-primary">New tournament</button>
      </div>
    </div>
    <div class="plo-play">
      <div class="plo-main">
        <div class="plo-table" id="po-table">
          <div class="plo-felt"></div>
          <div class="plo-center"><div class="plo-board" id="po-board"></div><div class="plo-pot" id="po-pot"></div></div>
          <div id="po-seats"></div>
          <div class="plo-over" id="po-over" hidden><div><h2 id="po-ot"></h2><p id="po-op"></p><button id="po-again" class="kd-btn kd-btn-primary">New tournament</button></div></div>
        </div>
        <div class="plo-bar">
          <p class="plo-msg" id="po-msg" aria-live="polite"></p>
          <div class="plo-row">
            <button id="po-fold" class="kd-btn plo-fold">Fold</button>
            <button id="po-call" class="kd-btn">Check</button>
            <button id="po-raise" class="kd-btn kd-btn-primary">Raise</button>
          </div>
          <div class="plo-row">
            <button id="po-min" class="kd-btn kd-btn-ghost">Min</button><button id="po-half" class="kd-btn kd-btn-ghost">½ pot</button><button id="po-three" class="kd-btn kd-btn-ghost">¾ pot</button><button id="po-potb" class="kd-btn kd-btn-ghost">Pot</button>
          </div>
          <div class="plo-row"><input type="range" id="po-amt" min="0" max="0" step="1" aria-label="Raise size"><b class="plo-amt" id="po-amtv">0</b></div>
          <div class="plo-row"><label class="hint"><input type="checkbox" id="po-hinton" checked> Win chance hint</label><span class="hint" id="po-hint"></span></div>
        </div>
      </div>
      <aside class="kd-panel panel plo-panel">
        <p class="hint"><b>Play money.</b> Pot-Limit Omaha, 6 players: you and 5 bots. Use exactly 2 of your 4 cards and 3 from the board. Keys: F fold, C check or call, R raise.</p>
        <h3>Hand log</h3>
        <div class="plo-log" id="po-log"></div>
        <h3>The bots</h3>
        <div class="plo-ppl" id="po-ppl"></div>
        <p class="hint">Each bot estimates its chance to win by playing out random hands, compares it with the price to call and adds its own style. Harder bots think longer and make fewer mistakes.</p>
        <h3>Hand history</h3>
        <p class="hint"><span id="po-hcount">0</span> hands saved in this browser only.</p>
        <div class="btns"><button id="po-copy" class="kd-btn">Copy as JSON</button><button id="po-clear" class="kd-btn kd-btn-ghost">Clear</button></div>
        <p class="hint" id="po-copied"></p>
      </aside>
    </div>`
  const $ = id => root.querySelector("#po-" + id)
  let s = null, timer = null, hintCache = "", game = 0, ask = 0
  const mobile = () => matchMedia("(max-width:640px)").matches

  // Ботът мисли в Worker; ако не тръгне, мисли на място.
  let worker = null
  try { worker = new Worker("plo-worker.js") } catch { worker = null }
  const think = st => new Promise(res => {
    if (!worker) return setTimeout(() => res(PLO.botDecide(st)), 0)
    const id = ++ask
    const on = e => { if (e.data.id !== id) return; worker.removeEventListener("message", on); res(e.data.action) }
    worker.addEventListener("message", on)
    worker.addEventListener("error", () => { worker = null; res(PLO.botDecide(st)) }, { once: true })
    worker.postMessage({ id, s: st })
  })

  const loadHands = () => { try { return JSON.parse(localStorage.getItem(STORE)) || [] } catch { return [] } }
  let saved = loadHands()
  function saveNew() {
    if (!s) return
    const fresh = s.hands.slice(s.savedUpTo || 0)
    if (!fresh.length) return
    s.savedUpTo = s.hands.length
    saved = saved.concat(fresh.map(h => ({ ...h, level: s.difficulty, at: new Date().toISOString() }))).slice(-KEEP)
    try { localStorage.setItem(STORE, JSON.stringify(saved)) } catch { /* пълно хранилище: пазим само в паметта */ }
  }

  function seatsFor() {
    const bots = PLO.shuffle(ORDER.slice()).slice(0, 5)
    return [{ name: "You", human: true }, ...bots.map(p => ({ name: PLO.PERSONAS[p].name, persona: p }))]
  }
  function newGame() {
    clearTimeout(timer); game++
    s = PLO.newTournament({ seats: seatsFor(), difficulty: $("diff").value })
    $("over").hidden = true
    nextHand()
  }
  function nextHand() {
    if (s.finished) return render()
    PLO.startHand(s)
    hintCache = ""
    loop()
  }
  function loop() {
    clearTimeout(timer)
    saveNew()
    render()
    if (s.finished) return showEnd()
    if (s.handOver) { timer = setTimeout(nextHand, s.players[0].out ? 700 : 2600); return }
    const p = s.players[s.toAct]
    if (p.human) return
    const g = game, wait = s.players[0].out ? 120 : +$("speed").value
    timer = setTimeout(async () => {
      const a = await think(s)
      if (g !== game || s.handOver || s.players[s.toAct] !== p) return
      PLO.act(s, a); loop()
    }, wait)
  }
  function human(type, to) {
    if (!s || s.handOver || !s.players[s.toAct]?.human) return
    PLO.act(s, { type, to })
    hintCache = ""
    loop()
  }

  function cardHTML(c, cls = "") {
    if (c == null) return `<div class="plo-card back ${cls}"></div>`
    const r = c >> 2, u = c & 3
    return `<div class="plo-card ${cls}"><img src="cards/${FILE[u]}${RFILE[r]}.svg" alt="${RNAME[r]} of ${SNAME[u]}"></div>`
  }
  function render() {
    if (!s) return
    const [sb, bb] = PLO.blinds(s)
    $("meta").textContent = `Blinds ${sb}/${bb} · Hand ${s.handNo} · Level ${s.level + 1} · ${PLO.alive(s).length} players`
    $("board").innerHTML = s.board.map(c => cardHTML(c)).join("")
    $("pot").textContent = `Pot ${PLO.pot(s)}`
    const P = mobile() ? POSM : POS
    const show = s.handOver && s.street === 4
    const winSeats = new Set(s.winners.map(w => w.seat))
    let html = ""
    s.players.forEach((p, i) => {
      const [x, y] = P[i]
      const cls = ["plo-seat", p.human ? "me" : "", i === s.toAct && !s.handOver ? "turn" : "", p.folded && !p.out ? "fold" : "", p.out ? "out" : ""].join(" ")
      const cards = p.out ? "" : p.hole.map(c => cardHTML(p.human || (show && !p.folded) ? c : null, winSeats.has(i) && show ? "win" : "")).join("")
      const col = p.human ? "var(--accent)" : COL[p.persona]
      const sub = p.out ? `out, place ${p.place}` : (p.human ? "you" : PLO.PERSONAS[p.persona].style + " bot")
      const act = winSeats.has(i) ? `Wins ${s.winners.find(w => w.seat === i).amount}` : p.lastAction
      const plate = `<div class="plo-plate"><span class="plo-av" style="background:${col}">${p.name[0]}</span><span class="plo-who"><b>${p.name}</b><em>${p.chips}</em><small>${sub}</small></span></div>`
      const hole = `<div class="plo-hole">${cards}</div>`, a = `<div class="plo-act">${act}</div>`
      html += `<div class="${cls}" style="left:${x}%;top:${y}%">${i === 0 ? hole + plate + a : a + plate + hole}</div>`
      if (p.bet > 0) html += `<div class="plo-bet" style="left:${x + (50 - x) * .42}%;top:${y + (50 - y) * .42}%">${p.bet}</div>`
      if (i === s.button) html += `<div class="plo-dealer" style="left:${x + (50 - x) * .25 + (x < 50 ? 6 : -6)}%;top:${y + (50 - y) * .25}%" aria-label="Dealer button">D</div>`
    })
    $("seats").innerHTML = html
    $("log").innerHTML = s.log.slice(-60).map(t => `<div>${youForm(t)}</div>`).join("")
    $("log").scrollTop = 1e9
    $("hcount").textContent = saved.length
    $("ppl").innerHTML = s.players.filter(p => !p.human).map(p => `<div><span class="plo-dot" style="background:${COL[p.persona]}"></span><b>${p.name}</b> <span class="hint">${PLO.PERSONAS[p.persona].style}</span></div>`).join("")
    controls()
  }
  function controls() {
    const mine = s && !s.handOver && s.players[s.toAct]?.human
    ;["fold", "call", "raise", "min", "half", "three", "potb", "amt"].forEach(id => { $(id).disabled = !mine })
    const me = s?.players[0]
    if (!mine) {
      $("hint").textContent = ""
      $("call").textContent = "Check / Call"; $("raise").textContent = "Raise"
      if (!s) return
      if (s.finished) $("msg").textContent = "Tournament over."
      else if (me.out) $("msg").textContent = `You are out in place ${me.place}. The bots play on.`
      else if (s.handOver) $("msg").textContent = s.winners.map(w => `${s.players[w.seat].name} ${s.players[w.seat].human ? "win" : "wins"} ${w.amount}${w.hand ? " · " + w.hand.toLowerCase() : ""}`).join("; ")
      else $("msg").textContent = `${s.players[s.toAct].name} is thinking…`
      return
    }
    const L = PLO.legal(s)
    $("msg").textContent = L.canCheck ? "Your turn: you can check." : `Your turn: ${L.toCall} to call.`
    $("call").textContent = L.canCheck ? "Check" : `Call ${L.toCall}`
    const r = $("amt"), key = s.handNo + "-" + s.street
    r.min = L.minTo; r.max = L.maxTo
    if (+r.value < L.minTo || +r.value > L.maxTo || r.dataset.k !== key) { r.value = L.minTo; r.dataset.k = key }
    ;["raise", "min", "half", "three", "potb", "amt"].forEach(id => { $(id).disabled = !L.canRaise })
    updAmt()
    if ($("hinton").checked) {
      if (!hintCache) {
        const opps = s.players.filter(p => !p.human && !p.out && !p.folded).length
        const eq = PLO.equity(me.hole, s.board, Math.min(opps, 5), 500)
        const need = L.toCall ? L.toCall / (PLO.pot(s) + L.toCall) : 0
        hintCache = `Win chance ~<b>${Math.round(eq * 100)}%</b> vs ${opps} random hand${opps > 1 ? "s" : ""}` + (L.toCall ? ` · the price needs <b>${Math.round(need * 100)}%</b>` : "")
      }
      $("hint").innerHTML = hintCache
    } else $("hint").textContent = ""
  }
  function updAmt() {
    const L = PLO.legal(s), v = +$("amt").value, p = s.players[s.toAct]
    $("amtv").textContent = v
    $("raise").textContent = `${s.curBet === 0 ? "Bet" : "Raise to"} ${v}${v >= L.maxTo && L.maxTo === p.bet + p.chips ? " all-in" : ""}`
  }
  function preset(f) {
    const L = PLO.legal(s)
    const to = f === 0 ? L.minTo : s.curBet + Math.round((PLO.pot(s) + L.toCall) * f)
    $("amt").value = Math.max(L.minTo, Math.min(L.maxTo, to)); updAmt()
  }
  function showEnd() {
    const me = s.players[0], w = s.players.find(p => p.place === 1)
    $("ot").textContent = me.place === 1 ? "You won the tournament!" : `You finished in place ${me.place}`
    $("op").textContent = me.place === 1 ? `In ${s.handNo} hands.` : `Winner: ${w.name} (${PLO.PERSONAS[w.persona].style} bot), after ${s.handNo} hands.`
    $("over").hidden = false
  }

  $("new").onclick = newGame; $("again").onclick = newGame
  $("fold").onclick = () => human("fold")
  $("call").onclick = () => human("call")
  $("raise").onclick = () => human("raise", +$("amt").value)
  $("min").onclick = () => preset(0); $("half").onclick = () => preset(.5); $("three").onclick = () => preset(.75); $("potb").onclick = () => preset(1)
  $("amt").oninput = updAmt
  $("hinton").onchange = () => { hintCache = ""; if (s) controls() }
  $("diff").onchange = () => { if (s) s.difficulty = $("diff").value }
  $("copy").onclick = async () => {
    try { await navigator.clipboard.writeText(JSON.stringify({ format: "kidoobi-plo-v0", hands: saved }, null, 1)); $("copied").textContent = "Copied." }
    catch { $("copied").textContent = "The browser did not allow copying." }
  }
  $("clear").onclick = () => { saved = []; try { localStorage.removeItem(STORE) } catch { /* няма достъп */ } ; $("hcount").textContent = 0; $("copied").textContent = "Cleared." }
  addEventListener("keydown", e => {
    if (root.closest("[data-view]")?.hidden || e.ctrlKey || e.metaKey || e.altKey) return
    if (["SELECT", "INPUT", "TEXTAREA"].includes(e.target.tagName) && e.target.type !== "range") return
    const k = e.key.toLowerCase()
    if (k === "f") human("fold"); else if (k === "c") human("call"); else if (k === "r" && !$("raise").disabled) human("raise", +$("amt").value)
  })
  addEventListener("resize", () => { if (s) render() })
  newGame()
}
