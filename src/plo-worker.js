// Ботът мисли в отделна нишка, за да не замръзва екранът (както при шаха).
import { PLO } from "./plo-engine.js"
onmessage = e => {
  const { id, s } = e.data
  postMessage({ id, action: PLO.botDecide(s) })
}
