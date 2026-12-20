// KBT1 — Kidoobi board tree file (one per canonical flop), zstd-compressed.
// Layout (little-endian, after decompression):
//   "KBT1" | flop[3] u8 | nRuns u16 | nPairs u16 | maxRank u8 | pad u8
//   runs:   nRuns × (turn u8, river u8)            — ascending, cards not on the flop
//   rank:   nRuns × nPairs u8                      — 0 = nuts among all 2-card pairs on that runout, 255 = pair blocked by the board
//   values: per runout: count u8, then count × u32 — the distinct 5-card values (eval5+1), best first; rank k ↔ values[k]
import zlib from 'node:zlib'
export const NP = 1326
export const PAIRS = []; export const PIDX = new Int16Array(52 * 52).fill(-1)
for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) { PIDX[a * 52 + b] = PIDX[b * 52 + a] = PAIRS.length; PAIRS.push([a, b]) }

export function encode(T) {
  const nR = T.runs.length
  const rank = new Uint8Array(nR * NP); let maxRank = 0
  const vals = []
  for (let r = 0; r < nR; r++) {
    const base = r * NP, uniq = new Map()
    for (let p = 0; p < NP; p++) {
      const v = T.val[base + p]
      if (!v) { rank[base + p] = 255; continue }
      const k = T.rank[base + p]; if (k > 254) throw new Error('rank overflow ' + k)
      rank[base + p] = k; if (k > maxRank) maxRank = k; uniq.set(k, v)
    }
    const n = uniq.size, arr = new Uint32Array(n); for (const [k, v] of uniq) arr[k] = v
    vals.push(arr)
  }
  const vbytes = vals.reduce((s, a) => s + 1 + 4 * a.length, 0)
  const buf = Buffer.alloc(13 + nR * 2 + rank.length + vbytes)
  let o = 0; buf.write('KBT1', 0); o = 4
  for (const c of T.flop) buf[o++] = c
  buf.writeUInt16LE(nR, o); o += 2; buf.writeUInt16LE(NP, o); o += 2; buf[o++] = maxRank; buf[o++] = 0
  for (const [t, rv] of T.runs) { buf[o++] = t; buf[o++] = rv }
  buf.set(rank, o); o += rank.length
  for (const a of vals) { buf[o++] = a.length; for (const v of a) { buf.writeUInt32LE(v, o); o += 4 } }
  return zlib.zstdCompressSync(buf, { params: { [zlib.constants.ZSTD_c_compressionLevel]: 19 } })
}

export function decode(z) {
  const buf = zlib.zstdDecompressSync(z)
  if (buf.toString('latin1', 0, 4) !== 'KBT1') throw new Error('bad magic')
  let o = 4; const flop = [buf[o++], buf[o++], buf[o++]]
  const nR = buf.readUInt16LE(o); o += 2; const np = buf.readUInt16LE(o); o += 2; const maxRank = buf[o++]; o++
  const runs = []; const runIdx = new Int16Array(52 * 52).fill(-1)
  for (let r = 0; r < nR; r++) { const t = buf[o++], rv = buf[o++]; runs.push([t, rv]); runIdx[t * 52 + rv] = runIdx[rv * 52 + t] = r }
  const rank = new Uint8Array(buf.buffer, buf.byteOffset + o, nR * np); o += nR * np
  const values = []
  for (let r = 0; r < nR; r++) { const n = buf[o++]; const a = new Uint32Array(n); for (let k = 0; k < n; k++) { a[k] = buf.readUInt32LE(o); o += 4 } values.push(a) }
  return { flop, runs, runIdx, rank, values, maxRank }
}
