// Story Dice: roll nine picture dice and tell a story that uses all of them. Take turns, or play the roles of the pictures. Icons: Lucide (ISC).
import s0 from "lucide-static/icons/anchor.svg"
import s1 from "lucide-static/icons/apple.svg"
import s2 from "lucide-static/icons/bird.svg"
import s3 from "lucide-static/icons/book.svg"
import s4 from "lucide-static/icons/bug.svg"
import s5 from "lucide-static/icons/cake.svg"
import s6 from "lucide-static/icons/camera.svg"
import s7 from "lucide-static/icons/castle.svg"
import s8 from "lucide-static/icons/cat.svg"
import s9 from "lucide-static/icons/cloud.svg"
import s10 from "lucide-static/icons/crown.svg"
import s11 from "lucide-static/icons/dog.svg"
import s12 from "lucide-static/icons/feather.svg"
import s13 from "lucide-static/icons/fish.svg"
import s14 from "lucide-static/icons/flame.svg"
import s15 from "lucide-static/icons/flower.svg"
import s16 from "lucide-static/icons/gem.svg"
import s17 from "lucide-static/icons/ghost.svg"
import s18 from "lucide-static/icons/gift.svg"
import s19 from "lucide-static/icons/globe.svg"
import s20 from "lucide-static/icons/heart.svg"
import s21 from "lucide-static/icons/key.svg"
import s22 from "lucide-static/icons/mountain.svg"
import s23 from "lucide-static/icons/plane.svg"
import s24 from "lucide-static/icons/ship.svg"
import s25 from "lucide-static/icons/snowflake.svg"
import s26 from "lucide-static/icons/star.svg"
import s27 from "lucide-static/icons/sun.svg"
import s28 from "lucide-static/icons/tent.svg"
import s29 from "lucide-static/icons/train-front.svg"
import s30 from "lucide-static/icons/tree-pine.svg"
import s31 from "lucide-static/icons/umbrella.svg"
import s32 from "lucide-static/icons/zap.svg"
import s33 from "lucide-static/icons/clock.svg"
import s34 from "lucide-static/icons/compass.svg"
import s35 from "lucide-static/icons/footprints.svg"
import s36 from "lucide-static/icons/glasses.svg"
import s37 from "lucide-static/icons/hourglass.svg"
import s38 from "lucide-static/icons/shell.svg"
import s39 from "lucide-static/icons/sword.svg"
import s40 from "lucide-static/icons/wand-sparkles.svg"
import s41 from "lucide-static/icons/bike.svg"
import s42 from "lucide-static/icons/car.svg"
const ICONS = [["anchor", s0], ["apple", s1], ["bird", s2], ["book", s3], ["bug", s4], ["cake", s5], ["camera", s6], ["castle", s7], ["cat", s8], ["cloud", s9], ["crown", s10], ["dog", s11], ["feather", s12], ["fish", s13], ["flame", s14], ["flower", s15], ["gem", s16], ["ghost", s17], ["gift", s18], ["globe", s19], ["heart", s20], ["key", s21], ["mountain", s22], ["plane", s23], ["ship", s24], ["snowflake", s25], ["star", s26], ["sun", s27], ["tent", s28], ["train-front", s29], ["tree-pine", s30], ["umbrella", s31], ["zap", s32], ["clock", s33], ["compass", s34], ["footprints", s35], ["glasses", s36], ["hourglass", s37], ["shell", s38], ["sword", s39], ["wand-sparkles", s40], ["bike", s41], ["car", s42]]
const svg = s => s.replace(/<!--[\s\S]*?-->/g, "").replace("<svg", '<svg class="sd-ico" aria-hidden="true"')
export function mountStoryDice(root) {
  root.innerHTML = `
    <div class="play">
      <div class="kd-panel sd-board"><div class="sd-dice">${Array.from({ length: 9 }, (_, i) => `<div class="sd-die" data-n="${i}"></div>`).join("")}</div></div>
      <aside class="kd-panel panel">
        <p class="status sd-status">Roll and tell a story</p>
        <label class="kd-field">Dice<select class="kd-select sd-n"><option value="3">3</option><option value="6">6</option><option value="9" selected>9</option></select></label>
        <div class="btns"><button class="kd-btn kd-btn-primary sd-roll" data-i="dices">Roll</button></div>
        <p class="kd-subtle">Start with “Once upon a time…” and use every picture. Tap a die to reroll just that one.</p>
      </aside>
    </div>`
  const $ = s => root.querySelector(s), dice = [...root.querySelectorAll(".sd-die")]
  const pick = used => { let x; do x = ICONS[Math.floor(Math.random() * ICONS.length)]; while (used.includes(x[0])); return x }
  function roll() {
    const n = +$(".sd-n").value, used = []
    dice.forEach((d, i) => { d.hidden = i >= n; if (i < n) { const [name, s] = pick(used); used.push(name); d.innerHTML = svg(s); d.title = name; d.classList.remove("spin"); void d.offsetWidth; d.classList.add("spin") } })
    $(".sd-status").textContent = "Tell your story"
  }
  dice.forEach(d => d.addEventListener("click", () => { const used = dice.filter(x => !x.hidden).map(x => x.title); const [name, s] = pick(used); d.innerHTML = svg(s); d.title = name; d.classList.remove("spin"); void d.offsetWidth; d.classList.add("spin") }))
  $(".sd-roll").onclick = roll; $(".sd-n").onchange = roll
  roll()
}
