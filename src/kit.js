// Shared shell for small canvas games: board area, overlay with a start button, HUD, panel, palette, loop and storage.
export const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim()
export function palette() {
  const n = ["bg-000", "bg-100", "bg-200", "bg-300", "line", "ink", "ink-muted", "ink-subtle", "accent", "accent-hover", "accent-deep", "accent-text", "on-accent", "success", "warning", "danger", "info", "board-light", "board-dark"]
  return Object.fromEntries(n.map(k => [k.replace(/-(\w)/g, (_, c) => c.toUpperCase()), css("--" + k)]))
}
export const store = {
  get: (k, d = 0) => { try { const v = localStorage.getItem("kidoobi-" + k); return v == null ? d : JSON.parse(v) } catch { return d } },
  set: (k, v) => { try { localStorage.setItem("kidoobi-" + k, JSON.stringify(v)) } catch {} },
}
// opts: { w, h, panel: html, hud: html, touch: [[key, icon], ...], start: "Start" }
export function shell(root, o) {
  root.innerHTML = `
    <div class="play ak-play">
      <div class="ak-col" style="max-width:min(var(--board-max),max(300px,calc((100svh - 200px) * ${o.w / o.h})))">
        <div class="ak-wrap" style="aspect-ratio:${o.w}/${o.h}">
          <canvas class="ak-canvas" width="${o.w}" height="${o.h}" tabindex="0"></canvas>
          ${o.hud ? `<div class="ak-hud">${o.hud}</div>` : ""}
          <div class="ak-over"><p class="ak-msg"></p><button class="kd-btn kd-btn-primary ak-go">${o.start || "Start"}</button></div>
        </div>
        ${o.touch ? `<div class="ak-touch" style="grid-template-columns:repeat(${o.touch.length},1fr)">${o.touch.map(([k, i]) => `<button class="kd-btn" data-k="${k}" data-i="${i}" aria-label="${k}"></button>`).join("")}</div>` : ""}
      </div>
      <aside class="kd-panel panel">${o.panel || ""}</aside>
    </div>`
  const canvas = root.querySelector(".ak-canvas"), ctx = canvas.getContext("2d")
  const over = root.querySelector(".ak-over"), msg = root.querySelector(".ak-msg"), go = root.querySelector(".ak-go")
  const view = root.closest("[data-view]")
  const visible = () => root.isConnected && !(view && view.hidden)
  const keys = {}
  const api = {
    root, canvas, ctx, P: palette(), keys, visible,
    $: sel => root.querySelector(sel),
    overlay(text, btn) { msg.textContent = text || ""; msg.hidden = !text; if (btn) go.textContent = btn; over.hidden = false },
    hide() { over.hidden = true; canvas.focus({ preventScroll: true }) },
    onStart(fn) { go.addEventListener("click", fn) },
    // fixed-step loop; update(dt) runs only while visible and running; draw() every frame while visible
    loop(update, draw, step = 1 / 60) {
      let last = performance.now(), acc = 0
      const f = now => {
        if (!root.isConnected) return
        const dt = Math.min(0.25, (now - last) / 1000); last = now
        if (visible()) { if (api.running) { acc += dt; while (acc >= step) { acc -= step; update(step) } } draw() }
        else { Object.keys(keys).forEach(k => keys[k] = false); acc = 0 }
        requestAnimationFrame(f)
      }
      requestAnimationFrame(f)
    },
    // map pointer position to canvas coordinates
    point(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height } },
    running: false,
  }
  if (o.keymap) {
    const on = down => e => {
      const k = o.keymap[e.code]; if (!k || !visible()) return
      if (e.target.closest && e.target.closest("select,input,textarea")) return
      e.preventDefault(); if (down && !keys[k] && api.onKey) api.onKey(k); keys[k] = down
    }
    addEventListener("keydown", on(true)); addEventListener("keyup", on(false))
  }
  root.querySelectorAll(".ak-touch [data-k]").forEach(b => {
    const k = b.dataset.k
    b.addEventListener("pointerdown", e => { e.preventDefault(); if (!keys[k] && api.onKey) api.onKey(k); keys[k] = true })
    for (const t of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(t, () => { keys[k] = false })
    b.addEventListener("contextmenu", e => e.preventDefault())
  })
  return api
}
export const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
// tiny Web Audio tone, no assets
let AC = null
export function tone(freq, dur = 0.15, type = "sine", vol = 0.15) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)()
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime
    o.type = type; o.frequency.value = freq
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + 0.02)
  } catch {}
}
