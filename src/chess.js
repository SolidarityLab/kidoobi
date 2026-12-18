// Шах: правила от chess.js (BSD-2), дъска от cm-chessboard (MIT), собствен противник в отделна нишка.
import { Chess } from "chess.js"
import { Chessboard, COLOR, INPUT_EVENT_TYPE } from "cm-chessboard/src/Chessboard.js"
import { Markers, MARKER_TYPE } from "cm-chessboard/src/extensions/markers/Markers.js"
import { bestMove } from "./chess-engine.js"
export { bestMove }

const TIME = { off: null, "1+0": [1, 0], "3+2": [3, 2], "5+0": [5, 0], "10+0": [10, 0], "15+10": [15, 10] }
const fmt = ms => {
  ms = Math.max(0, ms)
  if (ms < 10000) return (ms / 1000).toFixed(1)
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

export function mountChess(root) {
  root.innerHTML = `
    <div class="play">
      <div class="board-col">
        <div class="clock" id="cs-clock-top" hidden></div>
        <div class="board-wrap"><div id="chessboard" class="chessboard-host"></div></div>
        <div class="clock" id="cs-clock-bottom" hidden></div>
      </div>
      <aside class="kd-panel panel">
        <p class="status" id="cs-status">Your move</p>
        <label class="kd-field">Level
          <select class="kd-select" id="cs-level">
            <option value="1">Easy</option>
            <option value="2" selected>Medium</option>
            <option value="3">Hard</option>
          </select>
        </label>
        <label class="kd-field">Play as
          <select class="kd-select" id="cs-side">
            <option value="w" selected>White</option>
            <option value="b">Black</option>
          </select>
        </label>
        <label class="kd-field">Time
          <select class="kd-select" id="cs-time">
            <option value="off">Off</option>
            <option value="1+0">1 + 0</option>
            <option value="3+2">3 + 2</option>
            <option value="5+0" selected>5 + 0</option>
            <option value="10+0">10 + 0</option>
            <option value="15+10">15 + 10</option>
          </select>
        </label>
        <div class="btns">
          <button id="cs-new" class="kd-btn kd-btn-primary">New game</button>
          <button id="cs-undo" class="kd-btn" data-i="undo-2">Undo</button>
        </div>
        <ol class="moves" id="cs-moves"></ol>
      </aside>
    </div>`
  const chess = new Chess()
  const $ = id => root.querySelector("#" + id)
  let human = "w", thinking = false, premove = null, gameId = 0
  let clock = null // { w, b, inc, running: "w"|"b"|null, since, flag: "w"|"b"|null }
  const board = new Chessboard($("chessboard"), {
    position: chess.fen(),
    assetsUrl: "./assets/",
    style: { cssClass: "default", borderType: "thin", animationDuration: 220 },
    extensions: [{ class: Markers }]
  })

  // Противникът мисли в Web Worker; ако нишка не може да се пусне, мисли на място.
  let worker = null
  try { worker = new Worker("chess-worker.js") } catch { worker = null }
  const think = (fen, depth) => new Promise(res => {
    const id = Math.random()
    if (!worker) return setTimeout(() => { const m = bestMove(new Chess(fen), depth); res(m && { from: m.from, to: m.to, promotion: m.promotion }) }, 30)
    const on = e => { if (e.data.id !== id) return; worker.removeEventListener("message", on); res(e.data.move) }
    worker.addEventListener("message", on)
    worker.addEventListener("error", () => { worker = null; think(fen, depth).then(res) }, { once: true })
    worker.postMessage({ id, fen, depth })
  })

  const over = () => chess.isGameOver() || (clock && clock.flag)
  function left(c) { return clock[c] - (clock.running === c ? performance.now() - clock.since : 0) }
  function drawClocks() {
    const top = $("cs-clock-top"), bot = $("cs-clock-bottom")
    top.hidden = bot.hidden = !clock
    if (!clock) return
    const opp = human === "w" ? "b" : "w"
    for (const [el, c] of [[top, opp], [bot, human]]) {
      const t = left(c)
      el.textContent = fmt(t)
      el.classList.toggle("on", clock.running === c)
      el.classList.toggle("low", t < 20000)
      el.classList.toggle("white", c === "w")
    }
  }
  function punch() { // ход завършен: спира часовника на играча и пуска другия
    if (!clock || clock.flag) return
    const mover = chess.turn() === "w" ? "b" : "w"
    if (clock.running === mover) { clock[mover] -= performance.now() - clock.since; clock[mover] += clock.inc }
    clock.running = chess.isGameOver() ? null : chess.turn()
    clock.since = performance.now()
  }
  setInterval(() => {
    if (!root.isConnected || !clock) return
    if (clock.running && !clock.flag && left(clock.running) <= 0) {
      clock.flag = clock.running; clock[clock.running] = 0; clock.running = null
      thinking = false; premove = null; board.removeMarkers(MARKER_TYPE.square); board.disableMoveInput(); status()
    }
    drawClocks()
  }, 100)

  function status() {
    let t
    if (clock && clock.flag) t = clock.flag === human ? "Time. You lose" : "Time. You win"
    else if (chess.isCheckmate()) t = chess.turn() === human ? "Checkmate. You lose" : "Checkmate. You win"
    else if (chess.isDraw()) t = "Draw"
    else if (thinking) t = "Thinking…"
    else t = chess.inCheck() ? "Check" : "Your move"
    $("cs-status").textContent = t
    const h = chess.history()
    let html = ""
    for (let i = 0; i < h.length; i += 2) html += `<li>${h[i]}${h[i + 1] ? " &nbsp; " + h[i + 1] : ""}</li>`
    $("cs-moves").innerHTML = html
    $("cs-moves").scrollTop = 1e6
    $("cs-undo").disabled = !!clock && chess.history().length > 0 && !over()
    drawClocks()
  }

  function setPremove(p) {
    premove = p
    board.removeMarkers(MARKER_TYPE.square)
    if (p) { board.addMarker(MARKER_TYPE.square, p.from); board.addMarker(MARKER_TYPE.square, p.to) }
  }

  async function computer() {
    if (over() || chess.turn() === human) return
    thinking = true; status(); enable()
    const id = gameId
    const m = await think(chess.fen(), +$("cs-level").value)
    if (id !== gameId || over()) return
    if (m) chess.move(m)
    punch()
    thinking = false
    await board.setPosition(chess.fen(), true)
    if (id !== gameId) return
    if (premove && !over()) {
      const p = premove; setPremove(null)
      let ok = false
      try { chess.move({ from: p.from, to: p.to, promotion: "q" }); ok = true } catch {}
      if (ok) { punch(); await board.setPosition(chess.fen(), true); status(); return computer() }
    }
    status(); enable()
  }

  function enable() {
    board.disableMoveInput()
    board.removeMarkers(MARKER_TYPE.dot)
    if (over()) return
    const mine = human === "w" ? COLOR.white : COLOR.black
    if (chess.turn() !== human) {
      // премув: докато компютърът мисли, запомняме хода и го играем веднага след неговия
      board.enableMoveInput(e => {
        if (e.type === INPUT_EVENT_TYPE.moveInputStarted) { setPremove(null); return true }
        if (e.type === INPUT_EVENT_TYPE.validateMoveInput) { setPremove({ from: e.squareFrom, to: e.squareTo }); return false }
        if (e.type === INPUT_EVENT_TYPE.moveInputCanceled) setPremove(null)
      }, mine)
      return
    }
    board.enableMoveInput(e => {
      if (e.type === INPUT_EVENT_TYPE.moveInputStarted) {
        const ms = chess.moves({ square: e.squareFrom, verbose: true })
        board.removeMarkers(MARKER_TYPE.dot)
        ms.forEach(m => board.addMarker(MARKER_TYPE.dot, m.to))
        return ms.length > 0
      }
      if (e.type === INPUT_EVENT_TYPE.validateMoveInput) {
        board.removeMarkers(MARKER_TYPE.dot)
        try { chess.move({ from: e.squareFrom, to: e.squareTo, promotion: "q" }) } catch { return false }
        return true
      }
      if (e.type === INPUT_EVENT_TYPE.moveInputCanceled) board.removeMarkers(MARKER_TYPE.dot)
      if (e.type === INPUT_EVENT_TYPE.moveInputFinished && e.legalMove) {
        board.setPosition(chess.fen(), true)
        punch(); status(); computer()
      }
    }, mine)
  }

  function newGame() {
    gameId++
    chess.reset(); human = $("cs-side").value; thinking = false; setPremove(null)
    const tc = TIME[$("cs-time").value]
    // часовникът тръгва след първия ход на белите
    clock = tc ? { w: tc[0] * 60000, b: tc[0] * 60000, inc: tc[1] * 1000, running: null, since: 0, flag: null } : null
    board.setOrientation(human === "w" ? COLOR.white : COLOR.black)
    board.setPosition(chess.fen(), true)
    status(); enable(); computer()
  }
  $("cs-new").onclick = newGame
  $("cs-side").onchange = newGame
  $("cs-time").onchange = newGame
  $("cs-undo").onclick = () => {
    if (thinking || ($("cs-undo").disabled)) return
    chess.undo(); if (chess.turn() !== human) chess.undo()
    board.setPosition(chess.fen(), true); status(); enable()
  }
  newGame()
}
