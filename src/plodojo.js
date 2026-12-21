// PLO Dojo: v1 preflop ranges as a trainer. Pick actions at the table; six matrices follow the line. Own code.
import { dojoState, dojoRule, dojoSplit, dojoLegal, dojoApply, dojoPot, DOJO_ORDER } from "./plo-dojo-model.js"
import D from "./plo-dojo-hist.json"
export function mountPLODojo(root) {
  root.innerHTML = `<div class="dojo">
<div class="dj-top"><div class="dj-seg" id="mode" role="group" aria-label="Mix"><button data-v="0">Pure</button><button data-v="0.02">Normal</button><button data-v="0.03">Hard</button></div></div>
<div class="dj-tbl" id="tbl"><div class="dj-felt"></div><div class="dj-center"><div class="dj-pot" id="pot"></div><div class="dj-ctl"><button class="kd-btn" id="back">Back</button><button class="kd-btn" id="reset">Reset</button></div></div></div>
<div class="dj-panel" id="panel"></div>
<div class="dj-legend"><span><i style="background:var(--dj-r)"></i>Raise</span><span><i style="background:var(--dj-c)"></i>Call / Check</span><span><i style="background:var(--dj-f)"></i>Fold</span><span><i style="background:var(--dj-out)"></i>Not in range</span><span>Top right: suited high card · bottom left: offsuit · diagonal: pairs</span></div>
<div class="dj-grid" id="grid"></div>
<div class="dj-info" id="info">Tap a cell for exact numbers.</div></div>`
  const $ = id => root.querySelector("#" + id)

const PERS = { red: ['Red', 'Maniac', .08, .75, '#ef6f6c'], orange: ['Orange', 'Loose-aggressive', .04, .60, '#f2a65a'], yellow: ['Yellow', 'Balanced', 0, .45, '#e8d06b'],
  green: ['Green', 'Tight-aggressive', -.03, .70, '#6fcf7a'], blue: ['Blue', 'Calling station', .03, .15, '#5cb0ff'], violet: ['Violet', 'Rock', -.07, .40, '#b58cf0'] }
const POS = ['BTN', 'SB', 'BB', 'UTG', 'MP', 'CO']
const XY = { 3: [13, 30], 4: [50, 8], 5: [87, 30], 0: [87, 74], 1: [50, 93], 2: [13, 74] } // % of table box
const R = 'AKQJT98765432', B = D.B, H = D.H, tot = D.N
const cellN = H.map(h => h.reduce((a, b) => a + b, 0))
const name = i => { const a = Math.floor(i / 13), b = i % 13; return a === b ? R[a] + R[a] : a < b ? R[a] + R[b] : R[b] + R[a] }
const kind = i => { const a = Math.floor(i / 13), b = i % 13; return a === b ? 'pair' : a < b ? 'suited high card' : 'offsuit high card' }
const seats = POS.map(() => ({ p: 'yellow', loose: 0, aggr: .45 }))
let line = [], sd = 0.03, focus = 3, selCell = null
const pc = x => Math.round(x * 100), f1 = x => (Math.round(x * 10) / 10).toString()
const per = i => ({ loose: seats[i].loose, aggr: seats[i].aggr })

// probability vector per bin of reaching here with each seat's own actions (product over its actions)
function rangeW(i, upto) {
  const w = new Float64Array(B).fill(1)
  for (let k = 0; k < upto; k++) {
    const a = line[k]; if (a.seat !== i) continue
    const st = dojoState(line.slice(0, k)), rule = dojoRule(st, i, per(i)), idx = a.type === 'raise' ? 0 : a.type === 'call' ? 1 : 2
    for (let b = 0; b < B; b++) w[b] *= dojoSplit((b + .5) / B, rule, sd)[idx]
  }
  return w
}
// what each seat shows: {mode:'act'|'range'|'wait', rule, state, w, idx}
function view(i, s) {
  const last = [...s.hist].reverse().findIndex(a => a.seat === i)
  if (s.toAct === i) return { mode: 'act', rule: dojoRule(s, i, per(i)), w: rangeW(i, line.length), label: 'To act' }
  if (s.done || s.folded[i] || last >= 0 && !(dojoWillAct(s, i))) {
    if (last < 0) return { mode: 'none', w: new Float64Array(B).fill(1), label: '' }
    const a = s.hist[s.hist.length - 1 - last]
    return { mode: 'range', w: rangeW(i, line.length), idx: a.type === 'raise' ? 0 : a.type === 'call' ? 1 : 2, label: lab(a, s) }
  }
  // waiting: what it would do if everyone before it folds
  const hyp = line.slice(); let st = dojoState(hyp), guard = 0
  while (!st.done && st.toAct !== i && guard++ < 12) { hyp.push({ seat: st.toAct, type: 'fold' }); st = dojoState(hyp) }
  if (st.toAct !== i) return { mode: 'none', w: rangeW(i, line.length), label: '' }
  const a = last >= 0 ? s.hist[s.hist.length - 1 - last] : null
  return { mode: 'act', rule: dojoRule(st, i, per(i)), w: rangeW(i, line.length), label: (a ? lab(a, s) + ' · ' : '') + 'if folded to', wait: true }
}
const dojoWillAct = (s, i) => !s.done && !s.folded[i] && (!s.acted[i] || s.bet[i] < s.curBet)
function lab(a, s) { return a.type === 'fold' ? 'Fold' : a.type === 'call' ? (a.amt === 0 ? 'Check' : 'Call') : (a.raiseNo === 1 ? 'Open ' : a.raiseNo === 2 ? '3-bet ' : a.raiseNo === 3 ? '4-bet ' : 'Raise ') + f1(a.to) }
function mass(v, h, b) { // returns [R,C,F,out] for one bin
  const w = v.w[b]
  if (v.mode === 'act') { const x = dojoSplit((b + .5) / B, v.rule, sd); return [x[0] * w, x[1] * w, x[2] * w, 1 - w] }
  if (v.mode === 'range') { const o = [0, 0, 0, 1 - w]; o[v.idx] = w; return o }
  return [0, 0, 0, 1]
}
function cellMix(v, i) { const h = H[i], o = [0, 0, 0, 0]; let n = 0; h.forEach((x, b) => { if (!x) return; const m = mass(v, h, b); for (let k = 0; k < 4; k++) o[k] += m[k] * x; n += x }); return o.map(x => x / (n || 1)) }
function bg(m) { const a = m[0] * 100, b = a + m[1] * 100, c = b + m[2] * 100; return `linear-gradient(90deg,var(--dj-r) 0 ${a}%,var(--dj-c) ${a}% ${b}%,var(--dj-f) ${b}% ${c}%,var(--dj-out) ${c}% 100%)` }
function stateWithAmounts() { // annotate hist with amounts
  const s = dojoState([]), out = []
  for (const a of line) { const i = a.seat, before = s.bet[i], L = dojoLegal(s, i); dojoApply(s, a); const h = s.hist[s.hist.length - 1]; h.to = s.bet[i]; h.amt = s.bet[i] - before; if (s.done) break }
  return s
}
function draw() {
  const s = stateWithAmounts()
  $('pot').innerHTML = `<small>Pot</small>${f1(dojoPot(s))} bb`
  $('back').disabled = !line.length; $('reset').disabled = !line.length
  const box = $('tbl'); box.querySelectorAll('.dj-seat').forEach(e => e.remove())
  for (const i of DOJO_ORDER) {
    const el = document.createElement('div'); el.className = 'dj-seat' + (s.toAct === i ? ' dj-toact' : '') + (s.folded[i] ? ' dj-folded' : '') + (focus === i ? ' dj-focus' : '')
    el.style.left = XY[i][0] + '%'; el.style.top = XY[i][1] + '%'
    const opts = Object.entries(PERS).map(([k, v]) => `<option value="${k}"${seats[i].p === k ? ' selected' : ''}>${v[0]}</option>`).join('') + (seats[i].p === 'custom' ? '<option value="custom" selected>Custom</option>' : '')
    const col = seats[i].p === 'custom' ? 'var(--accent)' : PERS[seats[i].p][4]
    el.innerHTML = `<div class="dj-hd"><b title="Edit player type"><span class="dj-dot" style="background:${col}"></span>${POS[i]}</b><select aria-label="${POS[i]} player type">${opts}</select></div><div class="dj-bet">${f1(s.bet[i])} bb in · ${f1(s.chips[i])} left</div>`
    el.querySelector('b').addEventListener('click', () => { focus = i; draw() })
    el.querySelector('select').addEventListener('change', e => { const k = e.target.value; if (PERS[k]) Object.assign(seats[i], { p: k, loose: PERS[k][2], aggr: PERS[k][3] }); focus = i; draw() })
    if (s.toAct === i) {
      const L = dojoLegal(s, i), rule = dojoRule(s, i, per(i)), acts = document.createElement('div'); acts.className = 'dj-acts'
      const add = (cls, txt, a) => { const b = document.createElement('button'); b.className = cls; b.textContent = txt; b.addEventListener('click', () => { line.push(a); selCell = null; draw() }); acts.appendChild(b) }
      if (!L.canCheck) add('dj-f', 'Fold', { seat: i, type: 'fold' })
      add('dj-c', L.canCheck ? 'Check' : 'Call ' + f1(L.toCall), { seat: i, type: 'call' })
      if (L.canRaise) add('dj-r', (rule.allin ? 'All-in ' + f1(s.bet[i] + s.chips[i]) : 'Raise ' + f1(L.maxTo)), { seat: i, type: 'raise', allin: !!rule.allin })
      el.appendChild(acts)
    } else {
      const k = [...s.hist].map((a, j) => [a, j]).filter(x => x[0].seat === i).pop()
      if (k) { const [a, j] = k, c = document.createElement('button'); c.className = 'dj-chip ' + (a.type === 'raise' ? 'dj-r' : a.type === 'call' ? 'dj-c' : 'dj-f'); c.textContent = lab(a, s); c.title = 'Go back to this decision'; c.addEventListener('click', () => { line = line.slice(0, j); draw() }); el.appendChild(c) }
      else if (!s.done) { const c = document.createElement('span'); c.className = 'dj-chip dj-wait'; c.textContent = s.folded[i] ? '' : 'Waiting'; el.appendChild(c) }
    }
    box.appendChild(el)
  }
  drawPanel()
  const g = $('grid'); g.innerHTML = ''
  for (const i of DOJO_ORDER) {
    const v = view(i, s), mix = H.map((_, c) => cellMix(v, c))
    const totv = [0, 0, 0, 0]; mix.forEach((m, c) => m.forEach((x, k) => totv[k] += x * cellN[c] / tot))
    const el = document.createElement('div'); el.className = 'dj-m' + (s.toAct === i ? ' dj-toact' : '')
    const col = seats[i].p === 'custom' ? 'var(--accent)' : PERS[seats[i].p][4]
    const seg = (k, cls) => `<span style="background:var(--dj-${cls});width:${totv[k] * 100}%">${totv[k] > .05 ? pc(totv[k]) + '%' : ''}</span>`
    el.innerHTML = `<header><b><span class="dj-dot" style="background:${col}"></span>${POS[i]}</b><small></small></header><div class="dj-bar">${seg(0, 'r')}${seg(1, 'c')}${seg(2, 'f')}</div><div class="dj-mx"></div>`
    el.querySelector('small').textContent = v.label
    const mx = el.querySelector('.dj-mx')
    mx.innerHTML = mix.map((m, c) => `<div data-c="${c}" class="${Math.floor(c / 13) === c % 13 ? 'd' : ''}${selCell && selCell[0] === i && selCell[1] === c ? ' sel' : ''}" style="background:${bg(m)}${m[3] > .6 ? ';color:var(--ink-subtle)' : ''}" title="${name(c)}">${name(c)}</div>`).join('')
    mx.addEventListener('click', e => { const t = e.target.closest('[data-c]'); if (!t) return; const c = +t.dataset.c, m = mix[c]; selCell = [i, c]
      $('info').textContent = `${POS[i]} · ${name(c)} (${kind(c)}, ${(cellN[c] / tot * 100).toFixed(2)}% of hands)` + (v.mode === 'none' ? '' : `: raise ${pc(m[0])}%, call ${pc(m[1])}%, fold ${pc(m[2])}%, not in range ${pc(m[3])}%`); draw() })
    g.appendChild(el)
  }
}
function drawPanel() {
  const p = $('panel'), st = seats[focus], nm = st.p === 'custom' ? 'Custom' : PERS[st.p][0] + ' · ' + PERS[st.p][1]
  p.innerHTML = `<strong>${POS[focus]} · ${nm}</strong><label>Loose <input type="range" min="-0.1" max="0.15" step="0.01" value="${st.loose}" data-k="loose"><output>${st.loose.toFixed(2)}</output></label><label>Aggression <input type="range" min="0" max="1" step="0.05" value="${st.aggr}" data-k="aggr"><output>${st.aggr.toFixed(2)}</output></label>`
  p.querySelectorAll('input').forEach(inp => inp.addEventListener('change', e => { st[e.target.dataset.k] = +e.target.value; st.p = 'custom'; draw() }))
}
const mode = $('mode')
const setMode = v => { sd = +v; mode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === sd)) }
mode.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { setMode(b.dataset.v); draw() } })
$('back').addEventListener('click', () => { line.pop(); draw() })
$('reset').addEventListener('click', () => { line = []; draw() })
setMode(0.03); draw()
}
