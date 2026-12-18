// Racing: pseudo-3D road racer. Road, physics and traffic code adapted from javascript-racer
// by Jake Gordon (MIT, https://github.com/jakesgordon/javascript-racer). Its sprite art and music
// are NOT used (third-party / project-only licences): every sprite here is drawn in code in our palette.
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim()

// ---- math helpers (from javascript-racer common.js) ----
const U = {
  limit: (v, a, b) => Math.max(a, Math.min(v, b)),
  randomInt: (a, b) => Math.round(a + (b - a) * Math.random()),
  pick: o => o[Math.round((o.length - 1) * Math.random())],
  pct: (n, t) => (n % t) / t,
  acc: (v, a, dt) => v + a * dt,
  lerp: (a, b, p) => a + (b - a) * p,
  easeIn: (a, b, p) => a + (b - a) * p * p,
  easeInOut: (a, b, p) => a + (b - a) * (-Math.cos(p * Math.PI) / 2 + 0.5),
  fog: (d, k) => 1 / Math.pow(Math.E, d * d * k),
  inc(s, i, m) { let r = s + i; while (r >= m) r -= m; while (r < 0) r += m; return r },
  project(p, cx, cy, cz, depth, w, h, rw) {
    p.camera.x = (p.world.x || 0) - cx; p.camera.y = (p.world.y || 0) - cy; p.camera.z = (p.world.z || 0) - cz
    p.screen.scale = depth / p.camera.z
    p.screen.x = Math.round(w / 2 + p.screen.scale * p.camera.x * w / 2)
    p.screen.y = Math.round(h / 2 - p.screen.scale * p.camera.y * h / 2)
    p.screen.w = Math.round(p.screen.scale * rw * w / 2)
  },
  overlap(x1, w1, x2, w2, pc) { const h = (pc || 1) / 2; return !((x1 + w1 * h) < (x2 - w2 * h) || (x1 - w1 * h) > (x2 + w2 * h)) },
}

