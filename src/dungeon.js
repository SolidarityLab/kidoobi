// Dungeon: turn-based crawl. Explore, bump into monsters to fight, drink potions, take the stairs down. Own code.
import { shell, store, rr, tone } from "./kit.js"
export function mountDungeon(root) {
  const CW = 24, CH = 16, S = 32, W = CW * S, H = CH * S
  const k = shell(root, {
    w: W, h: H,
    hud: `<span>Depth <b class="dg-d">1</b></span><span>HP <b class="dg-hp">10</b></span><span>Gold <b class="dg-g">0</b></span>`,
    panel: `<p class="status dg-status">Arrow keys, WASD or swipe</p>
      <div class="plo-meta"><span>Best depth <b class="dg-best">0</b></span></div>
      <ul class="dg-key kd-subtle"><li><i style="background:var(--accent)"></i>You</li><li><i style="background:var(--danger)"></i>Monster</li><li><i style="background:var(--success)"></i>Potion</li><li><i style="background:var(--warning)"></i>Gold</li><li><i style="background:var(--info)"></i>Stairs</li></ul>`,
    touch: [["left", "chevron-left"], ["up", "chevron-up"], ["down", "chevron-down"], ["right", "chevron-right"]],
    keymap: { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down" },
  })
  const { ctx, P } = k
  const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
  let map, seen, pl, mons, items, stairs, depth, hp, maxhp, gold, log, best = store.get("dungeon-best")
  k.$(".dg-best").textContent = best
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
  const at = (x, y) => map[y * CW + x]
  function gen() {
    map = new Uint8Array(CW * CH); seen = new Uint8Array(CW * CH); const rooms = []
    for (let t = 0; t < 60 && rooms.length < 7; t++) {
      const w = R(4, 7), h = R(3, 5), x = R(1, CW - w - 1), y = R(1, CH - h - 1)
      if (rooms.some(o => x < o.x + o.w + 1 && x + w + 1 > o.x && y < o.y + o.h + 1 && y + h + 1 > o.y)) continue
      rooms.push({ x, y, w, h }); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) map[j * CW + i] = 1
    }
    if (rooms.length < 3) return gen()
    const c = r => [r.x + (r.w >> 1), r.y + (r.h >> 1)]
    for (let i = 1; i < rooms.length; i++) { let [x, y] = c(rooms[i - 1]); const [tx, ty] = c(rooms[i]); while (x !== tx) { map[y * CW + x] = 1; x += Math.sign(tx - x) } while (y !== ty) { map[y * CW + x] = 1; y += Math.sign(ty - y) } }
    const free = () => { let x, y; do { const r = rooms[R(1, rooms.length - 1)]; x = R(r.x, r.x + r.w - 1); y = R(r.y, r.y + r.h - 1) } while ((pl && x === pl.x && y === pl.y) || mons?.some(m => m.x === x && m.y === y) || items?.some(m => m.x === x && m.y === y)); return { x, y } }
    const [px, py] = c(rooms[0]); pl = { x: px, y: py }; mons = []; items = []
    for (let i = 0; i < 2 + depth; i++) { const p = free(); const hpm = 2 + Math.floor(depth / 2) + R(0, 2); mons.push({ ...p, hp: hpm, atk: 1 + Math.floor(depth / 3) }) }
    for (let i = 0; i < 2; i++) items.push({ ...free(), t: "p" })
    for (let i = 0; i < 3; i++) items.push({ ...free(), t: "g" })
    stairs = free(); look()
  }
  function look() { for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (Math.hypot(x - pl.x, y - pl.y) < 5.5) seen[y * CW + x] = 1 }
  function reset() { depth = 1; hp = maxhp = 10; gold = 0; mons = null; items = null; pl = null; gen(); hud("Find the stairs") }
  const hud = msg => { k.$(".dg-d").textContent = depth; k.$(".dg-hp").textContent = `${hp}/${maxhp}`; k.$(".dg-g").textContent = gold; if (msg) k.$(".dg-status").textContent = msg }
  function move(name) {
    if (!k.running) return
    const [dx, dy] = D[name], nx = pl.x + dx, ny = pl.y + dy
    if (!at(nx, ny)) return
    const m = mons.find(m => m.x === nx && m.y === ny)
    if (m) { const dmg = R(1, 3); m.hp -= dmg; tone(300, .05, "square", .06); if (m.hp <= 0) { mons = mons.filter(x => x !== m); gold += 1; hud("Monster defeated") } else hud(`You hit for ${dmg}`) }
    else {
      pl.x = nx; pl.y = ny; look()
      const it = items.find(i => i.x === nx && i.y === ny)
      if (it) { items = items.filter(i => i !== it); if (it.t === "p") { hp = Math.min(maxhp, hp + 5); tone(660, .1, "triangle"); hud("Potion: +5 HP") } else { gold += R(2, 6); tone(880, .06, "triangle"); hud("Gold") } }
      if (nx === stairs.x && ny === stairs.y) { depth++; maxhp++; hp = Math.min(maxhp, hp + 2); tone(520, .25, "triangle"); if (depth - 1 > best) { best = depth - 1; store.set("dungeon-best", best); k.$(".dg-best").textContent = best } gen(); hud(`Depth ${depth}`); return }
    }
    // monsters act
    for (const m of mons) {
      const d = Math.abs(m.x - pl.x) + Math.abs(m.y - pl.y)
      if (d === 1) { if (Math.random() < .75) { hp -= m.atk; tone(150, .08, "sawtooth", .08); hud(`Hit for ${m.atk}`) } continue }
      if (d < 7) { const opts = [[Math.sign(pl.x - m.x), 0], [0, Math.sign(pl.y - m.y)]].filter(([a, b]) => (a || b) && at(m.x + a, m.y + b) && !mons.some(o => o.x === m.x + a && o.y === m.y + b) && !(m.x + a === pl.x && m.y + b === pl.y)); if (opts.length) { const [a, b] = opts[R(0, opts.length - 1)]; m.x += a; m.y += b } }
    }
    if (hp <= 0) { hp = 0; hud("You fell"); k.running = false; k.overlay(`Depth ${depth} · ${gold} gold`, "Play again") }
  }
  k.onKey = move
  let sw = null
  k.canvas.addEventListener("pointerdown", e => { sw = [e.clientX, e.clientY] })
  k.canvas.addEventListener("pointerup", e => { if (!sw) return; const dx = e.clientX - sw[0], dy = e.clientY - sw[1]; sw = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up")) })
  function draw() {
    ctx.fillStyle = "#141218"; ctx.fillRect(0, 0, W, H)
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      if (!seen[y * CW + x]) continue
      const vis = Math.hypot(x - pl.x, y - pl.y) < 5.5
      ctx.globalAlpha = vis ? 1 : .4
      if (at(x, y)) { ctx.fillStyle = (x + y) % 2 ? P.bg200 : "#2c2832"; ctx.fillRect(x * S, y * S, S, S) }
      else { ctx.fillStyle = P.accentDeep; ctx.globalAlpha *= .55; ctx.fillRect(x * S, y * S, S, S) }
    }
    ctx.globalAlpha = 1
    const vis = o => Math.hypot(o.x - pl.x, o.y - pl.y) < 5.5
    const dot = (o, c, r = .32) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(o.x * S + S / 2, o.y * S + S / 2, S * r, 0, 7); ctx.fill() }
    if (seen[stairs.y * CW + stairs.x]) { ctx.fillStyle = P.info; for (let i = 0; i < 3; i++) ctx.fillRect(stairs.x * S + 6 + i * 7, stairs.y * S + 22 - i * 7, 20 - i * 7, 5) }
    items.forEach(i => { if (vis(i)) { if (i.t === "p") { ctx.fillStyle = P.success; rr(ctx, i.x * S + 11, i.y * S + 9, 10, 15, 4); ctx.fill() } else dot(i, P.warning, .18) } })
    mons.forEach(m => { if (vis(m)) { dot(m, P.danger, .36); ctx.fillStyle = P.bg000; ctx.fillRect(m.x * S + 10, m.y * S + 13, 4, 4); ctx.fillRect(m.x * S + 18, m.y * S + 13, 4, 4) } })
    dot(pl, P.accent, .36)
  }
  k.loop(() => {}, draw)
  k.onStart(() => { reset(); k.running = true; k.hide() })
  reset(); k.overlay("", "Start")
}
