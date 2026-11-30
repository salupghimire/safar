// Real-time 3D driving scene (three.js). It does NOT own any movement logic: every frame it calls the same
// stepVehicle() used by the 2D views, with the same input object (keyboard + touch), and just draws the result.
// Units are metres. The vehicle stays at z = 0 and the world scrolls towards the camera.
import * as THREE from 'three'
import {createState, stepVehicle, KMH, EDGE} from './vehicleControl.js'

export const ROAD_HALF = 6 // road centre -> painted edge line
const LEN = 300, NEAR = 22, SPAN = LEN, TILE = 24
const HEADLIGHT_POWER = 120 // spot-light intensity; raise/lower if the lit road looks too dim/bright on your screen
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))
const rnd = (a, b) => a + Math.random() * (b - a)

const THEMES = {
  truck: {sky: ['#05070f', '#1a1210', '#7a3216'], fog: '#3a2016', ground: '#0d0a08', asphalt: '#2a2622', edge: '#f2a33a', mount: '#241711', moon: '#f6ecd8', hemi: ['#7a6a8a', '#1a120c', 0.7], dhaba: true},
  bus: {sky: ['#060b1a', '#0c1530', '#6a2a1c'], fog: '#2a1c2a', ground: '#080b12', asphalt: '#2a2c34', edge: '#c9a45c', mount: '#14214a', moon: '#f6ecd8', hemi: ['#7a8ab8', '#10141f', 0.7], dhaba: true},
  ev: {sky: ['#03050d', '#0a0e2a', '#14456f'], fog: '#0b2238', ground: '#05080f', asphalt: '#1c2233', edge: '#22d3ee', mount: '#0a1a35', moon: '#cfe6ff', hemi: ['#6a8ac0', '#080c16', 0.75], city: true},
  suv: {sky: ['#0a0f1e', '#1b2a44', '#a05a32'], fog: '#3a3040', ground: '#0a0e14', asphalt: '#2b2d33', edge: '#f6ecd8', mount: '#2a3852', moon: '#f6ecd8', hemi: ['#8a9ac0', '#10141a', 0.75], pines: true, snow: true},
  bike: {sky: ['#1a1030', '#6a2d52', '#f0953c'], fog: '#5a2a3a', ground: '#120a16', asphalt: '#2c2630', edge: '#ffd27a', mount: '#3a1e3a', moon: '#ffd9a0', hemi: ['#c09ab0', '#1a1020', 0.8], sun: true},
}
// W width, L length, H height, wr wheel radius (metres) - used for visible wheel rotation and the camera framing
const SPECS = {
  bus: {W: 2.55, L: 11, H: 3.3, wr: 0.52}, truck: {W: 2.5, L: 9.5, H: 3.6, wr: 0.5},
  ev: {W: 1.9, L: 4.7, H: 1.45, wr: 0.34}, suv: {W: 1.95, L: 4.3, H: 1.85, wr: 0.42}, bike: {W: 0.8, L: 2.1, H: 1.6, wr: 0.33},
}

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const srgb = t => { t.colorSpace = THREE.SRGBColorSpace; return t }

