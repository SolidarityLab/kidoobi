// Пасианс „Клондайк“: собствен код, без външни библиотеки.
const SUITS = ["♠", "♥", "♦", "♣"]
const red = s => s === "♥" || s === "♦"
// Лица на картите: четирицветно тесте само с букви, генерирано с cards-lite (MIT), виж scripts/cards.cjs.
const FILE = { "♠": "S", "♥": "H", "♦": "D", "♣": "C" }
const RFILE = ["a", "2", "3", "4", "5", "6", "7", "8", "9", "10", "j", "q", "k"]
const src = c => `cards/${FILE[c.s]}${RFILE[c.r]}.svg`
const NAMES = ["Ace", "2", "3", "4", "5", "6", "7", "8", "9", "10", "Jack", "Queen", "King"]
const SUITN = { "♠": "of spades", "♥": "of hearts", "♦": "of diamonds", "♣": "of clubs" }

export function mountSolitaire(root) {
  root.innerHTML = `
    <div class="sol-top">
      <p class="status" id="so-status"></p>
      <div class="btns">
        <button id="so-new" class="kd-btn kd-btn-primary">New game</button>
        <button id="so-undo" class="kd-btn" data-i="undo-2">Undo</button>
        <button id="so-auto" class="kd-btn kd-btn-ghost" data-i="crown">Auto</button>
      </div>
    </div>
    <div class="sol" id="so-table"></div>
`
  const $ = id => root.querySelector("#" + id)
  let S, hist = [], sel = null, moves = 0

  function deal() {
    const deck = []
    for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) deck.push({ s: SUITS[s], r, up: false })
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[deck[i], deck[j]] = [deck[j], deck[i]] }
    const tab = []
    for (let c = 0; c < 7; c++) { tab.push(deck.splice(0, c + 1)); tab[c][c].up = true }
    S = { stock: deck, waste: [], found: [[], [], [], []], tab }
    hist = []; sel = null; moves = 0
  }
  const snap = () => hist.push(JSON.stringify(S))
  const top = a => a[a.length - 1]

  function canFound(card, f) {
    const t = top(S.found[f])
    return t ? t.s === card.s && card.r === t.r + 1 : card.r === 0
  }
  function canTab(card, c) {
    const t = top(S.tab[c])
    return t ? t.up && red(t.s) !== red(card.s) && card.r === t.r - 1 : card.r === 12
  }
  function take(src) { // връща масив от карти за местене (без да ги маха)
    if (src.k === "w") return S.waste.length ? [top(S.waste)] : []
    if (src.k === "f") return S.found[src.i].length ? [top(S.found[src.i])] : []
    return S.tab[src.i].slice(src.j)
  }
  function remove(src, n) {
    const a = src.k === "w" ? S.waste : src.k === "f" ? S.found[src.i] : S.tab[src.i]
    a.splice(a.length - n, n)
    if (src.k === "t" && a.length && !top(a).up) top(a).up = true
  }
  function tryMove(src, dst) {
    const cards = take(src); if (!cards.length) return false
    if (dst.k === "f") {
      if (cards.length !== 1 || !canFound(cards[0], dst.i)) return false
      snap(); remove(src, 1); S.found[dst.i].push(cards[0])
    } else if (dst.k === "t") {
      if (src.k === "t" && src.i === dst.i) return false
      if (!canTab(cards[0], dst.i)) return false
      snap(); remove(src, cards.length); S.tab[dst.i].push(...cards)
    } else return false
    moves++; return true
  }
  function toFoundation(src) {
    for (let f = 0; f < 4; f++) if (tryMove(src, { k: "f", i: f })) return true
    return false
  }

  const cardHtml = (c, attrs, cls = "") => c.up
    ? `<div class="card face ${cls}" ${attrs}><img src="${src(c)}" alt="${NAMES[c.r]} ${SUITN[c.s]}" draggable="false"></div>`
    : `<div class="card back ${cls}" ${attrs}></div>`
  const isSel = (k, i, j) => sel && sel.k === k && sel.i === i && (k !== "t" || j >= sel.j)

  function draw() {
    let h = `<div class="row">`
    h += `<div class="slot" data-k="s">${S.stock.length ? `<div class="card back" data-k="s"><i>${S.stock.length}</i></div>` : `<div class="card empty" data-k="s">↻</div>`}</div>`
    h += `<div class="slot" data-k="w">${S.waste.length ? cardHtml(top(S.waste), 'data-k="w"', isSel("w") ? "sel" : "") : ""}</div><div class="slot gap"></div>`
    for (let f = 0; f < 4; f++) h += `<div class="slot found" data-k="f" data-i="${f}">${S.found[f].length ? cardHtml(top(S.found[f]), `data-k="f" data-i="${f}"`, isSel("f", f) ? "sel" : "") : `<div class="card empty" data-k="f" data-i="${f}">${SUITS[f]}</div>`}</div>`
    h += `</div><div class="row tab">`
    for (let c = 0; c < 7; c++) {
      h += `<div class="pile" data-k="t" data-i="${c}">`
      if (!S.tab[c].length) h += `<div class="card empty" data-k="t" data-i="${c}">K</div>`
      let d = 0, u = 0
      S.tab[c].forEach((card, j) => {
        h += cardHtml(card, `data-k="t" data-i="${c}" data-j="${j}" style="--d:${d};--u:${u}"`, isSel("t", c, j) ? "sel" : "")
        card.up ? u++ : d++
      })
      h += `</div>`
    }
    h += `</div>`
    $("so-table").innerHTML = h
    const done = S.found.every(f => f.length === 13)
    $("so-status").textContent = done ? `Solved in ${moves} moves` : `Moves: ${moves}`
  }

  function srcFrom(el) {
    const k = el.dataset.k, i = el.dataset.i !== undefined ? +el.dataset.i : undefined
    const j = el.dataset.j !== undefined ? +el.dataset.j : undefined
    return { k, i, j }
  }

  $("so-table").addEventListener("click", e => {
    const el = e.target.closest("[data-k]"); if (!el) return
    const t = srcFrom(el)
    if (t.k === "s") {
      snap()
      if (S.stock.length) { const c = S.stock.pop(); c.up = true; S.waste.push(c) }
      else { S.stock = S.waste.reverse().map(c => ({ ...c, up: false })); S.waste = [] }
      sel = null; draw(); return
    }
    if (sel) {
      const dst = t.k === "t" ? { k: "t", i: t.i } : t.k === "f" ? { k: "f", i: t.i } : null
      const ok = dst && tryMove(sel, dst)
      sel = null
      if (ok) { draw(); return }
    }
    if (t.k === "t" && t.j !== undefined && S.tab[t.i][t.j].up) sel = t
    else if (t.k === "t" && t.j === undefined) sel = null
    else if ((t.k === "w" && S.waste.length) || (t.k === "f" && S.found[t.i].length)) sel = { k: t.k, i: t.i }
    draw()
  })
  $("so-table").addEventListener("dblclick", e => {
    const el = e.target.closest("[data-k]"); if (!el) return
    const t = srcFrom(el)
    if (t.k === "w" || (t.k === "t" && t.j === S.tab[t.i].length - 1)) { sel = null; if (toFoundation({ k: t.k, i: t.i, j: t.j })) draw() }
  })
  $("so-new").onclick = () => { deal(); draw() }
  $("so-undo").onclick = () => { if (hist.length) { S = JSON.parse(hist.pop()); sel = null; moves = Math.max(0, moves - 1); draw() } }
  $("so-auto").onclick = () => {
    let moved = true
    while (moved) {
      moved = false
      if (S.waste.length && toFoundation({ k: "w" })) moved = true
      for (let c = 0; c < 7; c++) if (S.tab[c].length && top(S.tab[c]).up && toFoundation({ k: "t", i: c, j: S.tab[c].length - 1 })) moved = true
    }
    sel = null; draw()
  }
  deal(); draw()
}