// ---- sprites drawn in code ----
function makeSprites(P) {
  const mk = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return { img: c, w, h } }
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
  const car = (body, w = 80, h = 56) => mk(w, h, (g) => {
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(w / 2, h - 4, w * .48, 5, 0, 0, 7); g.fill()
    g.fillStyle = "#111014"; rr(g, 6, h - 18, 14, 14, 3); g.fill(); rr(g, w - 20, h - 18, 14, 14, 3); g.fill()
    g.fillStyle = body; rr(g, 2, h * .38, w - 4, h * .5, 8); g.fill()
    rr(g, w * .18, h * .08, w * .64, h * .4, 8); g.fill()
    g.fillStyle = "rgba(20,18,26,.75)"; rr(g, w * .24, h * .15, w * .52, h * .24, 4); g.fill()
    g.fillStyle = P.danger; rr(g, 6, h * .5, 14, 6, 2); g.fill(); rr(g, w - 20, h * .5, 14, 6, 2); g.fill()
    g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(w * .3, h * .66, w * .4, 6)
  })
  const truck = body => mk(100, 92, (g, w, h) => {
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(w / 2, h - 4, w * .48, 5, 0, 0, 7); g.fill()
    g.fillStyle = "#111014"; rr(g, 6, h - 18, 16, 14, 3); g.fill(); rr(g, w - 22, h - 18, 16, 14, 3); g.fill()
    g.fillStyle = body; rr(g, 2, 4, w - 4, h - 16, 6); g.fill()
    g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 10); g.lineTo(w / 2, h - 18); g.stroke()
    g.fillStyle = P.danger; g.fillRect(6, h - 28, 12, 6); g.fillRect(w - 18, h - 28, 12, 6)
  })
  const pine = (dark, light) => mk(220, 420, (g, w, h) => {
    g.fillStyle = "#2a2430"; g.fillRect(w / 2 - 12, h - 70, 24, 70)
    ;[[0, 150, 1], [100, 260, .85], [190, 360, .65]].reverse().forEach(([top, bot, s], k) => {
      g.fillStyle = k % 2 ? light : dark; g.beginPath(); g.moveTo(w / 2, h - bot - 50); g.lineTo(w / 2 + w * .5 * s, h - top - 60); g.lineTo(w / 2 - w * .5 * s, h - top - 60); g.closePath(); g.fill()
    })
  })
  const round = (c1, c2) => mk(300, 320, (g, w, h) => {
    g.fillStyle = "#2a2430"; g.fillRect(w / 2 - 14, h - 110, 28, 110)
    g.fillStyle = c1; g.beginPath(); g.arc(w / 2, h * .42, w * .42, 0, 7); g.fill()
    g.fillStyle = c2; g.beginPath(); g.arc(w / 2 - 30, h * .34, w * .22, 0, 7); g.fill()
  })
  const lamp = mk(120, 360, (g, w, h) => {
    g.fillStyle = "#4a4452"; g.fillRect(w / 2 - 5, 30, 10, h - 30); g.fillRect(w / 2 - 30, 24, 60, 10)
    const gr = g.createRadialGradient(w / 2, 40, 2, w / 2, 40, 55); gr.addColorStop(0, P.warning); gr.addColorStop(1, "rgba(242,184,75,0)")
    g.fillStyle = gr; g.fillRect(0, 0, w, 100)
  })
  const rock = c => mk(240, 150, (g, w, h) => {
    g.fillStyle = c; g.beginPath(); g.moveTo(10, h); g.lineTo(30, 50); g.lineTo(90, 10); g.lineTo(170, 25); g.lineTo(225, 80); g.lineTo(235, h); g.closePath(); g.fill()
    g.fillStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.moveTo(90, 10); g.lineTo(170, 25); g.lineTo(140, 70); g.lineTo(60, 60); g.closePath(); g.fill()
  })
  const bush = c => mk(240, 130, (g, w, h) => { g.fillStyle = c;[[60, 80, 55], [120, 60, 65], [180, 85, 50]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }); g.fillRect(10, 80, 220, 50) })
  const chevron = dir => mk(260, 200, (g, w, h) => {
    g.fillStyle = "#4a4452"; g.fillRect(40, 110, 12, 90); g.fillRect(w - 52, 110, 12, 90)
    g.fillStyle = P.bg; rr(g, 4, 4, w - 8, 120, 14); g.fill(); g.lineWidth = 8; g.strokeStyle = P.accent; g.stroke()
    g.fillStyle = P.accent
    for (let i = 0; i < 3; i++) { const x = 60 + i * 60; g.beginPath(); const s = dir; g.moveTo(x - 18 * s, 30); g.lineTo(x + 18 * s, 64); g.lineTo(x - 18 * s, 98); g.lineTo(x - 6 * s, 98); g.lineTo(x + 30 * s, 64); g.lineTo(x - 6 * s, 30); g.closePath(); g.fill() }
  })
  const gate = mk(300, 260, (g, w, h) => {
    g.fillStyle = "#4a4452"; g.fillRect(20, 60, 14, h - 60); g.fillRect(w - 34, 60, 14, h - 60)
    for (let y = 0; y < 2; y++) for (let x = 0; x < 10; x++) { g.fillStyle = (x + y) % 2 ? P.ink : "#1d1a22"; g.fillRect(x * 30, y * 30, 30, 30) }
  })
  const player = (tilt) => mk(80, 41, (g, w, h) => {
    g.translate(w / 2, h / 2); g.rotate(tilt * .06); g.translate(-w / 2, -h / 2)
    g.fillStyle = "rgba(0,0,0,.4)"; g.beginPath(); g.ellipse(w / 2, h - 3, w * .48, 4, 0, 0, 7); g.fill()
    g.fillStyle = "#111014"; rr(g, 4, h - 14, 14, 12, 3); g.fill(); rr(g, w - 18, h - 14, 14, 12, 3); g.fill()
    g.fillStyle = P.accent; rr(g, 1, h * .36, w - 2, h * .5, 7); g.fill()
    g.fillStyle = P.accentDeep; rr(g, w * .2, h * .06, w * .6, h * .36, 7); g.fill()
    g.fillStyle = "rgba(20,18,26,.8)"; rr(g, w * .26, h * .12, w * .48, h * .2, 3); g.fill()
    g.fillStyle = P.danger; rr(g, 5, h * .48, 14, 5, 2); g.fill(); rr(g, w - 19, h * .48, 14, 5, 2); g.fill()
    g.fillStyle = P.bg; g.fillRect(w * .4, h * .62, w * .2, 5)
  })
  const S = {
    PINE: pine("#2f3d3a", "#3b4c48"), PINE2: pine("#3a3046", "#47395a"), TREE: round("#38304a", "#463b5c"), TREE2: round("#2f3d3a", "#3b4c48"),
    LAMP: lamp, ROCK: rock("#4a4452"), ROCK2: rock("#5a5266"), BUSH: bush("#2f3d3a"), BUSH2: bush("#3a3046"),
    LEFT: chevron(-1), RIGHT: chevron(1), GATE: gate,
    CARS: [car(P.info), car(P.success), car(P.warning), car(P.inkMuted), car("#7d6a92"), truck("#5a5266"), truck(P.boardDark)],
    P_STRAIGHT: player(0), P_LEFT: player(-1), P_RIGHT: player(1),
  }
  S.PLANTS = [S.PINE, S.PINE2, S.TREE, S.TREE2, S.ROCK, S.ROCK2, S.BUSH, S.BUSH2]
  S.SCALE = 0.3 / 80
  return S
}

