import * as THREE from 'three'
const HAS_DOM = typeof document !== 'undefined'
const cv = (w, h) => { if (!HAS_DOM) return null; const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const tex = (c, o = {}) => { if (!c) return null; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.aniso || 4; if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]) } return t }
export function glowTexture() {
  const c = cv(64, 64); if (!c) return null; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return tex(c)
}
// Road ribbon texture: 12.8 m wide (11 m asphalt + gravel shoulders) x 36 m long (3 dash periods of 12 m).
export function roadTexture(aniso) {
  const W = 512, H = 1024, c = cv(W, H); if (!c) return null; const g = c.getContext('2d'), mx = W / 12.8, my = H / 36
  g.fillStyle = '#2b2e35'; g.fillRect(0, 0, W, H)
  for (let i = 0; i < 9000; i++) { const v = (40 + Math.random() * 28) | 0; g.fillStyle = `rgba(${v},${v},${v + 4},${0.25 + Math.random() * 0.3})`; g.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 2, 1 + Math.random() * 2) }
  ;[-3.4, 0, 3.4].forEach((lx) => [-0.9, 0.9].forEach((o) => { const x = W / 2 + (lx + o) * mx, gr = g.createLinearGradient(x - 18, 0, x + 18, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - 18, 0, 36, H) }))
  g.fillStyle = '#4a443b'; g.fillRect(0, 0, W / 2 - 5.5 * mx, H); g.fillRect(W / 2 + 5.5 * mx, 0, W / 2 - 5.5 * mx, H)
  g.fillStyle = '#e9e4d6'; [-1, 1].forEach((s) => g.fillRect(W / 2 + s * 5.1 * mx - 0.075 * mx, 0, 0.15 * mx, H))
  for (let k = 0; k < 3; k++) [-1, 1].forEach((s) => g.fillRect(W / 2 + s * 1.7 * mx - 0.07 * mx, k * 12 * my, 0.14 * mx, 4 * my))
  return tex(c, { aniso })
}
export function noiseTexture(hex, repeat) {
  const c = cv(256, 256); if (!c) return null; const g = c.getContext('2d'); g.fillStyle = hex; g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2600; i++) { const a = Math.random() * 0.25; g.fillStyle = Math.random() < 0.5 ? `rgba(255,255,255,${a * 0.35})` : `rgba(0,0,0,${a})`; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3) }
  return tex(c, { repeat })
}
export function windowTexture(cols = 8, rows = 3, lit = 0.8) {
  const c = cv(256, 96); if (!c) return null; const g = c.getContext('2d'); g.fillStyle = '#120c0a'; g.fillRect(0, 0, 256, 96)
  const w = 256 / cols, h = 96 / rows
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { g.fillStyle = Math.random() < lit ? '#ffc067' : '#2a1d14'; g.fillRect(i * w + w * 0.18, j * h + h * 0.18, w * 0.64, h * 0.64) }
  return tex(c)
}
export function labelTexture(lines, o = {}) {
  const W = o.w || 512, H = o.h || 128, c = cv(W, H); if (!c) return null; const g = c.getContext('2d')
  g.fillStyle = o.bg || '#0f5a3a'; g.fillRect(0, 0, W, H)
  if (o.border) { g.strokeStyle = o.border; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, H - 12) }
  g.fillStyle = o.fg || '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'
  const n = lines.length
  lines.forEach((t, i) => { g.font = `bold ${Math.round((H / n) * 0.62)}px "Noto Sans Devanagari", Inter, sans-serif`; g.fillText(t, W / 2, (H / n) * (i + 0.52), W - 20) })
  return tex(c)
}
export function shadowTexture() {
  const c = cv(128, 128); if (!c) return null; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 8, 64, 64, 64)
  r.addColorStop(0, 'rgba(0,0,0,.9)'); r.addColorStop(0.6, 'rgba(0,0,0,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return tex(c)
}
export function dialTexture(max, step, unit, redFrom) {
  const c = cv(256, 256); if (!c) return null; const g = c.getContext('2d')
  const r = g.createRadialGradient(128, 128, 20, 128, 128, 128); r.addColorStop(0, '#141a24'); r.addColorStop(1, '#05070b'); g.fillStyle = r; g.fillRect(0, 0, 256, 256)
  g.strokeStyle = '#f1e8d2'; g.fillStyle = '#f1e8d2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 22px Inter, sans-serif'
  const n = Math.round(max / step)
  for (let i = 0; i <= n; i++) {
    const rad = ((135 - (i / n) * 270) * Math.PI) / 180, dx = -Math.sin(rad), dy = -Math.cos(rad), red = redFrom && i * step >= redFrom
    g.strokeStyle = g.fillStyle = red ? '#ff5a3a' : '#f1e8d2'; g.lineWidth = 4
    g.beginPath(); g.moveTo(128 + dx * 100, 128 + dy * 100); g.lineTo(128 + dx * 118, 128 + dy * 118); g.stroke(); g.fillText(String(i * step), 128 + dx * 76, 128 + dy * 76)
  }
  g.font = '18px Inter, sans-serif'; g.fillStyle = '#9fb0c8'; g.fillText(unit, 128, 190); return tex(c)
}
export function screenCanvas(w, h) { const c = cv(w, h); if (!c) return null; const t = tex(c); return { c, g: c.getContext('2d'), t } }
