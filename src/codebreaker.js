// Codebreaker: guess the hidden colour code in ten tries. A filled dot means right colour in the right place, a ring means right colour in the wrong place. Own code.
import { store, tone } from "./kit.js"
const COLS = ["var(--accent)", "var(--info)", "var(--success)", "var(--warning)", "var(--danger)", "var(--ink)"]
export function mountCodebreaker(root) {
  const N = 4, TRIES = 10
  root.innerHTML = `
    <div class="play">
      <div class="kd-panel cb-board"><div class="cb-rows"></div>
        <div class="cb-pal">${COLS.map((c, i) => `<button class="cb-c" data-c="${i}" style="background:${c}" aria-label="Colour ${i + 1}"></button>`).join("")}</div>
        <div class="btns cb-ctl"><button class="kd-btn cb-back" data-i="undo-2">Back</button><button class="kd-btn kd-btn-primary cb-ok">Check</button></div>
      </div>
      <aside class="kd-panel panel">
        <p class="status cb-status">Crack the code</p>
        <div class="plo-meta"><span>Solved <b class="cb-w">0</b></span><span>Best <b class="cb-best">–</b></span></div>
        <label class="kd-field">Repeats<select class="kd-select cb-rep"><option value="0" selected>No repeated colours</option><option value="1">Colours may repeat</option></select></label>
        <div class="btns"><button class="kd-btn cb-new" data-i="rotate-ccw">New code</button></div>
        <p class="kd-subtle">● right colour, right place · ○ right colour, wrong place</p>
      </aside>
    </div>`
  const $ = s => root.querySelector(s)
  let code, rows, cur, over, st = store.get("codebreaker", { w: 0, best: 0 })
  function reset() {
    const rep = $(".cb-rep").value === "1", pool = [0, 1, 2, 3, 4, 5]
    code = Array.from({ length: N }, () => rep ? Math.floor(Math.random() * 6) : pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
    rows = []; cur = []; over = false; $(".cb-status").textContent = "Crack the code"; draw()
  }
  const fb = g => { let b = 0, w = 0; const a = [], c = []; g.forEach((x, i) => { if (x === code[i]) b++; else { a.push(x); c.push(code[i]) } }); a.forEach(x => { const j = c.indexOf(x); if (j >= 0) { w++; c.splice(j, 1) } }); return [b, w] }
  function draw() {
    let h = ""
    for (let r = 0; r < TRIES; r++) {
      const g = rows[r] ? rows[r].g : r === rows.length ? cur : [], f = rows[r] ? rows[r].f : null
      h += `<div class="cb-row${r === rows.length && !over ? " now" : ""}"><span class="cb-n">${r + 1}</span>${Array.from({ length: N }, (_, i) => `<i class="cb-peg" style="${g[i] !== undefined ? `background:${COLS[g[i]]}` : ""}"></i>`).join("")}<span class="cb-fb">${f ? "●".repeat(f[0]) + "○".repeat(f[1]) : ""}</span></div>`
    }
    if (over) h += `<div class="cb-row cb-code"><span class="cb-n"></span>${code.map(c => `<i class="cb-peg" style="background:${COLS[c]}"></i>`).join("")}<span class="cb-fb">code</span></div>`
    $(".cb-rows").innerHTML = h
    $(".cb-ok").disabled = over || cur.length !== N; $(".cb-w").textContent = st.w; $(".cb-best").textContent = st.best || "–"
  }
  $(".cb-pal").addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (!b || over || cur.length >= N) return; cur.push(+b.dataset.c); tone(300 + cur.length * 60, .04, "triangle", .05); draw() })
  $(".cb-back").onclick = () => { cur.pop(); draw() }
  $(".cb-ok").onclick = () => {
    if (cur.length !== N || over) return
    const f = fb(cur); rows.push({ g: cur, f }); cur = []
    if (f[0] === N) { over = true; st.w++; if (!st.best || rows.length < st.best) st.best = rows.length; store.set("codebreaker", st); tone(880, .2, "triangle"); $(".cb-status").textContent = `Cracked in ${rows.length}` }
    else if (rows.length >= TRIES) { over = true; $(".cb-status").textContent = "Out of tries" }
    draw()
  }
  $(".cb-new").onclick = reset; $(".cb-rep").onchange = reset
  reset()
}
