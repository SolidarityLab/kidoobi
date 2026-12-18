// The Lighthouse: a short branching story. Read, choose, find one of the endings. Own story and code.
import { store } from "./kit.js"
const S = {
  start: ["A storm pushes your small boat onto a rocky island. Above the cliffs, a lighthouse stands dark. Night is coming.", [["Climb the cliff path", "path"], ["Search the beach first", "beach"]]],
  beach: ["Among the driftwood you find a lantern with a little oil, and a rope still knotted to a broken crate.", [["Take both and climb", "path2"], ["Shelter in the cave nearby", "cave"]]],
  cave: ["The cave is dry. Carved into the wall: a map of the island with an X behind the lighthouse and the words “the key sleeps with the bell”.", [["Go to the lighthouse", "door"], ["Wait out the storm here", "wait"]]],
  wait: ["You fall asleep to the sound of rain. At dawn a fishing boat passes, but nobody sees you in the cave. You are safe, but still stranded.", null, "Stranded"],
  path: ["The path is steep and slippery. Halfway up, a gap where the rock has fallen away.", [["Jump across", "jump"], ["Go back to the beach", "beach"]]],
  jump: ["You land hard but safe. Your boots are soaked, your hands scraped. The lighthouse door is just ahead.", [["Try the door", "door"]]],
  path2: ["With the rope you lower yourself across the broken part of the path. The lighthouse door is just ahead.", [["Try the door", "door"]]],
  door: ["The heavy door is locked. A rusted bell hangs beside it, and a small garden of stones lies behind the tower.", [["Ring the bell", "bell"], ["Look in the stone garden", "garden"], ["Force the door", "force"]]],
  force: ["The wood does not move. A loose stone falls from above and you step back just in time. Better to find another way.", [["Ring the bell", "bell"], ["Look in the stone garden", "garden"]]],
  garden: ["Under the stones you find only shells and an old glove. The wind howls louder.", [["Ring the bell", "bell"]]],
  bell: ["The bell gives a cracked note, and something clinks inside it. Hanging from the clapper on a wire: an iron key.", [["Open the door", "inside"]]],
  inside: ["Stairs wind up into darkness. At the top, the great lamp sits cold, its wick dry.", [["Use the oil from your lantern", "light"], ["Search the keeper's desk", "desk"]]],
  desk: ["In the desk: a logbook, matches, and a note — “If the lamp is dark, ships will hit the reef.” Far out, you see the lights of a ship heading straight for the rocks.", [["Light the lamp with the matches", "light2"]]],
  light: ["You pour the oil and look for something to light it. Nothing. Out at sea, the lights of a ship are coming closer to the reef.", [["Search the keeper's desk", "desk"]]],
  light2: ["The flame catches. The lens turns slowly and a beam sweeps across the water. The ship changes course just in time, then turns toward the island and sends a boat for you.", null, "Keeper of the light"],
}
export function mountLighthouse(root) {
  root.innerHTML = `
    <div class="play">
      <div class="kd-panel lh-card"><p class="lh-text"></p><div class="lh-opts"></div></div>
      <aside class="kd-panel panel">
        <p class="status lh-status">The Lighthouse</p>
        <div class="plo-meta"><span>Endings found <b class="lh-e">0</b> / 2</span></div>
        <ul class="lh-found kd-subtle"></ul>
        <div class="btns"><button class="kd-btn lh-new" data-i="rotate-ccw">Start over</button></div>
      </aside>
    </div>`
  const $ = s => root.querySelector(s)
  let found = store.get("lighthouse", [])
  function go(id) {
    const [text, opts, ending] = S[id]
    $(".lh-text").textContent = text
    $(".lh-opts").innerHTML = ""
    if (opts) opts.forEach(([t, to]) => { const b = document.createElement("button"); b.className = "kd-btn lh-opt"; b.textContent = t; b.onclick = () => go(to); $(".lh-opts").append(b) })
    else {
      if (!found.includes(ending)) { found.push(ending); store.set("lighthouse", found) }
      const e = document.createElement("p"); e.className = "lh-end"; e.textContent = `Ending: ${ending}`; $(".lh-opts").append(e)
      const b = document.createElement("button"); b.className = "kd-btn kd-btn-primary"; b.textContent = "Play again"; b.onclick = () => go("start"); $(".lh-opts").append(b)
    }
    $(".lh-e").textContent = found.length; $(".lh-found").innerHTML = found.map(f => `<li>${f}</li>`).join("")
    $(".lh-status").textContent = ending ? "The end" : "The Lighthouse"
  }
  $(".lh-new").onclick = () => go("start")
  go("start")
}
