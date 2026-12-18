// Quiz: rounds of 10 multiple-choice questions. Questions from the Open Trivia Database (CC BY-SA 4.0), kept as a separate data file.
export function mountQuiz(root) {
  root.innerHTML = `
    <div class="play qz-play">
      <div class="qz-card kd-panel">
        <div class="qz-top"><span class="kd-badge" id="qz-cat">–</span><span class="kd-badge" id="qz-dif">–</span><span class="qz-n" id="qz-n"></span></div>
        <h2 class="qz-q" id="qz-q">Loading…</h2>
        <div class="qz-answers" id="qz-a"></div>
        <div class="qz-end" id="qz-end" hidden><p class="status" id="qz-res"></p><button class="kd-btn kd-btn-primary" id="qz-again">Play again</button></div>
      </div>
      <aside class="kd-panel panel">
        <p class="status" id="qz-status">Round of 10</p>
        <div class="plo-meta"><span>Score <b id="qz-score">0</b></span><span>Best <b id="qz-best">0</b></span></div>
        <label class="kd-field">Category<select class="kd-select" id="qz-c"><option value="">All</option></select></label>
        <label class="kd-field">Difficulty<select class="kd-select" id="qz-d"><option value="">Any</option><option>easy</option><option>medium</option><option>hard</option></select></label>
        <div class="btns"><button class="kd-btn kd-btn-primary" id="qz-new">New round</button></div>
        <p class="kd-subtle qz-credit">Questions: <a href="https://opentdb.com/" target="_blank" rel="noopener">Open Trivia Database</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a></p>
      </aside>
    </div>`
  const $ = id => root.querySelector("#qz-" + id)
  const esc = s => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]] } return a }
  let all = [], round = [], i = 0, score = 0, locked = false, best = 0
  try { best = +localStorage.getItem("kidoobi-quiz-best") || 0 } catch {}
  $("best").textContent = best

  function newRound() {
    const c = $("c").value, d = $("d").value
    const pool = all.filter(q => (!c || q.c === c) && (!d || q.d === d))
    round = shuffle(pool.slice()).slice(0, 10); i = 0; score = 0
    $("end").hidden = true; $("score").textContent = 0
    if (!round.length) { $("q").textContent = "No questions for this choice"; $("a").innerHTML = ""; return }
    show()
  }
  function show() {
    const q = round[i]; locked = false
    $("n").textContent = `${i + 1} / ${round.length}`
    $("cat").textContent = q.c.replace(/^(Entertainment|Science): /, ""); $("dif").textContent = q.d
    $("q").textContent = q.q
    $("a").innerHTML = shuffle([q.a, ...q.w]).map(t => `<button class="kd-btn qz-opt">${esc(t)}</button>`).join("")
    $("a").querySelectorAll("button").forEach(b => { b.onclick = () => pick(b) })
    $("status").textContent = "Pick an answer"
  }
  function pick(b) {
    if (locked) return
    locked = true
    const q = round[i], right = b.textContent === q.a
    if (right) score++
    $("score").textContent = score
    $("a").querySelectorAll("button").forEach(x => { x.disabled = true; if (x.textContent === q.a) x.classList.add("ok") })
    if (!right) b.classList.add("bad")
    $("status").textContent = right ? "Correct" : "Wrong"
    setTimeout(() => { i++; i < round.length ? show() : end() }, right ? 900 : 1600)
  }
  function end() {
    $("q").textContent = ""; $("a").innerHTML = ""; $("n").textContent = ""
    $("res").textContent = `${score} / ${round.length}`
    $("end").hidden = false; $("status").textContent = "Round over"
    if (score > best) { best = score; $("best").textContent = best; try { localStorage.setItem("kidoobi-quiz-best", best) } catch {} }
  }
  $("new").onclick = newRound; $("again").onclick = newRound
  $("c").onchange = newRound; $("d").onchange = newRound
  fetch("data/quiz.json").then(r => r.json()).then(d => {
    all = d.questions
    const cats = [...new Set(all.map(q => q.c))].sort()
    $("c").innerHTML += cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")
    newRound()
  }).catch(() => { $("q").textContent = "Could not load questions" })
}
