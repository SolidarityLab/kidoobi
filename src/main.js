import { mountChess } from "./chess.js"
import { mountGo } from "./go.js"
import { mountBackgammon } from "./backgammon.js"
import { mountSolitaire } from "./solitaire.js"
import { mountTicTacToe } from "./tictactoe.js"
import { mountPLO } from "./plo.js"
import { mountChessPuzzles } from "./chesspuzzles.js"
import { mountPuzzles } from "./sgtpuzzles.js"
import { mountQuiz } from "./quiz.js"
import { mountLudo } from "./ludo.js"
import { mountRacer } from "./racer.js"
import { mountSnake } from "./snake.js"
import { mountPong } from "./pong.js"
import { mountAim } from "./aim.js"
import { mountBlockPuzzle } from "./blockpuzzle.js"
import { mountEcho } from "./echo.js"
import { mountCharades } from "./charades.js"
import { mountWerewolf } from "./werewolf.js"
import { mountMaze } from "./maze.js"
import { mountYacht } from "./yacht.js"
import { mountFourInRow } from "./fourinrow.js"
import { mountCapitals } from "./capitals.js"
import { mountWhack } from "./whack.js"
import { mount2048 } from "./g2048.js"
import { mountSketch } from "./sketch.js"
import { mountPenalty } from "./penalty.js"
import { mountDragRace } from "./dragrace.js"
import { mountBricks } from "./bricks.js"
import { mountOddOne } from "./oddone.js"
import { mountPiano } from "./piano.js"
import { mountTreasure } from "./treasure.js"
import { mountPig } from "./pig.js"
import { mountFreeCell } from "./freecell.js"
import { mountSnakesLadders } from "./snakesladders.js"
import { mountMathSprint } from "./mathsprint.js"
import { mountDarts } from "./darts.js"
import { mountFalling } from "./falling.js"
import { mountHotPotato } from "./hotpotato.js"
import { mountHoops } from "./hoops.js"
import { mountSlotRacer } from "./slotracer.js"
import { mountMeteors } from "./meteors.js"
import { mountWhoAmI } from "./whoami.js"
import { mountCheckers } from "./checkers.js"
import { mountDrums } from "./drums.js"
import { mountDungeon } from "./dungeon.js"
import { mountShipCaptain } from "./shipcaptain.js"
import { mountCrazyEights } from "./crazyeights.js"
import { mountReversi } from "./reversi.js"
import { mountAnagrams } from "./anagrams.js"
import { mountCodebreaker } from "./codebreaker.js"
import { mountBalloons } from "./balloons.js"
import { mountStack } from "./stack.js"
import { mountReaction } from "./reaction.js"
import { mountMiniGolf } from "./minigolf.js"
import { mountHighway } from "./highway.js"
import { mountRunner } from "./runner.js"
import { mountStoryDice } from "./storydice.js"
import { mountPegs } from "./pegs.js"
import { mountEarTrainer } from "./eartrainer.js"
import { mountLighthouse } from "./lighthouse.js"
import { mountPLODojo } from "./plodojo.js"
import { fillIcons, icon } from "./icons.js"
import { SECTIONS, FRESH } from "./sections.js"

{
  const games = { chess: mountChess, go: mountGo, backgammon: mountBackgammon, solitaire: mountSolitaire, tictactoe: mountTicTacToe, plo: mountPLO, chesspuzzles: mountChessPuzzles, puzzles: mountPuzzles, trivia: mountQuiz, ludo: mountLudo, racer: mountRacer, snake: mountSnake, pong: mountPong, aim: mountAim, blockpuzzle: mountBlockPuzzle, echo: mountEcho, charades: mountCharades, werewolf: mountWerewolf, maze: mountMaze, "yacht": mountYacht, "fourinrow": mountFourInRow, "capitals": mountCapitals, "whack": mountWhack, "2048": mount2048, "sketch": mountSketch, "penalty": mountPenalty, "dragrace": mountDragRace, "bricks": mountBricks, "oddone": mountOddOne, "piano": mountPiano, "treasure": mountTreasure, "pig": mountPig, "freecell": mountFreeCell, "snakesladders": mountSnakesLadders, "mathsprint": mountMathSprint, "darts": mountDarts, "falling": mountFalling, "hotpotato": mountHotPotato, "hoops": mountHoops, "slotracer": mountSlotRacer, "meteors": mountMeteors, "whoami": mountWhoAmI, "checkers": mountCheckers, "drums": mountDrums, "dungeon": mountDungeon, "shipcaptain": mountShipCaptain, "crazyeights": mountCrazyEights, "reversi": mountReversi, "anagrams": mountAnagrams, "codebreaker": mountCodebreaker, "balloons": mountBalloons, "stack": mountStack, "reaction": mountReaction, "minigolf": mountMiniGolf, "highway": mountHighway, "runner": mountRunner, "storydice": mountStoryDice, "pegs": mountPegs, "eartrainer": mountEarTrainer, "lighthouse": mountLighthouse, "plodojo": mountPLODojo }
  const byId = Object.fromEntries(SECTIONS.filter(Boolean).map(s => [s.id, s]))
  const mounted = {}
  const matrix = document.querySelector(".matrix")
  matrix.innerHTML = SECTIONS.map(s => s
    ? `<a class="cell${s.games.length ? "" : " empty"}" href="#${s.id}">${s.games.length ? `<b class="count" aria-label="${s.games.length} games">${s.games.length}</b>` : ""}${FRESH.includes(s.id) ? `<i class="fresh" aria-label="New"></i>` : ""}${icon(s.icon, "cell-ico")}<span>${s.name.replace("&", "&amp;")}</span></a>`
    : `<div class="cell locked" role="img" aria-label="No bets" title="No bets">${icon("lock", "cell-ico")}</div>`).join("")
  const pool = document.getElementById("game-tiles")
  const sec = document.querySelector('[data-view="section"]')
  function showSection(s) {
    sec.querySelector("h1").textContent = s.name
    const list = sec.querySelector(".tiles")
    list.querySelectorAll("[data-game]").forEach(t => pool.append(t))
    s.games.forEach(g => list.append(pool.querySelector(`[data-game="${g}"]`)))
    sec.querySelector(".soon").hidden = s.games.length > 0
  }
  function route() {
    const id = location.hash.slice(1)
    const view = games[id] ? id : byId[id] ? "section" : "home"
    if (view === "section") showSection(byId[id])
    document.querySelectorAll("[data-view]").forEach(v => { v.hidden = v.dataset.view !== view })
    if (games[view] && !mounted[view]) {
      mounted[view] = true
      try { games[view](document.querySelector(`[data-view="${view}"] .game`)) }
      catch (e) { document.querySelector(`[data-view="${view}"] .game`).textContent = "Failed to load: " + e.message }
    }
    window.scrollTo(0, 0)
  }
  fillIcons()
  new MutationObserver(() => fillIcons()).observe(document.body, { childList: true, subtree: true })
  addEventListener("hashchange", route)
  route()
}