export function mountRacer(root) {
  root.innerHTML = `
    <div class="play rc-play">
      <div class="rc-col">
        <div class="rc-wrap"><canvas id="rc-canvas" width="1024" height="640" aria-label="Racing road"></canvas>
          <div class="rc-hud"><span>Speed <b id="rc-speed">0</b></span><span>Lap <b id="rc-lap">0.0</b></span><span>Last <b id="rc-last">–</b></span><span>Best <b id="rc-best">–</b></span></div>
          <div class="rc-start" id="rc-start"><button class="kd-btn kd-btn-primary" id="rc-go">Start</button></div>
        </div>
        <div class="rc-touch" aria-hidden="true">
          <button class="kd-btn" data-k="left" data-i="chevron-left"></button>
          <button class="kd-btn" data-k="slower" data-i="chevron-down"></button>
          <button class="kd-btn kd-btn-primary" data-k="faster" data-i="chevron-up"></button>
          <button class="kd-btn" data-k="right" data-i="chevron-right"></button>
        </div>
      </div>
      <aside class="kd-panel panel">
        <p class="status" id="rc-status">Arrow keys or WASD</p>
        <label class="kd-field">Traffic<select class="kd-select" id="rc-traffic"><option value="60">Light</option><option value="150" selected>Normal</option><option value="250">Heavy</option></select></label>
        <div class="btns"><button class="kd-btn" id="rc-new" data-i="rotate-ccw">New race</button></div>
        <p class="kd-subtle rc-credit">Road engine: <a href="https://github.com/jakesgordon/javascript-racer" target="_blank" rel="noopener">javascript-racer</a> by Jake Gordon (MIT)</p>
      </aside>
    </div>`
  const $ = id => root.querySelector("#rc-" + id)
  const canvas = $("canvas"), ctx = canvas.getContext("2d")
  const P = { bg: css("--bg-000") || "#1c1a1f", accent: css("--accent"), accentDeep: css("--accent-deep"), danger: css("--danger"), warning: css("--warning"), info: css("--info"), success: css("--success"), ink: css("--ink"), inkMuted: css("--ink-muted"), boardDark: css("--board-dark") }
  const S = makeSprites(P)
  const C = {
    SKY_TOP: "#141218", SKY_BOT: "#3a2d4d", FOG: "#2a2333",
    LIGHT: { road: "#3d3a44", grass: "#24202b", rumble: P.accent, lane: "#c3c0c8" },
    DARK: { road: "#393640", grass: "#211d27", rumble: "#f7f4ee" },
    START: { road: "#f7f4ee", grass: "#f7f4ee", rumble: "#f7f4ee" },
    FINISH: { road: "#141218", grass: "#141218", rumble: "#141218" },
  }

  const fps = 60, step = 1 / fps, width = 1024, height = 640
  const centrifugal = 0.3, skySpeed = 0.001, hillSpeed = 0.002, treeSpeed = 0.003
  const roadWidth = 2000, segmentLength = 200, rumbleLength = 3, lanes = 3, fieldOfView = 100, cameraHeight = 1000, drawDistance = 300, fogDensity = 5
  const cameraDepth = 1 / Math.tan(fieldOfView / 2 * Math.PI / 180), playerZ = cameraHeight * cameraDepth, resolution = height / 480
  const maxSpeed = segmentLength / step, accel = maxSpeed / 5, breaking = -maxSpeed, decel = -maxSpeed / 5, offRoadDecel = -maxSpeed / 2, offRoadLimit = maxSpeed / 4
  let segments = [], cars = [], trackLength = 0, skyOffset = 0, hillOffset = 0, treeOffset = 0
  let playerX = 0, position = 0, speed = 0, lapTime = 0, lastLap = null, running = false
  const key = { left: false, right: false, faster: false, slower: false }
  let best = 0
  try { best = +localStorage.getItem("kidoobi-racer-best") || 0 } catch {}
  const fmt = t => { const m = Math.floor(t / 60), s = Math.floor(t - m * 60), d = Math.floor(10 * (t - Math.floor(t))); return m > 0 ? `${m}:${s < 10 ? "0" : ""}${s}.${d}` : `${s}.${d}` }
  $("best").textContent = best ? fmt(best) : "–"

  // ---- background layers drawn once (wider than the screen so they can scroll) ----
  const layer = (seed, base, amp, col, y0) => {
    const c = document.createElement("canvas"); c.width = 2048; c.height = height; const g = c.getContext("2d")
    g.fillStyle = col; g.beginPath(); g.moveTo(0, height)
    for (let x = 0; x <= 2048; x += 16) { const a = x / 2048 * Math.PI * 2; g.lineTo(x, y0 - amp * (Math.sin(a * seed) * .6 + Math.sin(a * seed * 2.3 + 1) * .3 + Math.sin(a * 7 + seed) * .1) - base) }
    g.lineTo(2048, height); g.closePath(); g.fill(); return c
  }
  const sky = (() => {
    const c = document.createElement("canvas"); c.width = 2048; c.height = height; const g = c.getContext("2d")
    const gr = g.createLinearGradient(0, 0, 0, height / 2); gr.addColorStop(0, C.SKY_TOP); gr.addColorStop(1, C.SKY_BOT); g.fillStyle = gr; g.fillRect(0, 0, 2048, height)
    g.fillStyle = "rgba(255,255,255,.6)"; for (let i = 0; i < 120; i++) g.fillRect(Math.random() * 2048, Math.random() * height * .4, 1.5, 1.5)
    g.fillStyle = "#e6c3f7"; g.beginPath(); g.arc(1500, 90, 26, 0, 7); g.fill(); g.fillStyle = C.SKY_TOP; g.beginPath(); g.arc(1512, 82, 22, 0, 7); g.fill()
    return c
  })()
  const hills = layer(3, 20, 70, "#2e2638", height / 2 + 20), trees = layer(5, 0, 30, "#231e2a", height / 2 + 40)
  function bg(img, rot, off) {
    const sw = img.width / 2, sx = Math.floor(img.width * rot), w1 = Math.min(sw, img.width - sx), dw = Math.floor(width * w1 / sw)
    ctx.drawImage(img, sx, 0, w1, height, 0, off, dw, height)
    if (w1 < sw) ctx.drawImage(img, 0, 0, sw - w1, height, dw - 1, off, width - dw, height)
  }

  // ---- road geometry ----
  const lastY = () => segments.length ? segments[segments.length - 1].p2.world.y : 0
  function addSegment(curve, y) {
    const n = segments.length
    segments.push({ index: n, p1: { world: { y: lastY(), z: n * segmentLength }, camera: {}, screen: {} }, p2: { world: { y, z: (n + 1) * segmentLength }, camera: {}, screen: {} }, curve, sprites: [], cars: [], color: Math.floor(n / rumbleLength) % 2 ? C.DARK : C.LIGHT })
  }
  function addRoad(enter, hold, leave, curve, y) {
    const sy = lastY(), ey = sy + (y || 0) * segmentLength, t = enter + hold + leave
    for (let n = 0; n < enter; n++) addSegment(U.easeIn(0, curve, n / enter), U.easeInOut(sy, ey, n / t))
    for (let n = 0; n < hold; n++) addSegment(curve, U.easeInOut(sy, ey, (enter + n) / t))
    for (let n = 0; n < leave; n++) addSegment(U.easeInOut(curve, 0, n / leave), U.easeInOut(sy, ey, (enter + hold + n) / t))
  }
  const L = { SHORT: 25, MEDIUM: 50, LONG: 100 }, H = { LOW: 20, MEDIUM: 40, HIGH: 60 }, K = { EASY: 2, MEDIUM: 4, HARD: 6 }
  const straight = (n = L.MEDIUM) => addRoad(n, n, n, 0, 0)
  const hill = (n = L.MEDIUM, h = H.MEDIUM) => addRoad(n, n, n, 0, h)
  const curve = (n = L.MEDIUM, c = K.MEDIUM, h = 0) => addRoad(n, n, n, c, h)
  function rolling(n = L.SHORT, h = H.LOW) { addRoad(n, n, n, 0, h / 2); addRoad(n, n, n, 0, -h); addRoad(n, n, n, K.EASY, h); addRoad(n, n, n, 0, 0); addRoad(n, n, n, -K.EASY, h / 2); addRoad(n, n, n, 0, 0) }
  function sCurves() { const m = L.MEDIUM; addRoad(m, m, m, -K.EASY, 0); addRoad(m, m, m, K.MEDIUM, H.MEDIUM); addRoad(m, m, m, K.EASY, -H.LOW); addRoad(m, m, m, -K.EASY, H.MEDIUM); addRoad(m, m, m, -K.MEDIUM, -H.MEDIUM) }
  function bumps() { [5, -2, -5, 8, 5, -7, 5, -2].forEach(h => addRoad(10, 10, 10, 0, h)) }
  const findSegment = z => segments[Math.floor(z / segmentLength) % segments.length]
  const addSprite = (n, source, offset) => segments[n] && segments[n].sprites.push({ source, offset })

  function resetRoad() {
    segments = []
    straight(L.SHORT); rolling(); sCurves(); curve(L.MEDIUM, K.MEDIUM, H.LOW); bumps(); rolling(); curve(L.LONG * 2, K.MEDIUM, H.MEDIUM)
    straight(); hill(L.MEDIUM, H.HIGH); sCurves(); curve(L.LONG, -K.MEDIUM, 0); hill(L.LONG, H.HIGH); curve(L.LONG, K.MEDIUM, -H.LOW)
    bumps(); hill(L.LONG, -H.MEDIUM); straight(); sCurves(); addRoad(200, 200, 200, -K.EASY, -lastY() / segmentLength)
    // scenery
    for (let n = 10; n < 200; n += 4 + Math.floor(n / 100)) { addSprite(n, S.PINE, 0.5 + Math.random() * 0.5); addSprite(n, S.PINE2, 1 + Math.random() * 2) }
    for (let n = 250; n < 1000; n += 5) { addSprite(n, S.LAMP, 1.1); addSprite(n + U.randomInt(0, 5), S.TREE, -1 - Math.random() * 2); addSprite(n + U.randomInt(0, 5), S.TREE2, -1 - Math.random() * 2) }
    for (let n = 200; n < segments.length; n += 3) addSprite(n, U.pick(S.PLANTS), U.pick([1, -1]) * (2 + Math.random() * 5))
    // curve warnings before every bend
    for (let n = 30; n < segments.length - 30; n++) { const c = segments[n + 25].curve; if (Math.abs(c) >= 1.5 && !segments[n + 24].curve && !segments[n].sprites.some(s => s.source === S.LEFT || s.source === S.RIGHT)) addSprite(n, c > 0 ? S.RIGHT : S.LEFT, c > 0 ? -1.2 : 1.2) }
    for (let n = 1000; n < segments.length - 50; n += 100) { const side = U.pick([1, -1]); for (let i = 0; i < 20; i++) addSprite(n + U.randomInt(0, 50), U.pick(S.PLANTS), side * (1.5 + Math.random())) }
    trackLength = segments.length * segmentLength
    const ps = findSegment(playerZ).index
    segments[ps + 2].color = C.START; segments[ps + 3].color = C.START
    addSprite(ps + 3, S.GATE, -1.25); addSprite(ps + 3, S.GATE, 1.25)
    for (let n = 0; n < rumbleLength; n++) segments[segments.length - 1 - n].color = C.FINISH
    resetCars()
  }
  function resetCars() {
    segments.forEach(s => { s.cars = [] }); cars = []
    const total = +$("traffic").value
    for (let n = 0; n < total; n++) {
      const sprite = U.pick(S.CARS), truck = sprite.h > 60
      const car = { offset: Math.random() * U.pick([-0.8, 0.8]), z: Math.floor(Math.random() * segments.length) * segmentLength, sprite, speed: maxSpeed / 4 + Math.random() * maxSpeed / (truck ? 4 : 2) }
      findSegment(car.z).cars.push(car); cars.push(car)
    }
  }

  // ---- update ----
  function update(dt) {
    const ps = findSegment(position + playerZ), pw = S.P_STRAIGHT.w * S.SCALE, sp = speed / maxSpeed, dx = dt * 2 * sp, start = position
    updateCars(dt, ps, pw)
    position = U.inc(position, dt * speed, trackLength)
    if (key.left) playerX -= dx; else if (key.right) playerX += dx
    playerX -= dx * sp * ps.curve * centrifugal
    speed = U.acc(speed, key.faster ? accel : key.slower ? breaking : decel, dt)
    if (playerX < -1 || playerX > 1) {
      if (speed > offRoadLimit) speed = U.acc(speed, offRoadDecel, dt)
      for (const s of ps.sprites) {
        const sw = s.source.w * S.SCALE
        if (U.overlap(playerX, pw, s.offset + sw / 2 * (s.offset > 0 ? 1 : -1), sw)) { speed = maxSpeed / 5; position = U.inc(ps.p1.world.z, -playerZ, trackLength); break }
      }
    }
    for (const car of ps.cars) {
      const cw = car.sprite.w * S.SCALE
      if (speed > car.speed && U.overlap(playerX, pw, car.offset, cw, 0.8)) { speed = car.speed * (car.speed / speed); position = U.inc(car.z, -playerZ, trackLength); break }
    }
    playerX = U.limit(playerX, -3, 3); speed = U.limit(speed, 0, maxSpeed)
    const m = ps.curve * (position - start) / segmentLength
    skyOffset = U.inc(skyOffset, skySpeed * m, 1); hillOffset = U.inc(hillOffset, hillSpeed * m, 1); treeOffset = U.inc(treeOffset, treeSpeed * m, 1)
    if (position > playerZ) {
      if (lapTime && start < playerZ) {
        lastLap = lapTime; lapTime = 0
        $("last").textContent = fmt(lastLap)
        if (!best || lastLap < best) { best = lastLap; $("best").textContent = fmt(best); $("status").textContent = "Best lap!"; try { localStorage.setItem("kidoobi-racer-best", best) } catch {} }
        else $("status").textContent = "Lap " + fmt(lastLap)
      } else lapTime += dt
    }
  }
  function updateCars(dt, ps, pw) {
    for (const car of cars) {
      const old = findSegment(car.z)
      car.offset += carOffset(car, old, ps, pw)
      car.z = U.inc(car.z, dt * car.speed, trackLength); car.percent = U.pct(car.z, segmentLength)
      const nw = findSegment(car.z)
      if (old !== nw) { old.cars.splice(old.cars.indexOf(car), 1); nw.cars.push(car) }
    }
  }
  function carOffset(car, cs, ps, pw) {
    const cw = car.sprite.w * S.SCALE
    if (cs.index - ps.index > drawDistance) return 0
    for (let i = 1; i < 20; i++) {
      const seg = segments[(cs.index + i) % segments.length]
      if (seg === ps && car.speed > speed && U.overlap(playerX, pw, car.offset, cw, 1.2)) {
        const dir = playerX > 0.5 ? -1 : playerX < -0.5 ? 1 : car.offset > playerX ? 1 : -1
        return dir / i * (car.speed - speed) / maxSpeed
      }
      for (const o of seg.cars) {
        if (car.speed > o.speed && U.overlap(car.offset, cw, o.offset, o.sprite.w * S.SCALE, 1.2)) {
          const dir = o.offset > 0.5 ? -1 : o.offset < -0.5 ? 1 : car.offset > o.offset ? 1 : -1
          return dir / i * (car.speed - o.speed) / maxSpeed
        }
      }
    }
    return car.offset < -0.9 ? 0.1 : car.offset > 0.9 ? -0.1 : 0
  }

  // ---- render ----
  const poly = (x1, y1, x2, y2, x3, y3, x4, y4, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill() }
  function segment(x1, y1, w1, x2, y2, w2, fog, c) {
    const r1 = w1 / Math.max(6, 2 * lanes), r2 = w2 / Math.max(6, 2 * lanes), l1 = w1 / Math.max(32, 8 * lanes), l2 = w2 / Math.max(32, 8 * lanes)
    ctx.fillStyle = c.grass; ctx.fillRect(0, y2, width, y1 - y2)
    poly(x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, c.rumble)
    poly(x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2, c.rumble)
    poly(x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, c.road)
    if (c.lane) {
      const lw1 = w1 * 2 / lanes, lw2 = w2 * 2 / lanes
      for (let lane = 1, lx1 = x1 - w1 + lw1, lx2 = x2 - w2 + lw2; lane < lanes; lx1 += lw1, lx2 += lw2, lane++) poly(lx1 - l1 / 2, y1, lx1 + l1 / 2, y1, lx2 + l2 / 2, y2, lx2 - l2 / 2, y2, c.lane)
    }
    if (fog < 1) { ctx.globalAlpha = 1 - fog; ctx.fillStyle = C.FOG; ctx.fillRect(0, y1, width, y2 - y1); ctx.globalAlpha = 1 }
  }
  function sprite(sp, scale, x, y, ox, oy, clipY) {
    const w = sp.w * scale * width / 2 * S.SCALE * roadWidth, h = sp.h * scale * width / 2 * S.SCALE * roadWidth
    x += w * (ox || 0); y += h * (oy || 0)
    const clip = clipY ? Math.max(0, y + h - clipY) : 0
    if (clip < h) ctx.drawImage(sp.img, 0, 0, sp.w, sp.h - sp.h * clip / h, x, y, w, h - clip)
  }
  function render() {
    const base = findSegment(position), bp = U.pct(position, segmentLength), ps = findSegment(position + playerZ), pp = U.pct(position + playerZ, segmentLength)
    const playerY = U.lerp(ps.p1.world.y, ps.p2.world.y, pp)
    let maxy = height, x = 0, dx = -(base.curve * bp)
    ctx.clearRect(0, 0, width, height)
    bg(sky, skyOffset, resolution * skySpeed * playerY); bg(hills, hillOffset, resolution * hillSpeed * playerY); bg(trees, treeOffset, resolution * treeSpeed * playerY)
    for (let n = 0; n < drawDistance; n++) {
      const s = segments[(base.index + n) % segments.length]
      s.looped = s.index < base.index; s.fog = U.fog(n / drawDistance, fogDensity); s.clip = maxy
      U.project(s.p1, playerX * roadWidth - x, playerY + cameraHeight, position - (s.looped ? trackLength : 0), cameraDepth, width, height, roadWidth)
      U.project(s.p2, playerX * roadWidth - x - dx, playerY + cameraHeight, position - (s.looped ? trackLength : 0), cameraDepth, width, height, roadWidth)
      x += dx; dx += s.curve
      if (s.p1.camera.z <= cameraDepth || s.p2.screen.y >= s.p1.screen.y || s.p2.screen.y >= maxy) continue
      segment(s.p1.screen.x, s.p1.screen.y, s.p1.screen.w, s.p2.screen.x, s.p2.screen.y, s.p2.screen.w, s.fog, s.color)
      maxy = s.p1.screen.y
    }
    for (let n = drawDistance - 1; n > 0; n--) {
      const s = segments[(base.index + n) % segments.length]
      for (const car of s.cars) {
        const sc = U.lerp(s.p1.screen.scale, s.p2.screen.scale, car.percent)
        sprite(car.sprite, sc, U.lerp(s.p1.screen.x, s.p2.screen.x, car.percent) + sc * car.offset * roadWidth * width / 2, U.lerp(s.p1.screen.y, s.p2.screen.y, car.percent), -0.5, -1, s.clip)
      }
      for (const sp of s.sprites) {
        const sc = s.p1.screen.scale
        sprite(sp.source, sc, s.p1.screen.x + sc * sp.offset * roadWidth * width / 2, s.p1.screen.y, sp.offset < 0 ? -1 : 0, -1, s.clip)
      }
      if (s === ps) {
        const steer = speed * (key.left ? -1 : key.right ? 1 : 0)
        const bounce = 1.5 * Math.random() * (speed / maxSpeed) * resolution * U.pick([-1, 1])
        const spr = steer < 0 ? S.P_LEFT : steer > 0 ? S.P_RIGHT : S.P_STRAIGHT
        sprite(spr, cameraDepth / playerZ, width / 2, height / 2 - cameraDepth / playerZ * U.lerp(ps.p1.camera.y, ps.p2.camera.y, pp) * height / 2 + bounce, -0.5, -1)
      }
    }
  }

  // ---- loop & input ----
  const view = root.closest("[data-view]")
  let last = performance.now(), gdt = 0, shownSpeed = -1, shownLap = ""
  function frame(now) {
    const dt = Math.min(1, (now - last) / 1000); last = now
    if (!root.isConnected) return
    if (!(view && view.hidden)) {
      if (running) { gdt += dt; while (gdt > step) { gdt -= step; update(step) } }
      render()
      const v = 5 * Math.round(speed / 500); if (v !== shownSpeed) { shownSpeed = v; $("speed").textContent = v }
      const l = fmt(lapTime); if (l !== shownLap) { shownLap = l; $("lap").textContent = l }
    } else Object.keys(key).forEach(k => { key[k] = false })
    requestAnimationFrame(frame)
  }
  const KEYS = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "faster", KeyW: "faster", ArrowDown: "slower", KeyS: "slower" }
  const onKey = down => e => {
    const k = KEYS[e.code]; if (!k || (view && view.hidden) || !running) return
    if (e.target.closest && e.target.closest("select,input,textarea")) return
    key[k] = down; e.preventDefault()
  }
  addEventListener("keydown", onKey(true)); addEventListener("keyup", onKey(false))
  root.querySelectorAll(".rc-touch [data-k]").forEach(b => {
    const k = b.dataset.k
    const on = e => { e.preventDefault(); if (running) key[k] = true }, off = e => { e.preventDefault(); key[k] = false }
    b.addEventListener("pointerdown", on); b.addEventListener("pointerup", off); b.addEventListener("pointerleave", off); b.addEventListener("pointercancel", off)
    b.addEventListener("contextmenu", e => e.preventDefault())
  })
  function newRace() {
    position = 0; speed = 0; playerX = 0; lapTime = 0; lastLap = null; running = false
    $("last").textContent = "–"; $("start").hidden = false; $("status").textContent = "Arrow keys or WASD"
    resetCars()
  }
  $("go").onclick = () => { running = true; $("start").hidden = true; canvas.focus?.() }
  $("new").onclick = newRace
  $("traffic").onchange = () => resetCars()
  resetRoad()
  requestAnimationFrame(frame)
}
