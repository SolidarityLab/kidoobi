import { mountChess } from "./chess.js"
import { mountGo } from "./go.js"
import { mountBackgammon } from "./backgammon.js"
import { mountSolitaire } from "./solitaire.js"
import { fillIcons } from "./icons.js"

{
  const games = { chess: mountChess, go: mountGo, backgammon: mountBackgammon, cards: mountSolitaire }
  const mounted = {}
  function route() {
    const id = location.hash.slice(1)
    const view = games[id] ? id : "home"
    document.querySelectorAll("[data-view]").forEach(v => { v.hidden = v.dataset.view !== view })
    document.querySelectorAll("nav a").forEach(a => a.setAttribute("aria-current", a.getAttribute("href") === "#" + view ? "page" : "false"))
    if (games[view] && !mounted[view]) {
      mounted[view] = true
      try { games[view](document.querySelector(`[data-view="${view}"] .game`)) }
      catch (e) { document.querySelector(`[data-view="${view}"] .game`).textContent = "Failed to load: " + e.message }
    }
    if (view !== "home") window.scrollTo(0, 0)
  }
  fillIcons()
  new MutationObserver(() => fillIcons()).observe(document.body, { childList: true, subtree: true })
  addEventListener("hashchange", route)
  route()
}
