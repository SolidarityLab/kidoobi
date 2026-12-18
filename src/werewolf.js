// Werewolf: deal secret roles on one device, then run the night with a moderator script. Own code.
import { icon } from "./icons.js"
const ROLES = {
  Werewolf: { i: "moon", c: "var(--danger)", t: "Each night, choose a villager with the other werewolves." },
  Seer: { i: "eye", c: "var(--info)", t: "Each night, learn whether one player is a werewolf." },
  Doctor: { i: "shield", c: "var(--success)", t: "Each night, protect one player." },
  Villager: { i: "user", c: "var(--accent)", t: "Find the werewolves and vote them out." },
}
const NIGHT = ["Everyone, close your eyes.", "Werewolves, open your eyes and choose a victim. Close your eyes.", "Seer, open your eyes and point at a player. I show thumbs up for a werewolf. Close your eyes.", "Doctor, open your eyes and choose a player to protect. Close your eyes.", "Everyone, open your eyes. Day begins: discuss and vote."]
export function mountWerewolf(root) {
  root.innerHTML = `
    <div class="play">
      <div class="kd-panel ww-card"><div class="ww-body"></div></div>
      <aside class="kd-panel panel">
        <p class="status ww-status">Deal roles</p>
        <label class="kd-field">Players<select class="kd-select ww-n">${Array.from({ length: 12 }, (_, i) => i + 5).map(n => `<option${n === 8 ? " selected" : ""}>${n}</option>`).join("")}</select></label>
        <div class="ww-mix kd-subtle"></div>
        <div class="btns"><button class="kd-btn kd-btn-primary ww-deal" data-i="users">Deal</button><button class="kd-btn ww-night" data-i="moon" disabled>Night script</button></div>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), body = $(".ww-body")
  const mix = n => { const w = n >= 12 ? 3 : n >= 8 ? 2 : 1; return [...Array(w).fill("Werewolf"), "Seer", ...(n >= 6 ? ["Doctor"] : []), ...Array(n - w - 1 - (n >= 6 ? 1 : 0)).fill("Villager")] }
  const showMix = () => { const m = mix(+$(".ww-n").value), c = r => m.filter(x => x === r).length; $(".ww-mix").textContent = Object.keys(ROLES).filter(c).map(r => `${c(r)} ${r}${c(r) > 1 ? (r === "Werewolf" ? "s" : "s") : ""}`).join(" · ") }
  $(".ww-n").onchange = showMix; showMix()
  let deck = [], idx = 0
  function intro() { body.innerHTML = `<div class="ww-center">${icon("moon", "ww-big")}<h2>Werewolf</h2><p class="kd-subtle">Pass the device around. Each player sees only their own role.</p></div>` }
  function pass() {
    if (idx >= deck.length) { body.innerHTML = `<div class="ww-center">${icon("users", "ww-big")}<h2>All roles dealt</h2><p class="kd-subtle">Give the device to the moderator.</p></div>`; $(".ww-status").textContent = "Ready"; $(".ww-night").disabled = false; return }
    $(".ww-status").textContent = `Player ${idx + 1} of ${deck.length}`
    body.innerHTML = `<div class="ww-center"><h2>Player ${idx + 1}</h2><p class="kd-subtle">Make sure nobody else is looking.</p><button class="kd-btn kd-btn-primary ww-show" data-i="eye">Show my role</button></div>`
    body.querySelector(".ww-show").onclick = () => {
      const r = deck[idx], R = ROLES[r]
      body.innerHTML = `<div class="ww-center ww-role" style="--c:${R.c}">${icon(R.i, "ww-big")}<h2>${r}</h2><p>${R.t}</p><button class="kd-btn ww-hide">Hide and pass</button></div>`
      body.querySelector(".ww-hide").onclick = () => { idx++; pass() }
    }
  }
  $(".ww-deal").onclick = () => {
    deck = mix(+$(".ww-n").value); for (let i = deck.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [deck[i], deck[j]] = [deck[j], deck[i]] }
    idx = 0; $(".ww-night").disabled = true; pass()
  }
  $(".ww-night").onclick = () => {
    let s = 0
    const show = () => {
      body.innerHTML = `<div class="ww-center">${icon(s < NIGHT.length - 1 ? "moon" : "users", "ww-big")}<p class="kd-subtle">Step ${s + 1} of ${NIGHT.length}</p><h2 class="ww-line">${NIGHT[s]}</h2><div class="btns"><button class="kd-btn ww-prev" ${s ? "" : "disabled"}>Back</button><button class="kd-btn kd-btn-primary ww-next">${s < NIGHT.length - 1 ? "Next" : "New night"}</button></div></div>`
      body.querySelector(".ww-prev").onclick = () => { s--; show() }
      body.querySelector(".ww-next").onclick = () => { s = (s + 1) % NIGHT.length; show() }
    }
    $(".ww-status").textContent = "Night"; show()
  }
  intro()
}
