// node build.mjs <outDir> <worker> <nWorkers>
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { buildTree } from './tree.mjs'
import { allCanonical } from './canon.mjs'
import { encode } from './format.mjs'
const [out, w, nw] = [process.argv[2], +process.argv[3], +process.argv[4]]
const F = allCanonical(); mkdirSync(out + '/flops', { recursive: true })
const R = '23456789TJQKA', S = 'shdc', name = cs => cs.map(c => R[c >> 2] + S[c & 3]).join('')
const meta = []
for (let i = w; i < F.length; i += nw) {
  const f = F[i], file = `flops/${name(f.canon)}.kbt.zst`
  const z = encode(buildTree(f.canon)); writeFileSync(out + '/' + file, z)
  meta.push({ i, flop: name(f.canon), cards: f.canon, weight: f.n, file, bytes: z.length, sha256: createHash('sha256').update(z).digest('hex') })
  if (meta.length % 25 === 0) console.log(w, meta.length, new Date().toISOString())
}
writeFileSync(`${out}/meta-${w}.json`, JSON.stringify(meta))
console.log('done', w)
