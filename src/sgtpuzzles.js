// Logic puzzles from Simon Tatham's Portable Puzzle Collection (MIT), run as js/wasm inside our own page shell (puzzles/play.html).
const LIST = [
  ["mines", "Mines"], ["solo", "Sudoku"], ["net", "Net"], ["bridges", "Bridges"], ["loopy", "Loopy"], ["lightup", "Light Up"],
  ["keen", "Keen"], ["towers", "Towers"], ["pattern", "Pattern"], ["tents", "Tents"], ["signpost", "Signpost"], ["untangle", "Untangle"], ["fifteen", "Fifteen"],
]

export function mountPuzzles(root) {
  root.innerHTML = `
    <div class="pz">
      <div class="pz-tabs" role="tablist">${LIST.map(([id, n]) => `<button class="kd-btn" role="tab" data-p="${id}">${n}</button>`).join("")}</div>
      <iframe class="pz-frame" title="Puzzle" loading="lazy"></iframe>
      <p class="kd-subtle pz-credit">Puzzles by Simon Tatham and contributors (MIT)</p>
    </div>`
  const frame = root.querySelector(".pz-frame")
  function open(id) {
    root.querySelectorAll(".pz-tabs button").forEach(b => b.classList.toggle("on", b.dataset.p === id))
    frame.src = `puzzles/play.html?p=${id}`
    try { localStorage.setItem("kidoobi-puzzle", id) } catch {}
  }
  root.querySelectorAll(".pz-tabs button").forEach(b => { b.onclick = () => open(b.dataset.p) })
  let last = "mines"
  try { last = localStorage.getItem("kidoobi-puzzle") || last } catch {}
  open(LIST.some(([id]) => id === last) ? last : "mines")
}
