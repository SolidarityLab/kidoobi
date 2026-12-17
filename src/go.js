// Го: правила, ко и броене от tenuki (MIT); рисуване и прост противник са наши.
import { Game } from "tenuki"

const NS = "http://www.w3.org/2000/svg"

export function mountGo(root) {
  root.innerHTML = `
    <div class="play">
      <div class="board-wrap"><svg id="go-svg" class="goban" role="img" aria-label="Go board"></svg></div>
      <aside class="kd-panel panel">
        <p class="status" id="go-status"></p>
        <label class="kd-field">Size
          <select class="kd-select" id="go-size"><option value="9" selected>9 × 9</option><option value="13">13 × 13</option><option value="19">19 × 19</option></select>
        </label>
        <label class="kd-field">Opponent
          <select class="kd-select" id="go-mode"><option value="ai" selected>Computer</option><option value="local">2 players</option></select>
        </label>
        <div class="btns">
          <button id="go-pass" class="kd-btn" data-i="hand">Pass</button>
          <button id="go-undo" class="kd-btn" data-i="undo-2">Undo</button>
          <button id="go-new" class="kd-btn" data-i="rotate-ccw">New game</button>
        </div>
        <p class="score" id="go-score"></p>
      </aside>
    </div>`
  const $ = id => root.querySelector("#" + id)
  let n = 9, game, busy = false

  const at = (y, x) => game.intersectionAt(y, x).value
  const nb = (y, x) => [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n)

  function group(y, x) {
    const c = at(y, x), seen = new Set([y * n + x]), st = [[y, x]], libs = new Set()
    while (st.length) {
      const [a, b] = st.pop()
      for (const [p, q] of nb(a, b)) {
        const v = at(p, q), k = p * n + q
        if (v === "empty") libs.add(k)
        else if (v === c && !seen.has(k)) { seen.add(k); st.push([p, q]) }
      }
    }
    return { size: seen.size, libs: libs.size }
  }

  // Прост противник: оценява всеки законен ход с няколко правила на палеца.
  function aiMove() {
    const me = game.currentPlayer(), op = me === "black" ? "white" : "black"
    let best = null, bestV = 0.5
    const capBefore = () => me === "black" ? game.currentState().whiteStonesCaptured : game.currentState().blackStonesCaptured
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (at(y, x) !== "empty") continue
      const around = nb(y, x)
      if (around.every(([a, b]) => at(a, b) === me)) continue // не запълвай собствено око
      const oppAtari = around.filter(([a, b]) => at(a, b) === op && group(a, b).libs === 1).length
      const myAtariSave = around.filter(([a, b]) => at(a, b) === me && group(a, b).libs === 1).length
      const c0 = capBefore()
      if (!game.playAt(y, x, { render: false })) continue
      const caught = capBefore() - c0
      const g = group(y, x)
      let v = 1 + caught * 12 + (g.libs >= 2 ? g.libs * 1.2 : -10)
      v += myAtariSave * (g.libs > 1 ? 9 : 0) + oppAtari * 3
      const edge = Math.min(y, x, n - 1 - y, n - 1 - x)
      v += edge === 0 ? -2 : edge === 1 ? 0 : 1.5
      v += around.filter(([a, b]) => at(a, b) === op).length * 0.8
      v += Math.random() * 2.5
      game.undo()
      if (v > bestV) { bestV = v; best = [y, x] }
    }
    if (best) game.playAt(best[0], best[1]); else game.pass()
  }

  function draw() {
    const svg = $("go-svg"), s = 40, pad = 30, size = pad * 2 + s * (n - 1)
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`)
    const hoshi = n === 9 ? [2, 4, 6] : n === 13 ? [3, 6, 9] : [3, 9, 15]
    let h = `<rect width="${size}" height="${size}" rx="14" class="wood"/>`
    for (let i = 0; i < n; i++) {
      const p = pad + i * s
      h += `<line x1="${pad}" y1="${p}" x2="${size - pad}" y2="${p}"/><line x1="${p}" y1="${pad}" x2="${p}" y2="${size - pad}"/>`
    }
    for (const a of hoshi) for (const b of hoshi) if (n !== 9 || (a !== 4) === (b !== 4)) h += `<circle class="hoshi" cx="${pad + b * s}" cy="${pad + a * s}" r="4"/>`
    const st = game.currentState(), last = st.playedPoint, over = game.isOver()
    const terr = over ? game.territory() : { black: [], white: [] }
    const dset = new Set(game.deadStones().map(p => p.y * n + p.x))
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = at(y, x), cx = pad + x * s, cy = pad + y * s
      const dead = over && dset.has(y * n + x)
      if (v !== "empty") h += `<circle class="stone ${v}${dead ? " dead" : ""}" cx="${cx}" cy="${cy}" r="${s * 0.47}"/>`
      if (last && last.y === y && last.x === x && !over) h += `<circle class="last ${v}" cx="${cx}" cy="${cy}" r="${s * 0.17}"/>`
      h += `<rect class="hit" data-y="${y}" data-x="${x}" x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}"/>`
    }
    for (const c of ["black", "white"]) for (const p of terr[c] || []) h += `<rect class="terr ${c}" x="${pad + p.x * s - 6}" y="${pad + p.y * s - 6}" width="12" height="12"/>`
    svg.innerHTML = h
    const caps = `Captures: B ${st.whiteStonesCaptured || 0} · W ${st.blackStonesCaptured || 0}`
    if (over) {
      const sc = game.score()
      const w = sc.black > sc.white ? "Black wins" : "White wins"
      $("go-status").textContent = `${w} by ${Math.abs(sc.black - sc.white)}`
      $("go-score").textContent = `B ${sc.black} : W ${sc.white}`
    } else {
      $("go-status").textContent = busy ? "Thinking…" : (game.currentPlayer() === "black" ? "Black to play" : "White to play") + (st.pass ? " · Pass" : "")
      $("go-score").textContent = ""
    }
  }

  function after() {
    draw()
    if ($("go-mode").value === "ai" && !game.isOver() && game.currentPlayer() === "white") {
      busy = true; draw()
      setTimeout(() => { aiMove(); busy = false; draw() }, 250)
    }
  }

  $("go-svg").addEventListener("click", e => {
    const t = e.target.closest(".hit"); if (!t || busy) return
    const y = +t.dataset.y, x = +t.dataset.x
    if (game.isOver()) {
      if (at(y, x) === "empty") return
      game.toggleDeadAt(y, x); draw(); return
    }
    if (game.playAt(y, x)) after()
  })
  $("go-pass").onclick = () => { if (!busy && !game.isOver()) { game.pass(); after() } }
  $("go-undo").onclick = () => {
    if (busy) return
    game.undo(); if ($("go-mode").value === "ai" && game.currentPlayer() === "white") game.undo()
    draw()
  }
  function reset() { n = +$("go-size").value; game = new Game({ boardSize: n, scoring: "area", komi: 6.5 }); draw() }
  $("go-new").onclick = reset
  $("go-size").onchange = reset
  $("go-mode").onchange = reset
  reset()
}
