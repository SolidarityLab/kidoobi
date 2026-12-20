// kidoobi backend API (no dependencies). Serves the board-tree DB under /api/.
import http from 'node:http'
import { createReadStream } from 'node:fs'
import { join } from 'node:path'
import { BoardTreeDB, parseCards, cardName } from './boardtree/lib.mjs'
import { canonical } from './boardtree/canon.mjs'

const DIR = process.env.BOARDTREE_DIR || '/data/boardtrees', PORT = +(process.env.PORT || 8080)
const db = new BoardTreeDB(DIR, +(process.env.CACHE_TREES || 96))
const send = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': code === 200 ? 'public, max-age=86400' : 'no-store' }); res.end(JSON.stringify(obj)) }
const flopOf = q => { const f = parseCards(q.get('flop') || ''); if (f.length !== 3 || new Set(f).size !== 3) throw new Error('flop must be 3 cards, e.g. AsKd7h'); return f }
const handOf = s => { const h = parseCards(s); if (h.length !== 4) throw new Error('a hand is 4 cards, e.g. AhKhQs2d'); return h }

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), q = u.searchParams, p = u.pathname.replace(/^\/api/, '')
  try {
    if (p === '/health') return send(res, 200, { ok: true, trees: db.index.canonicalFlops, cached: db.cache.size })
    if (p === '/boardtree') { const { flops, ...meta } = db.index; return send(res, 200, meta) }
    if (p === '/boardtree/canonical') { const f = flopOf(q), { canon } = canonical(f); return send(res, 200, { flop: f.map(cardName).join(''), canonical: canon.map(cardName).join(''), entry: db.byName.get(canon.map(cardName).join('')) }) }
    if (p === '/boardtree/equity') {
      const f = flopOf(q), hands = (q.get('hands') || '').split(',').filter(Boolean).map(handOf), turn = q.get('turn') ? parseCards(q.get('turn'))[0] : null
      const all = [...f, ...hands.flat(), ...(turn == null ? [] : [turn])]; if (hands.length < 2 || hands.length > 6 || new Set(all).size !== all.length) throw new Error('2-6 hands, no repeated cards')
      return send(res, 200, db.equity(f, hands, turn))
    }
    if (p === '/boardtree/fan') { const f = flopOf(q), h = handOf(q.get('hand') || ''); if (new Set([...f, ...h]).size !== 7) throw new Error('repeated card'); return send(res, 200, db.fan(f, h)) }
    const m = p.match(/^\/boardtree\/raw\/([2-9TJQKA][shdc]){3}$/) && p.slice('/boardtree/raw/'.length)
    if (m) { const e = db.byName.get(m); if (!e) return send(res, 404, { error: 'not a canonical flop; see /api/boardtree/canonical' })
      res.writeHead(200, { 'content-type': 'application/zstd', 'content-length': e.bytes, 'x-sha256': e.sha256, 'cache-control': 'public, max-age=31536000, immutable', 'access-control-allow-origin': '*' })
      return createReadStream(join(DIR, e.file)).pipe(res) }
    send(res, 404, { error: 'not found' })
  } catch (e) { send(res, 400, { error: e.message }) }
}).listen(PORT, () => console.log('kidoobi api on', PORT, 'trees from', DIR))
