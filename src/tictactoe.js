// Морски шах (Tic-tac-toe): 3×3, противник с минимакс; на Easy понякога греши.
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
const winner = b => { for (const [a,c,d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return { p: b[a], line: [a,c,d] }; return b.every(Boolean) ? { p: "draw" } : null }
function minimax(b, me, turn) {
  const w = winner(b)
  if (w) return { s: w.p === "draw" ? 0 : w.p === me ? 10 : -10 }
  let best = { s: turn === me ? -99 : 99 }
  for (let i = 0; i < 9; i++) if (!b[i]) {
    b[i] = turn
    const r = minimax(b, me, turn === "X" ? "O" : "X")
    b[i] = null
    const s = r.s - Math.sign(r.s) * 0.1
    if (turn === me ? s > best.s : s < best.s) best = { s, i }
  }
  return best
}
export function bestTicTacToe(b, me, level) {
  const free = b.map((v, i) => v ? -1 : i).filter(i => i >= 0)
  if (level === "easy" && Math.random() < 0.5) return free[Math.floor(Math.random() * free.length)]
  return minimax(b.slice(), me, me).i
}
export function mountTicTacToe(root) {
  root.innerHTML = `
    <div class="play ttt-play">
      <div class="board-wrap ttt-wrap"><div class="ttt" id="t-board">${Array.from({ length: 9 }, (_, i) => `<button class="ttt-c" data-c="${i}" aria-label="Cell ${i + 1}"></button>`).join("")}</div></div>
      <aside class="kd-panel panel">
        <p class="status" id="t-status">Your move</p>
        <label class="kd-field">Level
          <select class="kd-select" id="t-level"><option value="easy">Easy</option><option value="hard" selected>Hard</option></select>
        </label>
        <label class="kd-field">Play as
          <select class="kd-select" id="t-side"><option value="X" selected>X</option><option value="O">O</option></select>
        </label>
        <div class="btns"><button id="t-new" class="kd-btn kd-btn-primary">New game</button></div>
        <p class="score" id="t-score">W 0 · D 0 · L 0</p>
      </aside>
    </div>`
  const $ = id => root.querySelector("#" + id)
  const cells = [...root.querySelectorAll(".ttt-c")]
  let b, human, turn, over, score = { w: 0, d: 0, l: 0 }
  const draw = () => {
    cells.forEach((c, i) => { c.textContent = b[i] || ""; c.className = "ttt-c" + (b[i] ? " " + b[i].toLowerCase() : ""); c.disabled = over || !!b[i] || turn !== human })
    const w = winner(b)
    if (w && w.line) w.line.forEach(i => cells[i].classList.add("win"))
    $("t-status").textContent = !w ? (turn === human ? "Your move" : "Thinking…") : w.p === "draw" ? "Draw" : w.p === human ? "You win" : "You lose"
    $("t-score").textContent = `W ${score.w} · D ${score.d} · L ${score.l}`
  }
  const end = () => { const w = winner(b); if (!w) return false; over = true; score[w.p === "draw" ? "d" : w.p === human ? "w" : "l"]++; return true }
  const ai = () => { const ai = human === "X" ? "O" : "X"; setTimeout(() => { b[bestTicTacToe(b, ai, $("t-level").value)] = ai; turn = human; end(); draw() }, 300) }
  const start = () => { b = Array(9).fill(null); human = $("t-side").value; turn = "X"; over = false; draw(); if (human !== "X") ai() }
  cells.forEach((c, i) => c.addEventListener("click", () => { if (over || b[i] || turn !== human) return; b[i] = human; turn = human === "X" ? "O" : "X"; if (!end()) ai(); draw() }))
  $("t-new").addEventListener("click", start)
  $("t-side").addEventListener("change", start)
  start()
}
