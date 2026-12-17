// Шах: правила от chess.js (BSD-2), дъска от cm-chessboard (MIT), прост собствен компютърен противник.
import { Chess } from "chess.js"
import { Chessboard, COLOR, INPUT_EVENT_TYPE } from "cm-chessboard/src/Chessboard.js"
import { Markers, MARKER_TYPE } from "cm-chessboard/src/extensions/markers/Markers.js"

const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
// малки бонуси за централизация (за бял; за черен огледално)
const CENTER = [0, 1, 2, 3, 3, 2, 1, 0]

function evaluate(chess) {
  let s = 0
  const b = chess.board()
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const p = b[r][f]
    if (!p) continue
    let v = VAL[p.type]
    if (p.type === "n" || p.type === "b") v += (CENTER[r] + CENTER[f]) * 4
    if (p.type === "p") v += (p.color === "w" ? 6 - r : r - 1) * (f > 1 && f < 6 ? 6 : 2)
    s += p.color === "w" ? v : -v
  }
  return s
}

function order(moves) {
  return moves.sort((a, b) => (b.captured ? VAL[b.captured] - VAL[b.piece] / 10 : 0) - (a.captured ? VAL[a.captured] - VAL[a.piece] / 10 : 0))
}

function search(chess, depth, alpha, beta, color) {
  if (chess.isCheckmate()) return -100000 - depth
  if (chess.isDraw() || chess.isStalemate()) return 0
  if (depth === 0) return color * evaluate(chess)
  let best = -Infinity
  for (const m of order(chess.moves({ verbose: true }))) {
    chess.move(m)
    const v = -search(chess, depth - 1, -beta, -alpha, -color)
    chess.undo()
    if (v > best) best = v
    if (v > alpha) alpha = v
    if (alpha >= beta) break
  }
  return best
}

export function bestMove(chess, depth) {
  const color = chess.turn() === "w" ? 1 : -1
  let best = null, bestV = -Infinity
  const moves = order(chess.moves({ verbose: true }))
  for (const m of moves) {
    chess.move(m)
    const v = -search(chess, depth - 1, -Infinity, Infinity, -color) + Math.random() * 6
    chess.undo()
    if (v > bestV) { bestV = v; best = m }
  }
  return best
}

export function mountChess(root) {
  root.innerHTML = `
    <div class="play">
      <div class="board-wrap"><div id="chessboard" class="chessboard-host"></div></div>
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
        <div class="btns">
          <button id="cs-new" class="kd-btn kd-btn-primary">New game</button>
          <button id="cs-undo" class="kd-btn" data-i="undo-2">Undo</button>
        </div>
        <ol class="moves" id="cs-moves"></ol>
      </aside>
    </div>`
  const chess = new Chess()
  const $ = id => root.querySelector("#" + id)
  let human = "w", thinking = false
  const board = new Chessboard($("chessboard"), {
    position: chess.fen(),
    assetsUrl: "./assets/",
    style: { cssClass: "default", borderType: "thin", animationDuration: 220 },
    extensions: [{ class: Markers }]
  })

  function status() {
    let t
    if (chess.isCheckmate()) t = chess.turn() === human ? "Checkmate. You lose" : "Checkmate. You win"
    else if (chess.isDraw()) t = "Draw"
    else if (thinking) t = "Thinking…"
    else t = chess.inCheck() ? "Check" : "Your move"
    $("cs-status").textContent = t
    const h = chess.history()
    let html = ""
    for (let i = 0; i < h.length; i += 2) html += `<li>${h[i]}${h[i + 1] ? " &nbsp; " + h[i + 1] : ""}</li>`
    $("cs-moves").innerHTML = html
    $("cs-moves").scrollTop = 1e6
  }

  function computer() {
    if (chess.isGameOver() || chess.turn() === human) return
    thinking = true; status()
    setTimeout(() => {
      const m = bestMove(chess, +$("cs-level").value)
      if (m) chess.move(m)
      thinking = false
      board.setPosition(chess.fen(), true).then(() => { status(); enable() })
    }, 60)
  }

  function enable() {
    board.disableMoveInput()
    if (chess.isGameOver() || chess.turn() !== human) return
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
        status(); board.disableMoveInput(); computer()
      }
    }, human === "w" ? COLOR.white : COLOR.black)
  }

  function newGame() {
    chess.reset(); human = $("cs-side").value
    board.setOrientation(human === "w" ? COLOR.white : COLOR.black)
    board.setPosition(chess.fen(), true)
    status(); enable(); computer()
  }
  $("cs-new").onclick = newGame
  $("cs-side").onchange = newGame
  $("cs-undo").onclick = () => {
    if (thinking) return
    chess.undo(); if (chess.turn() !== human) chess.undo()
    board.setPosition(chess.fen(), true); status(); enable()
  }
  status(); enable()
}
