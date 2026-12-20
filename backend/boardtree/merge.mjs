import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
const dir = process.argv[2]
const flops = readdirSync(dir).filter(f => /^meta-\d+\.json$/.test(f)).flatMap(f => JSON.parse(readFileSync(`${dir}/${f}`))).sort((a, b) => a.i - b.i)
if (flops.length !== 1755 || flops.reduce((s, f) => s + f.weight, 0) !== 22100) throw new Error('incomplete: ' + flops.length)
const bytes = flops.reduce((s, f) => s + f.bytes, 0)
writeFileSync(`${dir}/index.json`, JSON.stringify({ format: 'KBT1', version: 1, game: 'PLO (4 cards, exactly 2 + 3)', builtAt: new Date().toISOString(),
  canonicalFlops: flops.length, rawFlops: 22100, runoutsPerFlop: 1176, pairs: 1326, bytes, flops }, null, 1))
console.log(flops.length, (bytes / 1e6).toFixed(1) + ' MB')
