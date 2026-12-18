// Generates dist/cards/*.svg: four-colour deck, letters-only courts (cards-lite, MIT).
const C = require('cards-lite'), fs = require('fs'), path = require('path')
const out = path.join(__dirname, '..', 'dist', 'cards')
fs.mkdirSync(out, { recursive: true })
const R = { A: 'a', K: 'k', Q: 'q', J: 'j', 10: '10', 9: '9', 8: '8', 7: '7', 6: '6', 5: '5', 4: '4', 3: '3', 2: '2' }
for (const s of 'SHDC') for (const r in R) {
  let svg = C.card({ card: r + s, seed: 7, jitter: 0, emblem: false })
  if (!/^<svg[^>]*xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')
  fs.writeFileSync(path.join(out, s + R[r] + '.svg'), svg)
}