function glowTexture() {
  const c = cv(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r; g.fillRect(0, 0, 128, 128)
  return srgb(new THREE.CanvasTexture(c))
}
function shadowTexture() {
  const c = cv(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 64)
  r.addColorStop(0, 'rgba(0,0,0,.9)'); r.addColorStop(0.55, 'rgba(0,0,0,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = r; g.fillRect(0, 0, 128, 128)
  return srgb(new THREE.CanvasTexture(c))
}
function textTexture(w, h, draw) { const c = cv(w, h), g = c.getContext('2d'); draw(g, w, h); return srgb(new THREE.CanvasTexture(c)) }
const plateTexture = () => textTexture(256, 80, (g, w, h) => {
  g.fillStyle = '#ece3cb'; g.fillRect(0, 0, w, h); g.strokeStyle = '#222'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6)
  g.fillStyle = '#222'; g.font = 'bold 34px "Noto Sans Devanagari", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('बा १ ख ६७६७', w / 2, h / 2 + 2)
})
const bannerTexture = (text, bg, fg, size) => textTexture(512, 128, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16)
  g.fillStyle = fg; g.font = `bold ${size}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4)
})

function roadTexture(T, renderer) {
  const c = cv(512, 1024), g = c.getContext('2d')
  g.fillStyle = T.asphalt; g.fillRect(0, 0, 512, 1024)
  for (let i = 0; i < 9000; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.08)'; g.fillRect(Math.random() * 512, Math.random() * 1024, 1 + Math.random() * 2, 1 + Math.random() * 2) }
  g.fillStyle = 'rgba(0,0,0,.14)'; for (const x of [86, 171, 256, 341, 426]) g.fillRect(x - 20, 0, 40, 1024) // worn wheel lanes
  g.fillStyle = T.edge; g.fillRect(14, 0, 6, 1024); g.fillRect(492, 0, 6, 1024) // solid edge lines at +-5.6 m
  g.fillStyle = 'rgba(246,236,216,.9)' // dashed lane lines at +-2 m: 3 m dash, 9 m gap
  for (const x of [171, 341]) { g.fillRect(x - 4, 40, 8, 128); g.fillRect(x - 4, 552, 8, 128) }
  const t = srgb(new THREE.CanvasTexture(c))
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, LEN / TILE); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  return t
}

function skyDome(T) {
  const geo = new THREE.SphereGeometry(500, 24, 16), pos = geo.attributes.position, col = new Float32Array(pos.count * 3)
  const s0 = new THREE.Color(T.sky[0]), s1 = new THREE.Color(T.sky[1]), s2 = new THREE.Color(T.sky[2]), fog = new THREE.Color(T.fog), c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 500
    if (y <= 0) c.copy(fog)
    else if (y < 0.06) c.copy(fog).lerp(s2, y / 0.06)
    else if (y < 0.35) c.copy(s2).lerp(s1, (y - 0.06) / 0.29)
    else c.copy(s1).lerp(s0, clamp((y - 0.35) / 0.5, 0, 1))
    col.set([c.r, c.g, c.b], i * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false}))
  m.renderOrder = -2; m.frustumCulled = false
  return m
}
function envTexture(T) { // small night "studio" so car paint and glass have something to reflect
  const c = cv(256, 128), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128)
  gr.addColorStop(0, T.sky[0]); gr.addColorStop(0.45, T.sky[1]); gr.addColorStop(0.5, T.sky[2]); gr.addColorStop(1, T.ground)
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128)
  g.fillStyle = 'rgba(255,236,190,.9)'; for (let i = 0; i < 6; i++) g.fillRect(i * 44 + 6, 56, 22, 5) // street lights
  g.fillStyle = 'rgba(230,240,255,.9)'; g.beginPath(); g.arc(70, 22, 7, 0, 7); g.fill() // moon
  const t = srgb(new THREE.CanvasTexture(c)); t.mapping = THREE.EquirectangularReflectionMapping
  return t
}

// ---------- vehicles -------------------------------------------------------------------------------------------
function profileGeo(shape, width, L, bevel = 0.05) { // side profile (x = rear->front, y = up) extruded across the width
  const depth = width - 2 * bevel
  const g = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 14})
  g.translate(-L / 2, 0, -depth / 2); g.rotateY(Math.PI / 2) // front ends up at -z, width along x
  return g
}
function archedBody(L, bottom, arches, R, tail) { // underbody line with real wheel arches, then caller-supplied upper outline
  const s = new THREE.Shape(); s.moveTo(0.05, bottom)
  for (const ax of arches) { s.lineTo(ax - R, bottom); s.absarc(ax, bottom, R, Math.PI, 0, true) }
  s.lineTo(L - 0.12, bottom)
  tail(s)
  s.closePath()
  return s
}

function makeKit(mobile, glowTex) {
  const Paint = mobile ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial
  const paint = (color, extra = {}) => new Paint({color, metalness: 0.55, roughness: 0.38, ...(mobile ? {} : {clearcoat: 1, clearcoatRoughness: 0.12}), ...extra})
  const std = (color, roughness = 0.7, metalness = 0.1, extra = {}) => new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra})
  return {
    paint, std, glowTex,
    glass: new Paint({color: 0x0a111c, metalness: 0.2, roughness: 0.06, envMapIntensity: 1.6}),
    tire: std(0x0b0b0e, 0.9, 0), rim: std(0xb8bcc6, 0.35, 0.9), rim2: std(0x8a8f9c, 0.4, 0.85), lug: std(0xffd27a, 0.4, 0.2, {emissive: 0xffa020, emissiveIntensity: 0.4}),
    black: std(0x101014, 0.8, 0.2), chrome: std(0xc8ccd6, 0.25, 0.95),
    tail: new THREE.MeshStandardMaterial({color: 0x300000, emissive: 0xff1a10, emissiveIntensity: 0.7, roughness: 0.4}),
    head: new THREE.MeshStandardMaterial({color: 0xfff4d8, emissive: 0xfff0c0, emissiveIntensity: 2.2, roughness: 0.3}),
    plate: new THREE.MeshStandardMaterial({map: plateTexture(), roughness: 0.6}),
  }
}
function mesh(geo, mat, x, y, z, parent, o = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z)
  if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz
  m.castShadow = o.cast !== false; m.receiveShadow = !!o.recv
  parent.add(m); return m
}
const at = (parent, obj, x = 0, y = 0, z = 0) => { obj.position.set(x, y, z); parent.add(obj); return obj } // NB: Object3D.add() returns the parent, so never chain .position off it
const box = (w, h, d, mat, x, y, z, p, o) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p, o)
const cyl = (r, h, mat, x, y, z, p, o, seg = 18) => mesh(new THREE.CylinderGeometry(r, r, h, seg), mat, x, y, z, p, o)
function wheel(kit, r, w) { // spins around x; spokes + a bright lug make the rotation visible
  const spin = new THREE.Group()
  cyl(r, w, kit.tire, 0, 0, 0, spin, {rz: Math.PI / 2}, 26)
  cyl(r * 0.62, w + 0.02, kit.rim, 0, 0, 0, spin, {rz: Math.PI / 2, cast: false}, 16)
  for (let i = 0; i < 5; i++) box(w + 0.04, r * 0.9, r * 0.11, kit.rim2, 0, 0, 0, spin, {rx: (i * Math.PI * 2) / 5, cast: false})
  mesh(new THREE.SphereGeometry(r * 0.09, 8, 6), kit.lug, 0, r * 0.5, 0, spin, {cast: false}).position.x = w / 2 + 0.01
  return spin
}
function glowSprite(kit, color, size, opacity, x, y, z, parent) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: kit.glowTex, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity}))
  s.scale.set(size, size, 1); s.position.set(x, y, z); parent.add(s); return s
}

function buildVehicle(kind, kit) {
  const S = SPECS[kind], {W, L} = S, tilt = new THREE.Group(), wheels = [], glows = []
  const frontZ = -L / 2, rearZ = L / 2
  const addWheel = (x, z, front, r = S.wr, w = 0.26) => {
    const pivot = new THREE.Group(); pivot.position.set(x, r, z); const spin = wheel(kit, r, w); pivot.add(spin); tilt.add(pivot)
    wheels.push({pivot, spin, front}); return pivot
  }
  const taillight = (x, y, z, w, h, d = 0.06) => { box(w, h, d, kit.tail, x, y, z, tilt, {cast: false}); glows.push(glowSprite(kit, 0xff2a1a, Math.max(w, h) * 3.2, 0.2, x, y, z + 0.08, tilt)) }
  const headlight = (x, y, z, w, h, d = 0.06) => box(w, h, d, kit.head, x, y, z, tilt, {cast: false})
  const plate = (x, y, z, w) => mesh(new THREE.PlaneGeometry(w, w * 0.3), kit.plate, x, y, z, tilt, {cast: false})
  const camera = {back: 6.2 + L * 0.62, up: 2.6 + S.H * 0.7, side: 1.6 + W * 0.3, look: S.H * 0.5 + 0.35}
  const zOf = sx => L / 2 - sx

  if (kind === 'ev') {
    const xr = 0.95, xf = 3.75
    const body = archedBody(L, 0.34, [xr, xf], 0.42, s => { s.quadraticCurveTo(L, 0.34, L, 0.52); s.lineTo(L - 0.02, 0.72); s.quadraticCurveTo(L - 0.1, 0.86, L - 0.7, 0.93); s.lineTo(L - 1.5, 0.96); s.lineTo(0.55, 0.98); s.quadraticCurveTo(0.08, 0.98, 0.04, 0.8); s.lineTo(0, 0.5); s.quadraticCurveTo(0, 0.34, 0.05, 0.34) })
    mesh(profileGeo(body, W, L), kit.paint(0xe7e1d2), 0, 0, 0, tilt)
    const cab = new THREE.Shape(); cab.moveTo(0.7, 0.97); cab.lineTo(1.35, 1.4); cab.lineTo(2.55, 1.43); cab.lineTo(3.3, 0.97); cab.closePath()
    mesh(profileGeo(cab, W * 0.84, L, 0.03), kit.glass, 0, 0, 0, tilt)
    box(W * 0.8, 0.05, 1.2, kit.paint(0xe7e1d2), 0, 1.43, zOf(1.95), tilt)
    box(W * 0.92, 0.18, L * 0.8, kit.black, 0, 0.25, 0, tilt, {cast: false})
    taillight(0, 0.84, rearZ + 0.02, W * 0.86, 0.07); taillight(W / 2 - 0.26, 0.72, rearZ + 0.02, 0.35, 0.16); taillight(-(W / 2 - 0.26), 0.72, rearZ + 0.02, 0.35, 0.16)
    headlight(W / 2 - 0.35, 0.72, frontZ - 0.01, 0.42, 0.09); headlight(-(W / 2 - 0.35), 0.72, frontZ - 0.01, 0.42, 0.09)
    plate(0, 0.52, rearZ + 0.04, 0.5)
    for (const s of [-1, 1]) box(0.1, 0.1, 0.18, kit.black, s * (W / 2 + 0.08), 1.0, zOf(3.2), tilt)
    for (const s of [-1, 1]) { addWheel(s * (W / 2 - 0.1), zOf(xr), false); addWheel(s * (W / 2 - 0.1), zOf(xf), true) }
  } else if (kind === 'suv') {
    const xr = 0.85, xf = 3.4, olive = kit.paint(0x4a5a3a)
    const body = archedBody(L, 0.42, [xr, xf], 0.5, s => { s.quadraticCurveTo(L, 0.42, L, 0.6); s.lineTo(L, 0.98); s.quadraticCurveTo(L, 1.08, L - 0.12, 1.1); s.lineTo(0.1, 1.14); s.quadraticCurveTo(0, 1.14, 0, 1.02); s.lineTo(0, 0.62); s.quadraticCurveTo(0, 0.42, 0.05, 0.42) })
    mesh(profileGeo(body, W, L), olive, 0, 0, 0, tilt)
    const cab = new THREE.Shape(); cab.moveTo(0.12, 1.14); cab.lineTo(0.18, 1.78); cab.lineTo(2.7, 1.8); cab.lineTo(3.2, 1.14); cab.closePath()
    mesh(profileGeo(cab, W * 0.86, L, 0.03), kit.glass, 0, 0, 0, tilt)
    box(W * 0.88, 0.06, 2.52, olive, 0, 1.83, zOf(1.44), tilt)
    for (let i = 0; i < 4; i++) box(W * 0.8, 0.04, 0.05, kit.black, 0, 1.89, zOf(0.5 + i * 0.7), tilt, {cast: false})
    box(W * 0.96, 0.2, 0.2, kit.black, 0, 0.5, rearZ + 0.04, tilt); box(W * 0.96, 0.2, 0.2, kit.black, 0, 0.5, frontZ - 0.04, tilt)
    box(W * 0.9, 0.18, L * 0.8, kit.black, 0, 0.32, 0, tilt, {cast: false})
    cyl(0.36, 0.26, kit.tire, 0, 0.98, rearZ + 0.15, tilt, {rx: Math.PI / 2}, 22); cyl(0.17, 0.28, olive, 0, 0.98, rearZ + 0.15, tilt, {rx: Math.PI / 2}, 14) // spare wheel on the tailgate
    taillight(W / 2 - 0.1, 0.78, rearZ + 0.02, 0.12, 0.28); taillight(-(W / 2 - 0.1), 0.78, rearZ + 0.02, 0.12, 0.28)
    for (const s of [-1, 1]) cyl(0.13, 0.08, kit.head, s * 0.62, 0.86, frontZ - 0.02, tilt, {rx: Math.PI / 2, cast: false}, 14)
    plate(0, 0.5, rearZ + 0.15, 0.44)
    for (const s of [-1, 1]) { addWheel(s * (W / 2 - 0.12), zOf(xr), false, S.wr, 0.3); addWheel(s * (W / 2 - 0.12), zOf(xf), true, S.wr, 0.3) }
  } else if (kind === 'bus') {
    const body = kit.paint(0x7a2a1d), cream = kit.std(0xf6ecd8, 0.6), gold = kit.std(0xc9a45c, 0.5, 0.4)
    box(W, 2.75, L, body, 0, 0.35 + 1.375, 0, tilt)
    box(W + 0.02, 0.22, L, cream, 0, 1.3, 0, tilt, {cast: false}); box(W + 0.03, 0.07, L, gold, 0, 1.58, 0, tilt, {cast: false})
    box(W * 0.92, 0.12, L * 0.98, kit.std(0xd8d2c4, 0.6), 0, 3.16, 0, tilt)
    box(W + 0.01, 0.95, L * 0.82, kit.glass, 0, 2.3, 0.2, tilt, {cast: false})
    for (let i = 0; i < 9; i++) box(W + 0.025, 0.97, 0.07, body, 0, 2.3, -L * 0.41 + 0.2 + i * (L * 0.82 / 8), tilt, {cast: false})
    box(W * 0.9, 1.1, 0.05, kit.glass, 0, 2.35, frontZ - 0.01, tilt, {cast: false}); box(W * 0.8, 0.85, 0.05, kit.glass, 0, 2.45, rearZ + 0.03, tilt, {cast: false})
    box(W * 0.98, 0.28, 0.22, kit.black, 0, 0.55, rearZ + 0.05, tilt); box(W * 0.98, 0.28, 0.22, kit.black, 0, 0.55, frontZ - 0.05, tilt)
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45), new THREE.MeshStandardMaterial({map: bannerTexture('SAFAR', '#f2a33a', '#2a1008', 78), roughness: 0.6})); sign.position.set(0, 2.9, rearZ + 0.04); tilt.add(sign)
    taillight(W / 2 - 0.2, 0.95, rearZ + 0.02, 0.26, 0.4); taillight(-(W / 2 - 0.2), 0.95, rearZ + 0.02, 0.26, 0.4)
    headlight(W / 2 - 0.3, 0.85, frontZ - 0.02, 0.36, 0.3); headlight(-(W / 2 - 0.3), 0.85, frontZ - 0.02, 0.36, 0.3)
    plate(0, 0.95, rearZ + 0.04, 0.7)
    for (const z of [-3.6, 3.3]) for (const s of [-1, 1]) { addWheel(s * (W / 2 - 0.15), z, z < 0, S.wr, 0.34); box(0.12, 0.12, 1.5, kit.black, s * (W / 2 + 0.01), 1.12, z, tilt, {cast: false}) }
  } else if (kind === 'truck') {
    const cabP = kit.paint(0xa8452f), grey = kit.paint(0x3a3f4b, {metalness: 0.3, roughness: 0.6})
    box(W * 0.96, 2.2, 2.3, cabP, 0, 0.75 + 1.1, frontZ + 1.15, tilt)
    box(W * 0.9, 0.9, 0.05, kit.glass, 0, 2.35, frontZ - 0.01, tilt, {cast: false}); box(0.05, 0.8, 1.2, kit.glass, W * 0.48 + 0.01, 2.3, frontZ + 1.2, tilt, {cast: false}); box(0.05, 0.8, 1.2, kit.glass, -(W * 0.48 + 0.01), 2.3, frontZ + 1.2, tilt, {cast: false})
    box(W, 2.6, 7.1, grey, 0, 1 + 1.3, rearZ - 3.55, tilt)
    for (let i = 0; i < 12; i++) box(W + 0.02, 2.5, 0.05, kit.std(0x2a2e38, 0.7), 0, 2.3, rearZ - 7 + i * 0.6, tilt, {cast: false})
    box(W * 0.8, 0.3, L * 0.9, kit.black, 0, 0.75, 0, tilt, {cast: false}); box(W * 0.98, 0.22, 0.2, kit.black, 0, 0.85, rearZ + 0.02, tilt)
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.52), new THREE.MeshStandardMaterial({map: bannerTexture('HORN OK PLEASE', '#1a1208', '#ffd24a', 52), roughness: 0.6})); board.position.set(0, 2.95, rearZ + 0.02); tilt.add(board)
    taillight(W / 2 - 0.14, 1.2, rearZ + 0.02, 0.2, 0.3); taillight(-(W / 2 - 0.14), 1.2, rearZ + 0.02, 0.2, 0.3)
    headlight(W / 2 - 0.3, 1.0, frontZ - 0.02, 0.4, 0.22); headlight(-(W / 2 - 0.3), 1.0, frontZ - 0.02, 0.4, 0.22)
    plate(0, 1.3, rearZ + 0.04, 0.6)
    for (const s of [-1, 1]) { addWheel(s * (W / 2 - 0.12), frontZ + 1.15, true, S.wr, 0.34); addWheel(s * (W / 2 - 0.12), rearZ - 2.3, false, S.wr, 0.34); addWheel(s * (W / 2 - 0.12), rearZ - 0.95, false, S.wr, 0.34); box(0.04, 0.4, 0.5, kit.black, s * (W / 2 - 0.1), 0.55, rearZ - 0.25, tilt, {cast: false}) }
  } else { // bike
    const red = kit.paint(0xa8452f), dark = kit.std(0x15151a, 0.6, 0.4), jacket = kit.std(0x1d2b3a, 0.8, 0.05)
    addWheel(0, rearZ - 0.3, false, S.wr, 0.16)
    const steer = new THREE.Group(); steer.position.set(0, 0.7, frontZ + 0.4); tilt.add(steer)
    const fw = new THREE.Group(); fw.position.set(0, S.wr - 0.7, 0); const fspin = wheel(kit, S.wr, 0.14); fw.add(fspin); steer.add(fw); wheels.push({pivot: steer, spin: fspin, front: true})
    for (const s of [-1, 1]) cyl(0.025, 0.85, kit.chrome, s * 0.09, 0.05, -0.02, steer, {rx: -0.35}, 8)
    box(0.7, 0.04, 0.04, kit.black, 0, 0.5, -0.12, steer); mesh(new THREE.SphereGeometry(0.13, 12, 10), kit.head, 0, 0.35, -0.2, steer, {cast: false})
    box(0.34, 0.34, 0.6, dark, 0, 0.55, 0.0, tilt); mesh(new THREE.CapsuleGeometry(0.15, 0.4, 4, 10), red, 0, 0.98, frontZ + 0.95, tilt, {rx: Math.PI / 2})
    box(0.3, 0.1, 0.7, dark, 0, 0.88, rearZ - 0.55, tilt); box(0.24, 0.06, 0.5, red, 0, 0.82, rearZ - 0.15, tilt)
    for (const s of [-1, 1]) cyl(0.04, 0.9, kit.chrome, s * 0.17, 0.36, rearZ - 0.55, tilt, {rx: Math.PI / 2}, 10)
    taillight(0, 0.84, rearZ + 0.1, 0.16, 0.08); plate(0, 0.68, rearZ + 0.1, 0.3)
    mesh(new THREE.CapsuleGeometry(0.17, 0.42, 4, 10), jacket, 0, 1.18, rearZ - 0.75, tilt, {rx: -0.5}) // rider torso, leaning forward
    mesh(new THREE.SphereGeometry(0.17, 14, 12), kit.std(0xf6ecd8, 0.4, 0.2), 0, 1.58, rearZ - 0.95, tilt)
    for (const s of [-1, 1]) { cyl(0.045, 0.8, jacket, s * 0.25, 1.15, -0.28, tilt, {rx: Math.PI / 2}, 8); cyl(0.07, 0.55, jacket, s * 0.2, 0.78, rearZ - 0.65, tilt, {rx: -0.2}, 8) }
    camera.back = 7.4; camera.up = 3.3; camera.side = 1.4
  }
  return {tilt, wheels, glows, W, L, H: S.H, wr: S.wr, camera}
}

// ---------- scene ----------------------------------------------------------------------------------------------
export function createDriveScene({canvas, vehicle, input, onFrame, reduceMotion = false}) {
  const kind = SPECS[vehicle] ? vehicle : 'bus', T = THEMES[kind]
  const mobile = (window.matchMedia && window.matchMedia('(pointer:coarse)').matches) || Math.min(window.innerWidth, window.innerHeight) < 700
  const renderer = new THREE.WebGLRenderer({canvas, antialias: !mobile, powerPreference: 'high-performance'})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2))
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05
  const scene = new THREE.Scene(), textures = [], track = t => { textures.push(t); return t }
  scene.fog = new THREE.FogExp2(T.fog, 0.0085)
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 800)

  const glowTex = track(glowTexture()), shadowTex = track(shadowTexture())
  const env = track(envTexture(T)), pmrem = new THREE.PMREMGenerator(renderer), envRT = pmrem.fromEquirectangular(env)
  scene.environment = envRT.texture; scene.environmentIntensity = 0.6; pmrem.dispose()

  const dome = skyDome(T); scene.add(dome)
  const starGeo = new THREE.BufferGeometry(), sp = []
  for (let i = 0; i < (mobile ? 160 : 320); i++) { const a = Math.random() * Math.PI * 2, e = Math.acos(rnd(0.05, 1)), r = 450; sp.push(Math.sin(e) * Math.cos(a) * r, Math.cos(e) * r, Math.sin(e) * Math.sin(a) * r) }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3))
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: T.sun ? 0.2 : 0.8, depthWrite: false}))
  stars.frustumCulled = false; stars.renderOrder = -1; scene.add(stars)
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: T.moon, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false}))
  moon.scale.set(T.sun ? 140 : 30, T.sun ? 140 : 30, 1); moon.renderOrder = -1; scene.add(moon)

  scene.add(new THREE.HemisphereLight(T.hemi[0], T.hemi[1], T.hemi[2]))
  const sun = new THREE.DirectionalLight(T.moon, 0.9); sun.position.set(-14, 22, 10); sun.castShadow = true
  sun.shadow.mapSize.set(mobile ? 512 : 1024, mobile ? 512 : 1024)
  Object.assign(sun.shadow.camera, {left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70}); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02
  scene.add(sun); scene.add(sun.target)

  const roadTex = track(roadTexture(T, renderer))
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF * 2, LEN).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: roadTex, roughness: 0.82, metalness: 0.05}))
  road.position.set(0, 0, NEAR - LEN / 2); road.receiveShadow = true; scene.add(road)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, LEN).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: T.ground, roughness: 1}))
  ground.position.set(0, -0.02, NEAR - LEN / 2); ground.receiveShadow = true; scene.add(ground)

  // vehicle
  const kit = makeKit(mobile, glowTex), car = buildVehicle(kind, kit), root = new THREE.Group(); root.add(car.tilt); scene.add(root)
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(car.W * 1.5, car.L * 1.05).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: shadowTex, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}))
  blob.position.y = 0.03; root.add(blob)
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: glowTex, color: 0xffe6b0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.4, polygonOffset: true, polygonOffsetFactor: -3}))
  pool.position.set(0, 0.04, -car.L / 2 - 11); root.add(pool) // headlight light-pool on the tarmac
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 16, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0, -8), new THREE.MeshBasicMaterial({color: 0xfff0c8, transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false}))
  beam.position.set(0, 0.8, -car.L / 2); root.add(beam)
  const spot = new THREE.SpotLight(0xfff0d0, HEADLIGHT_POWER, 70, 0.4, 0.8, 1.5); spot.position.set(0, 0.8, -car.L / 2 + 0.2); spot.target.position.set(0, 0, -30); root.add(spot); root.add(spot.target)

  // scrolling roadside objects (recycled; nothing is spawned or removed after setup)
  const movers = [], addMover = (o, z, reset) => { o.position.z = z; scene.add(o); movers.push({o, z, reset}) }
  const std = (c, r = 0.8, m = 0.1, e = {}) => new THREE.MeshStandardMaterial({color: c, roughness: r, metalness: m, ...e})
  const poleMat = std(0x2a2d36, 0.6, 0.6), lampMat = new THREE.MeshStandardMaterial({color: 0x332a10, emissive: 0xffd28a, emissiveIntensity: 2.4}), reflMat = new THREE.MeshStandardMaterial({color: 0x331a00, emissive: 0xffa020, emissiveIntensity: 1.6}), postMat = std(0xe8e4d8, 0.6)
  const poleGeo = new THREE.CylinderGeometry(0.09, 0.12, 7.5, 8), armGeo = new THREE.BoxGeometry(2.4, 0.1, 0.1), headGeo = new THREE.BoxGeometry(0.7, 0.12, 0.34)
  const poolGeo = new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), poolMat = new THREE.MeshBasicMaterial({map: glowTex, color: 0xffd28a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.22})
  const lamp = side => {
    const g = new THREE.Group(); g.position.x = side * (ROAD_HALF + 1)
    at(g, Object.assign(new THREE.Mesh(poleGeo, poleMat), {castShadow: true}), 0, 3.75, 0)
    at(g, new THREE.Mesh(armGeo, poleMat), -side * 1.1, 7.5, 0)
    at(g, new THREE.Mesh(headGeo, lampMat), -side * 2.2, 7.42, 0)
    at(g, new THREE.Mesh(poolGeo, poolMat), -side * 2.2, 0.05, 0)
    const halo = at(g, new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: 0xffd28a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.5})), -side * 2.2, 7.3, 0)
    halo.scale.set(4.5, 4.5, 1)
    return g
  }
  for (let i = 0; i < Math.floor(SPAN / 32); i++) { addMover(lamp(-1), NEAR - 4 - i * 32); addMover(lamp(1), NEAR - 20 - i * 32) }
  const postGeo = new THREE.BoxGeometry(0.12, 0.9, 0.12), reflGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14)
  const post = side => { const g = new THREE.Group(); g.position.x = side * (ROAD_HALF + 0.4); at(g, new THREE.Mesh(postGeo, postMat), 0, 0.45, 0); at(g, new THREE.Mesh(reflGeo, reflMat), 0, 0.78, 0); return g }
  for (let i = 0; i < Math.floor(SPAN / 12); i++) { addMover(post(-1), NEAR - i * 12); addMover(post(1), NEAR - 6 - i * 12) }

  const trunkMat = std(0x2a1c12, 0.9), pineMat = std(T.snow ? 0x1c3a2c : 0x14301f, 0.9), leafMat = std(0x1d3a22, 0.9)
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.4, 6), coneGeo = [new THREE.ConeGeometry(1.5, 2.6, 7), new THREE.ConeGeometry(1.15, 2.2, 7), new THREE.ConeGeometry(0.8, 1.8, 7)], blobGeo = new THREE.IcosahedronGeometry(1.7, 0)
  const tree = () => {
    const g = new THREE.Group(), s = rnd(0.8, 1.5), pine = T.pines || Math.random() < 0.5
    at(g, Object.assign(new THREE.Mesh(trunkGeo, trunkMat), {castShadow: true}), 0, 0.7, 0)
    if (pine) coneGeo.forEach((cg, i) => at(g, Object.assign(new THREE.Mesh(cg, pineMat), {castShadow: true}), 0, 2.1 + i * 1.5, 0))
    else { const c = at(g, Object.assign(new THREE.Mesh(blobGeo, leafMat), {castShadow: true}), 0, 2.9, 0); c.scale.set(1, 0.8, 1) }
    g.scale.setScalar(s); return g
  }
  const placeTree = m => { m.o.position.x = (Math.random() < 0.5 ? -1 : 1) * (ROAD_HALF + 2.8 + Math.random() * 3.7); m.o.rotation.y = Math.random() * 6 }
  for (let i = 0; i < (mobile ? 22 : 40); i++) { const t = tree(); addMover(t, NEAR - Math.random() * SPAN, placeTree); placeTree({o: t}) }

  if (T.dhaba) { // roadside dhabas: always well beyond the road edge (near wall >= 8 m out), spaced along the road, never on the tarmac
    const wall = std(0xb89c70, 0.9), roofM = std(0x4a2a1c, 0.9), winM = new THREE.MeshStandardMaterial({color: 0x2a1c08, emissive: 0xffc060, emissiveIntensity: 1.8}), bedM = std(0x6a4a2a, 0.9)
    const signTex = track(bannerTexture('ढाबा · DHABA', '#5f2118', '#f6ecd8', 58)), signM = new THREE.MeshStandardMaterial({map: signTex, emissive: 0x442211, emissiveMap: signTex, emissiveIntensity: 0.8})
    const dhaba = side => {
      const g = new THREE.Group(), body = at(g, new THREE.Mesh(new THREE.BoxGeometry(9, 3, 6), wall), 0, 1.5, 0); body.castShadow = body.receiveShadow = true
      at(g, new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.25, 7.4), roofM), 0, 3.15, 0)
      for (const x of [-2.6, 2.6]) at(g, new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), winM), x, 1.7, 3.01)
      at(g, new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), signM), 0, 3.9, 3.0)
      for (const x of [-3, 3]) at(g, new THREE.Mesh(new THREE.BoxGeometry(2, 0.35, 1), bedM), x, 0.3, 4.4)
      g.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; g.position.x = side * (ROAD_HALF + 11); return g
    }
    const n = mobile ? 3 : 4
    for (let i = 0; i < n; i++) addMover(dhaba(i % 2 ? 1 : -1), NEAR - 30 - i * (SPAN / n))
  }
  if (T.city) { // far skyline for the EV night (well off the road)
    const variants = [24, 36, 52].map((h, i) => { const wt = track(textTexture(64, 128, (g, w, hh) => { g.fillStyle = '#050a14'; g.fillRect(0, 0, w, hh); for (let y = 6; y < hh; y += 12) for (let x = 6; x < w; x += 12) { g.fillStyle = Math.random() < 0.45 ? (i % 2 ? '#22d3ee' : '#ffd28a') : '#0a1424'; g.fillRect(x, y, 5, 6) } })); wt.repeat.set(2, h / 12); wt.wrapS = wt.wrapT = THREE.RepeatWrapping
      return {geo: new THREE.BoxGeometry(9, h, 9), mat: new THREE.MeshStandardMaterial({color: 0x081326, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 0.9, roughness: 0.8}), h} })
    const placeB = m => { m.o.position.x = (Math.random() < 0.5 ? -1 : 1) * (ROAD_HALF + 26 + Math.random() * 30) }
    for (let i = 0; i < (mobile ? 12 : 20); i++) { const v = variants[i % 3], b = new THREE.Mesh(v.geo, v.mat); b.position.y = v.h / 2; const g = new THREE.Group(); g.add(b); addMover(g, NEAR - Math.random() * SPAN, placeB); placeB({o: g}) }
  }
  const mountMat = new THREE.MeshBasicMaterial({color: T.mount, fog: false}), capMat = new THREE.MeshBasicMaterial({color: 0xe6edf8, fog: false})
  for (let i = 0; i < 16; i++) { // distant mountains (static, unfogged silhouettes)
    const r = rnd(60, 110), h = rnd(50, 110), g = new THREE.Group()
    at(g, new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mountMat), 0, h / 2, 0)
    if (T.snow) at(g, new THREE.Mesh(new THREE.ConeGeometry(r * 0.4, h * 0.4, 6), capMat), 0, h * 0.8, 0)
    g.position.set(lerp(-420, 420, i / 15) + rnd(-20, 20), 0, -380 + rnd(-30, 20)); scene.add(g)
  }
  let flakes = null
  if (T.snow) { const n = mobile ? 150 : 320, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set([rnd(-30, 30), rnd(0, 18), rnd(-60, 10)], i * 3)
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); flakes = new THREE.Points(geo, new THREE.PointsMaterial({color: 0xffffff, size: 0.14, transparent: true, opacity: 0.75, depthWrite: false})); flakes.frustumCulled = false; scene.add(flakes) }
  let streaks = null
  if (!reduceMotion) { const n = mobile ? 30 : 60, pos = new Float32Array(n * 6), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const info = Array.from({length: n}, () => ({x: (Math.random() < 0.5 ? -1 : 1) * rnd(2.5, 11), y: rnd(0.4, 6), z: rnd(-70, 8)}))
    streaks = {n, pos, geo, info, line: new THREE.LineSegments(geo, new THREE.LineBasicMaterial({color: 0xf6ecd8, transparent: true, opacity: 0, depthWrite: false, fog: false}))}; streaks.line.frustumCulled = false; scene.add(streaks.line) }

  // state + loop
  const st = createState(kind), cam = {pos: new THREE.Vector3(0, 4, 10), look: new THREE.Vector3(0, 1, -10), fov: 60}, want = new THREE.Vector3(), aim = new THREE.Vector3()
  let brakeLevel = 0, dist = 0, last = performance.now(), raf = 0, disposed = false, lastHud = 0, w = 1, h = 1
  const usable = ROAD_HALF - car.W / 2 - 0.35

  const fovFor = (aspect, speedN) => clamp((2 * Math.atan(Math.tan((62 * Math.PI) / 360) / Math.max(aspect, 0.01)) * 180) / Math.PI, 56, 88) + (reduceMotion ? 0 : speedN * 9)
  const resize = () => {
    const p = canvas.parentElement; w = Math.max(1, (p && p.clientWidth) || window.innerWidth); h = Math.max(1, (p && p.clientHeight) || window.innerHeight)
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix()
  }
  resize()
  let ro = null
  if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) { ro = new ResizeObserver(resize); ro.observe(canvas.parentElement) } else window.addEventListener('resize', resize)
  const onLost = e => { e.preventDefault(); onFrame && onFrame({lost: true}) }
  canvas.addEventListener('webglcontextlost', onLost)

  const frame = now => {
    if (disposed) return
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    stepVehicle(st, input.current, dt)
    const d = (st.speed * KMH / 3.6) * dt, speedN = st.speed / (st.P.max / KMH)
    dist += d
    for (const m of movers) { m.z += d; if (m.z > NEAR) { m.z -= SPAN; if (m.reset) m.reset(m) } m.o.position.z = m.z }
    roadTex.offset.y = (roadTex.offset.y + d / TILE) % 1

    const xw = (st.x / EDGE) * usable
    root.position.x = xw
    const bump = (Math.sin(dist * 1.9) * 0.6 + Math.sin(dist * 0.71 + 1.3) * 0.4) * 0.016 * clamp(speedN * 1.5, 0, 1) // uneven tarmac
    car.tilt.position.y = bump; car.tilt.rotation.z = -st.roll + bump * 0.4; car.tilt.rotation.x = -st.pitch + bump * 0.3
    const spinStep = d / car.wr
    for (const wl of car.wheels) { wl.spin.rotation.x -= spinStep; if (wl.front) wl.pivot.rotation.y = -st.wheelAngle }
    brakeLevel = damp(brakeLevel, st.braking ? 1 : 0, 18, dt)
    kit.tail.emissiveIntensity = lerp(0.7, 3.4, brakeLevel); for (const gl of car.glows) gl.material.opacity = lerp(0.2, 0.8, brakeLevel)
    sun.position.set(xw - 14, 22, 10); sun.target.position.set(xw, 0, 0)

    const C = car.camera, back = C.back + speedN * car.L * 0.3 - (st.braking ? 0.6 : 0)
    want.set(xw * 0.72 + C.side, C.up, back); aim.set(xw * 0.85, C.look, -(10 + speedN * 10))
    cam.pos.x = damp(cam.pos.x, want.x, 4, dt); cam.pos.y = damp(cam.pos.y, want.y, 3, dt); cam.pos.z = damp(cam.pos.z, want.z, 2.6, dt)
    cam.look.x = damp(cam.look.x, aim.x, 6, dt); cam.look.y = damp(cam.look.y, aim.y, 6, dt); cam.look.z = damp(cam.look.z, aim.z, 4, dt)
    camera.position.copy(cam.pos); camera.lookAt(cam.look)
    const fov = fovFor(w / h, clamp(speedN, 0, 1)); cam.fov = damp(cam.fov, fov, 3, dt)
    if (Math.abs(camera.fov - cam.fov) > 0.05) { camera.fov = cam.fov; camera.updateProjectionMatrix() }

    dome.position.copy(camera.position); stars.position.copy(camera.position)
    moon.position.set(camera.position.x - 120, camera.position.y + (T.sun ? 40 : 190), camera.position.z - (T.sun ? 420 : 330))
    if (flakes) { const p = flakes.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - 2.2 * dt, z = p.getZ(i) + d; if (y < 0) y += 18; if (z > 10) z -= 70; p.setY(i, y); p.setZ(i, z) } p.needsUpdate = true; flakes.position.set(xw, 0, 0) }
    if (streaks) {
      const p = streaks.geo.attributes.position, len = 1 + speedN * 5
      streaks.info.forEach((s, i) => { s.z += d * 1.4; if (s.z > 8) { s.z = rnd(-75, -50); s.x = (Math.random() < 0.5 ? -1 : 1) * rnd(2.5, 11) } p.setXYZ(i * 2, s.x + xw * 0.7, s.y, s.z); p.setXYZ(i * 2 + 1, s.x + xw * 0.7, s.y, s.z - len) })
      p.needsUpdate = true; streaks.line.material.opacity = clamp((speedN - 0.45) * 0.7, 0, 0.3)
    }
    renderer.render(scene, camera)
    if (onFrame && now - lastHud > 120) { lastHud = now; onFrame({kmh: Math.round(st.speed * KMH), braking: st.braking, blur: clamp((speedN - 0.5) * 1.2, 0, 0.6)}) }
  }
  raf = requestAnimationFrame(frame)

  const dispose = () => {
    if (disposed) return
    disposed = true; cancelAnimationFrame(raf)
    if (ro) ro.disconnect(); else window.removeEventListener('resize', resize)
    canvas.removeEventListener('webglcontextlost', onLost)
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { if (x.map) x.map.dispose(); if (x.emissiveMap) x.emissiveMap.dispose(); x.dispose() }) })
    textures.forEach(t => t.dispose()); envRT.dispose(); renderer.dispose()
    try { renderer.forceContextLoss() } catch { /* already lost */ } // frees the GPU context; the canvas must not be reused afterwards (Drive3D remounts it)
  }
  return {dispose, resize}
}
