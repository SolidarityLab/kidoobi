// Chess puzzles: positions from the Lichess puzzle database (CC0), board from cm-chessboard (MIT), rules from chess.js (BSD-2).
// A puzzle = FEN + UCI moves. The first move is the opponent's; then you and the opponent alternate.
import { Chess } from "chess.js"
import { Chessboard, COLOR, INPUT_EVENT_TYPE } from "cm-chessboard/src/Chessboard.js"
import { Markers, MARKER_TYPE } from "cm-chessboard/src/extensions/markers/Markers.js"

const uci = m => ({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] || undefined })
const STORE = "kidoobi-chess-puzzles"

export function mountChessPuzzles(root) {
  root.innerHTML = `
    <div class="play">
      <div class="board-col">
        <div class="board-wrap"><div id="cp-board" class="chessboard-host"></div></div>
      </div>
      <aside class="kd-panel panel">
        <p class="status" id="cp-status">Loading…</p>
        <div class="plo-meta"><span>Rating <b id="cp-rating">–</b></span><span>Solved <b id="cp-solved">0</b></span><span>Streak <b id="cp-streak">0</b></span></div>
        <label class="kd-field">Level
          <select class="kd-select" id="cp-level">
            <option value="easy">Easy</option>
            <option value="medium" selected>Medium</option>
            <option value="hard">Hard</option>
          </select>
        </label>
        <div class="btns">
          <button id="cp-next" class="kd-btn kd-btn-primary">Next</button>
          <button id="cp-hint" class="kd-btn" data-i="lightbulb">Hint</button>
          <button id="cp-show" class="kd-btn kd-btn-ghost" data-i="eye">Solution</button>
        </div>
        <p class="kd-subtle cp-credit">Puzzles: Lichess database (CC0)</p>
      </aside>
    </div>`
  const $ = id => root.querySelector("#cp-" + id)
  const chess = new Chess()
  const board = new Chessboard($("board"), {
    position: chess.fen(), assetsUrl: "./assets/",
    style: { cssClass: "default", borderType: "thin", animationDuration: 220 },
    extensions: [{ class: Markers }]
  })
  let data = null, pz = null, step = 0, me = "w", failed = false, done = false, token = 0
  let stats = { solved: 0, streak: 0 }
  try { stats = Object.assign(stats, JSON.parse(localStorage.getItem(STORE) || "{}")) } catch {}
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(stats)) } catch {} }
  const say = t => { $("status").textContent = t }
  function drawStats() { $("solved").textContent = stats.solved; $("streak").textContent = stats.streak }

  function next() {
    if (!data) return
    const list = data.levels[$("level").value]
    const [id, fen, moves, rating] = list[(Math.random() * list.length) | 0]
    pz = { id, moves: moves.split(" "), rating }
    token++; step = 0; failed = false; done = false
    chess.load(fen)
    me = chess.turn() === "w" ? "b" : "w"
    board.removeMarkers()
    board.setOrientation(me === "w" ? COLOR.white : COLOR.black)
    board.setPosition(chess.fen(), false)
    $("rating").textContent = rating
    say(`${me === "w" ? "White" : "Black"} to move`)
    const t = token
    setTimeout(() => { if (t === token) reply() }, 500)
  }
  function play(m) {
    chess.move(uci(m))
    board.removeMarkers(MARKER_TYPE.frame)
    board.addMarker(MARKER_TYPE.frame, m.slice(0, 2)); board.addMarker(MARKER_TYPE.frame, m.slice(2, 4))
    return board.setPosition(chess.fen(), true)
  }
  // opponent's move (pz.moves[step]), then it is your turn
  function reply() {
    play(pz.moves[step]); step++
    if (step >= pz.moves.length) return finish()
    enable()
  }
  function finish() {
    done = true; board.disableMoveInput()
    if (!failed) { stats.solved++; stats.streak++; say("Solved") } else say("Done")
    save(); drawStats()
  }
  function enable() {
    board.enableMoveInput(e => {
      if (e.type === INPUT_EVENT_TYPE.moveInputStarted) {
        const ms = chess.moves({ square: e.squareFrom, verbose: true })
        board.removeMarkers(MARKER_TYPE.dot)
        ms.forEach(m => board.addMarker(MARKER_TYPE.dot, m.to))
        return ms.length > 0
      }
      if (e.type === INPUT_EVENT_TYPE.validateMoveInput) {
        board.removeMarkers(MARKER_TYPE.dot)
        const want = pz.moves[step]
        const legal = chess.moves({ square: e.squareFrom, verbose: true }).find(m => m.to === e.squareTo)
        if (!legal) return false
        const tryMove = { from: e.squareFrom, to: e.squareTo, promotion: want[4] || "q" }
        const test = new Chess(chess.fen()); test.move(tryMove)
        const right = (e.squareFrom + e.squareTo === want.slice(0, 4)) || test.isCheckmate()
        if (!right) {
          if (!failed) { failed = true; stats.streak = 0; save(); drawStats() }
          say("Not the best move. Try again")
          board.removeMarkers(MARKER_TYPE.square); board.addMarker(MARKER_TYPE.square, e.squareTo)
          return false
        }
        board.removeMarkers(MARKER_TYPE.square)
        chess.move(tryMove)
        step++
        return true
      }
      if (e.type === INPUT_EVENT_TYPE.moveInputCanceled) board.removeMarkers(MARKER_TYPE.dot)
      if (e.type === INPUT_EVENT_TYPE.moveInputFinished && e.legalMove) {
        board.setPosition(chess.fen(), true)
        if (step >= pz.moves.length || chess.isCheckmate()) return finish()
        say("Good. Keep going")
        board.disableMoveInput()
        const t = token
        setTimeout(() => { if (t === token) reply() }, 450)
      }
    }, me === "w" ? COLOR.white : COLOR.black)
  }
  $("next").onclick = next
  $("level").onchange = next
  $("hint").onclick = () => {
    if (!pz || done) return
    if (!failed) { failed = true; stats.streak = 0; save(); drawStats() }
    board.removeMarkers(MARKER_TYPE.square); board.addMarker(MARKER_TYPE.square, pz.moves[step].slice(0, 2))
  }
  $("show").onclick = async () => {
    if (!pz || done) return
    failed = true; stats.streak = 0; board.disableMoveInput()
    const t = token
    while (step < pz.moves.length && t === token) { await play(pz.moves[step]); step++; await new Promise(r => setTimeout(r, 500)) }
    if (t === token) finish()
  }
  drawStats()
  fetch("data/chess-puzzles.json").then(r => r.json()).then(d => { data = d; next() }).catch(() => say("Could not load puzzles"))
}
