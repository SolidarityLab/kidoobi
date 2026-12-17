import i0 from "lucide-static/icons/dice-1.svg"
import i1 from "lucide-static/icons/dice-2.svg"
import i2 from "lucide-static/icons/dice-3.svg"
import i3 from "lucide-static/icons/dice-4.svg"
import i4 from "lucide-static/icons/dice-5.svg"
import i5 from "lucide-static/icons/dice-6.svg"
import i6 from "lucide-static/icons/hand.svg"
import i7 from "lucide-static/icons/house.svg"
import i8 from "lucide-static/icons/chess-knight.svg"
import i9 from "lucide-static/icons/dices.svg"
import i10 from "lucide-static/icons/spade.svg"
import i11 from "lucide-static/icons/circle.svg"
import i12 from "lucide-static/icons/rotate-ccw.svg"
import i13 from "lucide-static/icons/undo-2.svg"
import i14 from "lucide-static/icons/crown.svg"
import i15 from "lucide-static/icons/flag.svg"
const I = {"dice-1": i0, "dice-2": i1, "dice-3": i2, "dice-4": i3, "dice-5": i4, "dice-6": i5, "hand": i6, "house": i7, "chess-knight": i8, "dices": i9, "spade": i10, "circle": i11, "rotate-ccw": i12, "undo-2": i13, "crown": i14, "flag": i15}
// Иконите са Lucide (ISC), както е в дизайн системата.
export function icon(name, cls = "kd-ico") {
  return (I[name] || "").replace(/<!--[\s\S]*?-->/g, "").replace("<svg", `<svg class="${cls}" aria-hidden="true"`).trim()
}
export function fillIcons(root = document) {
  root.querySelectorAll("[data-i]:not([data-i-done])").forEach(e => { e.dataset.iDone = "1"; e.insertAdjacentHTML("afterbegin", icon(e.dataset.i)) })
}
