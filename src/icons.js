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
import n0 from "lucide-static/icons/circle-dot.svg"
import n1 from "lucide-static/icons/brain.svg"
import n2 from "lucide-static/icons/toy-brick.svg"
import n3 from "lucide-static/icons/target.svg"
import n4 from "lucide-static/icons/grid-3x3.svg"
import n5 from "lucide-static/icons/lock.svg"
import n6 from "lucide-static/icons/pencil.svg"
import n7 from "lucide-static/icons/map.svg"
import n8 from "lucide-static/icons/music.svg"
import n9 from "lucide-static/icons/volleyball.svg"
import n10 from "lucide-static/icons/scale.svg"
import n11 from "lucide-static/icons/joystick.svg"
import n12 from "lucide-static/icons/car.svg"
import n13 from "lucide-static/icons/arrow-left.svg"
import n99 from "lucide-static/icons/loader-pinwheel.svg"
import n98 from "lucide-static/icons/bomb.svg"
import n97 from "lucide-static/icons/rocket.svg"
import n96 from "./icons/domino.svg"
import n94 from "lucide-static/icons/chess-bishop.svg"
import n93 from "lucide-static/icons/drama.svg"
const I = {"drama": n93, "chess-bishop": n94, "domino": n96, "rocket": n97, "bomb": n98, "loader-pinwheel": n99, "circle-dot": n0, "brain": n1, "toy-brick": n2, "target": n3, "grid-3x3": n4, "lock": n5, "pencil": n6, "map": n7, "music": n8, "volleyball": n9, "scale": n10, "joystick": n11, "car": n12, "arrow-left": n13, "dice-1": i0, "dice-2": i1, "dice-3": i2, "dice-4": i3, "dice-5": i4, "dice-6": i5, "hand": i6, "house": i7, "chess-knight": i8, "dices": i9, "spade": i10, "circle": i11, "rotate-ccw": i12, "undo-2": i13, "crown": i14, "flag": i15}
// Иконите са Lucide (ISC), както е в дизайн системата.
export function icon(name, cls = "kd-ico") {
  return (I[name] || "").replace(/<!--[\s\S]*?-->/g, "").replace("<svg", `<svg class="${cls}" aria-hidden="true"`).trim()
}
export function fillIcons(root = document) {
  root.querySelectorAll("[data-i]:not([data-i-done])").forEach(e => { e.dataset.iDone = "1"; e.insertAdjacentHTML("afterbegin", icon(e.dataset.i)) })
}
