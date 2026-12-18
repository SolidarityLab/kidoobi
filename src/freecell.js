// FreeCell: all cards face up; four free cells; build foundations from Ace to King. Own code, same deck as Solitaire.
const SUITS = ["♠", "♥", "♦", "♣"], red = s => s === "♥" || s === "♦"
const FILE = { "♠": "S", "♥": "H", "♦": "D", "♣": "C" }, RFILE = ["a", "2", "3", "4", "5", "6", "7", "8", "9", "10", "j", "q", "k"]
const src = c => `cards/${FILE[c.s]}${RFILE[c.r]}.svg`
export function mountFreeCell(root) {
  root.innerHTML = `
    <div class="sol-top"><p class="status fc-status"></p>
      <div class="btns"><button class="kd-btn kd-btn-primary fc-new">New game</button><button class="kd-btn fc-undo" data-i="undo-2">Undo</button><button class="kd-btn kd-btn-ghost fc-auto" data-i="crown">Auto</button></div></div>
    <div class="sol fc"></div>`
  const $ = s => root.querySelector(s), table = $(".fc")
  let S, hist, sel, moves
  const top = a => a[a.length - 1]
  function deal() {
    const d = []; for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) d.push({ s: SUITS[s], r })
    for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]] }
    S = { cells: [null, null, null, null], found: [[], [], [], []], tab: Array.from({ length: 8 }, () => []) }
    d.forEach((c, i) => S.tab[i % 8].push(c)); hist = []; sel = null; moves = 0
  }
  const snap = () => hist.push(JSON.stringify(S))
  const seqOk = (a, b) => red(a.s) !== red(b.s) && a.r === b.r + 1
  const capacity = toEmpty => (S.cells.filter(c => !c).length + 1) * 2 ** Math.max(0, S.tab.filter(t => !t.length).length - (toEmpty ? 1 : 0))
  function cards(x) {
    if (x.k === "c") return S.cells[x.i] ? [S.cells[x.i]] : []
    if (x.k === "t") { const t = S.tab[x.i], run = t.slice(x.j); for (let i = 1; i < run.length; i++) if (!seqOk(run[i - 1], run[i])) return []; return run }
    return []
  }
  function remove(x, n) { if (x.k === "c") S.cells[x.i] = null; else S.tab[x.i].splice(S.tab[x.i].length - n, n) }
  function move(x, dst) {
    const cs = cards(x); if (!cs.length) return false
    if (dst.k === "f") { const c = cs[0], f = S.found[dst.i], t = top(f); if (cs.length !== 1 || !(t ? t.s === c.s && c.r === t.r + 1 : c.r === 0)) return false; snap(); remove(x, 1); f.push(c) }
    else if (dst.k === "c") { if (cs.length !== 1 || S.cells[dst.i]) return false; snap(); remove(x, 1); S.cells[dst.i] = cs[0] }
    else if (dst.k === "t") {
      if (x.k === "t" && x.i === dst.i) return false
      const t = top(S.tab[dst.i]); if (t && !seqOk(t, cs[0])) return false
      if (cs.length > capacity(!t)) return false
      snap(); remove(x, cs.length); S.tab[dst.i].push(...cs)
    }
    moves++; return true
  }
  const toFound = x => { for (let f = 0; f < 4; f++) if (move(x, { k: "f", i: f })) return true; return false }
  const img = (c, a, cls = "") => `<div class="card face ${cls}" ${a}><img src="${src(c)}" alt="" draggable="false"></div>`
  function draw() {
    let h = `<div class="row">`
    S.cells.forEach((c, i) => { h += `<div class="slot" data-k="c" data-i="${i}">${c ? img(c, `data-k="c" data-i="${i}"`, sel && sel.k === "c" && sel.i === i ? "sel" : "") : `<div class="card empty" data-k="c" data-i="${i}"></div>`}</div>` })
    S.found.forEach((f, i) => { h += `<div class="slot" data-k="f" data-i="${i}">${f.length ? img(top(f), `data-k="f" data-i="${i}"`) : `<div class="card empty" data-k="f" data-i="${i}">${SUITS[i]}</div>`}</div>` })
    h += `</div><div class="row tab">`
    S.tab.forEach((t, i) => {
      h += `<div class="pile" data-k="t" data-i="${i}">` + (t.length ? "" : `<div class="card empty" data-k="t" data-i="${i}"></div>`)
      t.forEach((c, j) => { h += img(c, `data-k="t" data-i="${i}" data-j="${j}" style="--d:0;--u:${j}"`, sel && sel.k === "t" && sel.i === i && j >= sel.j ? "sel" : "") })
      h += `</div>`
    })
    table.innerHTML = h + `</div>`
    const done = S.found.every(f => f.length === 13)
    $(".fc-status").textContent = done ? `Solved in ${moves} moves` : `Moves: ${moves}`
  }
  table.addEventListener("click", e => {
    const el = e.target.closest("[data-k]"); if (!el) return
    const t = { k: el.dataset.k, i: +el.dataset.i, j: el.dataset.j !== undefined ? +el.dataset.j : undefined }
    if (sel) {
      const ok = move(sel, t.k === "t" ? { k: "t", i: t.i } : t); sel = null
      if (ok) return draw()
    }
    if (t.k === "c" && S.cells[t.i]) sel = t
    else if (t.k === "t" && t.j !== undefined && cards(t).length) sel = t
    draw()
  })
  table.addEventListener("dblclick", e => {
    const el = e.target.closest("[data-k]"); if (!el) return
    const t = { k: el.dataset.k, i: +el.dataset.i, j: +el.dataset.j }; sel = null
    if (t.k === "c" || (t.k === "t" && t.j === S.tab[t.i].length - 1)) { if (!toFound(t)) { const free = S.cells.indexOf(null); if (t.k === "t" && free >= 0) move(t, { k: "c", i: free }) } draw() }
  })
  $(".fc-new").onclick = () => { deal(); draw() }
  $(".fc-undo").onclick = () => { if (hist.length) { S = JSON.parse(hist.pop()); sel = null; moves = Math.max(0, moves - 1); draw() } }
  $(".fc-auto").onclick = () => {
    let m = true
    while (m) { m = false; for (let i = 0; i < 4; i++) if (S.cells[i] && toFound({ k: "c", i })) m = true; for (let i = 0; i < 8; i++) if (S.tab[i].length && toFound({ k: "t", i, j: S.tab[i].length - 1 })) m = true }
    sel = null; draw()
  }
  deal(); draw()
}
