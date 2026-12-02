// Real 3D cabin interiors (dashboard, steering wheel, seat, pillars, mirrors, wipers, instrument cluster with 3D needles).
// Local axes match the exterior: x right (driver sits on the right), y up, forward = -z, origin on the ground.
import * as THREE from 'three'
import { CONFIGS } from './vehicleConfigs.js'
import { box, cyl, prism, slab, std, mesh } from './vehicles3d.js'
import { dialTexture, screenCanvas } from './textures.js'
const FOV = { ev: 72, suv: 72, truck: 78, bus: 78, bike: 75 }
// per vehicle numbers: eye, wheel (pos, radius, tilt, flat), dash profile (z,y) + width, windshield base/top, dials, extras
const SPEC = {
  ev:    { eye: [0.4, 1.17, 0.12], wheel: { p: [0.4, 0.9, -0.42], r: 0.19, tilt: 0.45 }, dash: [[-0.95, 0.62], [-0.95, 0.93], [-0.52, 0.99], [-0.24, 0.9], [-0.24, 0.62]], ws: [[-0.95, 0.93], [-0.25, 1.4]], pillarX: 0.88, hood: [[-0.95, 0.93], [-2.12, 0.82]], dials: [], screens: [{ p: [0.4, 1.0, -0.6], s: [0.3, 0.1], rx: -0.9, id: 'cluster' }, { p: [0, 0.97, -0.5], s: [0.4, 0.22], rx: -0.8, id: 'center' }], mirror: [0, 1.32, -0.5], sideMir: 1.08, sideMirZ: -0.72 },
  suv:   { eye: [0.4, 1.34, 0.15], wheel: { p: [0.4, 1.02, -0.46], r: 0.2, tilt: 0.4 }, dash: [[-1.0, 0.66], [-1.0, 1.08], [-0.55, 1.16], [-0.25, 1.02], [-0.25, 0.66]], ws: [[-1.0, 1.08], [-0.4, 1.72]], pillarX: 0.9, hood: [[-1.0, 1.08], [-2.2, 1.0]], dials: [{ p: [0.46, 1.15, -0.62], r: 0.055, kind: 'speed' }, { p: [0.34, 1.15, -0.62], r: 0.05, kind: 'rpm' }], screens: [{ p: [0, 1.1, -0.5], s: [0.26, 0.14], rx: -0.9, id: 'center' }], mirror: [0, 1.62, -0.45], sideMir: 1.1, sideMirZ: -0.8, stick: [0.05, 0.78, 0.05] },
  truck: { eye: [0.55, 2.55, -3.15], wheel: { p: [0.55, 1.95, -3.62], r: 0.27, tilt: 0.2 }, dash: [[-3.95, 1.55], [-3.95, 2.12], [-3.62, 2.2], [-3.4, 2.0], [-3.4, 1.55]], ws: [[-4.0, 2.35], [-3.45, 3.05]], pillarX: 1.12, dials: [{ p: [0.7, 2.14, -3.78], r: 0.07, kind: 'speed' }, { p: [0.52, 2.14, -3.78], r: 0.06, kind: 'rpm' }], screens: [{ p: [0.05, 2.1, -3.7], s: [0.2, 0.08], rx: -0.7, id: 'center' }], mirror: [0, 3.0, -3.4], sideMir: 1.4, sideMirZ: -3.9, stick: [0.1, 1.5, -3.2], tassels: [-4.0, 3.0] },
  bus:   { eye: [0.55, 2.5, -4.55], wheel: { p: [0.55, 1.82, -5.0], r: 0.3, tilt: 0.18 }, dash: [[-5.5, 1.4], [-5.5, 1.98], [-5.05, 2.06], [-4.8, 1.85], [-4.8, 1.4]], ws: [[-5.6, 1.9], [-5.55, 3.2]], pillarX: 1.15, dials: [{ p: [0.7, 2.06, -5.15], r: 0.07, kind: 'speed' }, { p: [0.52, 2.06, -5.15], r: 0.06, kind: 'rpm' }], screens: [{ p: [0.05, 2.0, -5.1], s: [0.2, 0.08], rx: -0.7, id: 'center' }], mirror: [0, 3.15, -5.3], sideMir: 1.45, sideMirZ: -5.4, stick: [0.1, 1.4, -4.6], tassels: [-5.55, 3.2] },
  bike:  { eye: [0, 1.62, 0.2], wheel: null, dials: [{ p: [0, 1.14, -0.52], r: 0.06, kind: 'speed' }], screens: [{ p: [0, 1.11, -0.46], s: [0.1, 0.04], rx: -0.9, id: 'cluster' }], sideMirX: 0.3 },
}
const baseMats = () => ({ dash: std({ color: '#1b1d23', roughness: 0.55, metalness: 0.15, envMapIntensity: 0.6 }), trim: std({ color: '#2a2d36', roughness: 0.4, metalness: 0.4, envMapIntensity: 0.9 }), seat: std({ color: '#2b2118', roughness: 0.8 }), leather: std({ color: '#0f0f12', roughness: 0.45 }), metal: std({ color: '#b9bfca', metalness: 1, roughness: 0.25, envMapIntensity: 1.2 }), needle: std({ color: '#ff7a2a', emissive: '#ff5a10', emissiveIntensity: 1.5 }), glow: std({ color: '#103040', emissive: '#7ee8ff', emissiveIntensity: 0.8 }), warm: std({ color: '#2a1d10', emissive: '#ffb36b', emissiveIntensity: 0.6 }) })
export function buildCabin(kind) {
  const C = CONFIGS[kind], S = SPEC[kind], M = baseMats(), group = new THREE.Group(), parts = { needles: {}, wipers: [], mirrors: [], screens: {}, sway: [], fov: FOV[kind], eye: new THREE.Vector3(...S.eye), kind }
  const add = (o) => { group.add(o); return o }
  if (kind !== 'bike') {
    const W = C.W - 0.12
    add(prism(S.dash, W, M.dash, 0.03))
    // A-pillars, roof header, door sills, floor, seat
    const [b0, t0] = S.ws, len = Math.hypot(t0[0] - b0[0], t0[1] - b0[1]), ang = Math.atan2(t0[1] - b0[1], t0[0] - b0[0])
    ;[-1, 1].forEach((sd) => { const p = box(0.09, 0.07, len, M.trim, sd * S.pillarX, (b0[1] + t0[1]) / 2, (b0[0] + t0[0]) / 2); p.rotation.x = -ang; add(p) })
    add(box(W, 0.06, 0.45, M.trim, 0, t0[1] + 0.02, t0[0] + 0.1))
    add(box(C.W - 0.1, 0.05, 2.2, M.dash, 0, 0.2, S.eye[2] + 0.3))
    const sx = S.eye[0]; add(box(0.5, 0.12, 0.5, M.seat, sx, S.eye[1] - 0.62, S.eye[2] + 0.28)); add(box(0.5, 0.65, 0.12, M.seat, sx, S.eye[1] - 0.32, S.eye[2] + 0.56)); add(box(0.24, 0.16, 0.1, M.seat, sx, S.eye[1] - 0.02, S.eye[2] + 0.64))
    if (S.hood) add(slab(S.hood[0], S.hood[1], W, 0.05, std({ color: kind === 'ev' ? '#e7e1d2' : '#4a5a3a', metalness: 0.55, roughness: 0.3, envMapIntensity: 1.1 }), 0.03))
    // steering wheel: column + rotor (rim torus, hub, spokes)
    const w = S.wheel, wg = add(new THREE.Group()); wg.position.set(...w.p); wg.rotation.x = -w.tilt
    const col = cyl(0.035, 0.035, 0.4, 10, M.leather, 0, 0, -0.2, Math.PI / 2); wg.add(col)
    const rotor = new THREE.Group(); wg.add(rotor); parts.steering = rotor
    rotor.add(mesh(new THREE.TorusGeometry(w.r, w.r * 0.11, 12, 36), M.leather), cyl(w.r * 0.2, w.r * 0.22, 0.05, 14, M.trim, 0, 0, 0, Math.PI / 2))
    for (let i = 0; i < 3; i++) { const sp = box(w.r * 0.9, w.r * 0.1, 0.03, M.leather); sp.rotation.z = (i * 2 * Math.PI) / 3 + Math.PI / 2; sp.position.set(Math.cos(sp.rotation.z) * w.r * 0.45, Math.sin(sp.rotation.z) * w.r * 0.45, 0); rotor.add(sp) }
    // mirrors: rear-view + two side mirrors (screens fed by render targets, see Drive3D)
    const rim = (x, y, z, mw, mh, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), new THREE.MeshBasicMaterial({ color: '#10151c' })); m.position.set(x, y, z); m.rotation.y = ry; const fr = box(mw + 0.03, mh + 0.03, 0.02, M.trim, x, y, z - 0.012); fr.rotation.y = ry; add(fr); add(m); return m }
    parts.mirrors.push({ id: 'rear', mesh: rim(S.mirror[0], S.mirror[1], S.mirror[2], 0.26, 0.07, 0), pos: new THREE.Vector3(S.mirror[0], S.mirror[1], S.mirror[2]), yaw: 0, fov: 38, size: [256, 80] })
    parts.mirrors.push({ id: 'left', mesh: rim(-S.sideMir, 1.0 + (kind === 'truck' || kind === 'bus' ? 1.2 : 0), S.sideMirZ, 0.16, 0.12, 0.35), pos: new THREE.Vector3(-S.sideMir - 0.05, 1.0 + (kind === 'truck' || kind === 'bus' ? 1.2 : 0), S.sideMirZ), yaw: -0.18, fov: 42, size: [128, 96] })
    parts.mirrors.push({ id: 'right', mesh: rim(S.sideMir, 1.0 + (kind === 'truck' || kind === 'bus' ? 1.2 : 0), S.sideMirZ, 0.16, 0.12, -0.35), pos: new THREE.Vector3(S.sideMir + 0.05, 1.0 + (kind === 'truck' || kind === 'bus' ? 1.2 : 0), S.sideMirZ), yaw: 0.18, fov: 42, size: [128, 96] })
    parts.mirrors.forEach((m) => { m.mesh.userData.mirrorId = m.id })
    // wipers on the windshield plane
    const wp = new THREE.Group(); wp.position.set(0, (b0[1] + t0[1]) / 2 - (t0[1] - b0[1]) * 0.35, (b0[0] + t0[0]) / 2 + 0.02); wp.rotation.x = -ang; add(wp)
    if (kind !== 'bike') [-0.3, 0.3].forEach((x) => { const pv = new THREE.Group(); pv.position.set(x, 0, 0); pv.add(box(0.02, 0.012, 0.55, M.leather, 0, 0, 0.27)); wp.add(pv); parts.wipers.push(pv) })
    // gear selector + decor
    if (S.stick) { add(cyl(0.015, 0.02, 0.35, 8, M.metal, S.stick[0], S.stick[1] + 0.1, S.stick[2])); add(mesh(new THREE.SphereGeometry(0.035, 10, 8), M.leather, S.stick[0], S.stick[1] + 0.3, S.stick[2])) }
    if (S.tassels) { const cols = ['#d9302a', '#f2a33a', '#2a6bd9', '#2fa84a']; for (let i = 0; i < 16; i++) { const t = box(0.05, 0.16, 0.02, std({ color: cols[i % 4], roughness: 0.8 }), -0.95 + i * 0.125, 0, 0); const pv = new THREE.Group(); pv.position.set(-0.95 + i * 0.125, S.tassels[1] - 0.04, S.tassels[0] + 0.08); t.position.set(0, -0.08, 0); pv.add(t); add(pv); parts.sway.push(pv) } }
    // vents + cluster binnacle
    ;[-0.3, 0.1, 0.5].forEach((x) => add(cyl(0.035, 0.035, 0.02, 12, M.trim, x * (C.W / 2 - 0.3) / 0.5 * 0.5, S.dash[1][1] - 0.04, S.dash[1][0] + 0.12, Math.PI / 2)))
  } else {
    // motorcycle cockpit: tank top, bars, grips, mirrors, instrument pod (rider hidden in first person)
    add(mesh(new THREE.CapsuleGeometry(0.17, 0.4, 4, 10), std({ color: '#c98a2e', metalness: 0.55, roughness: 0.3, envMapIntensity: 1.1 }), 0, 0.92, -0.18)).rotation.x = Math.PI / 2
    const bars = new THREE.Group(); bars.position.set(0, 0, -0.62); add(bars); parts.steering = bars
    bars.add(cyl(0.02, 0.02, 0.74, 8, M.metal, 0, 1.12, 0.05, 0, Math.PI / 2), cyl(0.032, 0.032, 0.14, 10, M.leather, 0.36, 1.12, 0.05, 0, Math.PI / 2), cyl(0.032, 0.032, 0.14, 10, M.leather, -0.36, 1.12, 0.05, 0, Math.PI / 2), cyl(0.012, 0.012, 0.28, 8, M.metal, 0.3, 1.26, 0.04), cyl(0.012, 0.012, 0.28, 8, M.metal, -0.3, 1.26, 0.04))
    const mir = (x) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.08), new THREE.MeshBasicMaterial({ color: '#10151c' })); m.position.set(x, 1.4, 0.04); m.rotation.x = -0.25; bars.add(m, box(0.13, 0.1, 0.02, M.trim, x, 1.4, 0.03)); return m }
    parts.mirrors.push({ id: 'left', mesh: mir(-0.3), pos: new THREE.Vector3(-0.3, 1.4, -0.58), yaw: -0.12, fov: 45, size: [96, 80] }, { id: 'right', mesh: mir(0.3), pos: new THREE.Vector3(0.3, 1.4, -0.58), yaw: 0.12, fov: 45, size: [96, 80] })
    parts.mirrors.forEach((m) => { m.mesh.userData.mirrorId = m.id }); parts.bars = bars
  }
  // instrument cluster: analog dials with 3D needles, digital screens (canvas)
  const dialMax = { speed: kind === 'bike' ? 200 : kind === 'ev' ? 200 : 160, rpm: Math.ceil(C.engine.red / 1000) }
  ;(S.dials || []).forEach((d) => {
    const tex = d.kind === 'speed' ? dialTexture(dialMax.speed, 20, 'km/h', 0) : dialTexture(dialMax.rpm, 1, 'x1000 rpm', dialMax.rpm - 1)
    const face = new THREE.Mesh(new THREE.CircleGeometry(d.r, 32), new THREE.MeshBasicMaterial(tex ? { map: tex } : { color: '#10151c' })); face.position.set(...d.p); face.rotation.x = kind === 'bike' ? -0.8 : -0.5
    const ring = mesh(new THREE.TorusGeometry(d.r, d.r * 0.07, 8, 32), M.metal, d.p[0], d.p[1], d.p[2] + 0.001); ring.rotation.x = face.rotation.x
    const pv = new THREE.Group(); pv.position.set(...d.p); pv.rotation.x = face.rotation.x; const nd = box(d.r * 0.07, d.r * 0.85, d.r * 0.03, M.needle, 0, d.r * 0.4, 0.004); pv.add(nd)
    add(face); add(ring); add(pv); parts.needles[d.kind] = { pv, max: d.kind === 'speed' ? dialMax.speed : dialMax.rpm * 1000 }
  })
  ;(S.screens || []).forEach((sc) => {
    const cv = screenCanvas(256, Math.round((256 * sc.s[1]) / sc.s[0])), m = new THREE.Mesh(new THREE.PlaneGeometry(...sc.s), new THREE.MeshBasicMaterial(cv ? { map: cv.t } : { color: '#06121a' })); m.position.set(...sc.p); m.rotation.x = sc.rx
    const fr = box(sc.s[0] + 0.02, sc.s[1] + 0.02, 0.01, M.trim, sc.p[0], sc.p[1], sc.p[2] - 0.006); fr.rotation.x = sc.rx; add(fr); add(m); parts.screens[sc.id] = { cv, last: '' }
  })
  const light = new THREE.PointLight('#ffb36b', 0.35, 3.2, 2); light.position.set(S.eye[0], S.eye[1] - 0.2, S.eye[2] - 0.35); group.add(light); parts.light = light
  group.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false } })
  return { group, parts }
}
// per-frame instrument update (cheap: needles/steering every frame, canvas screens only when text changes)
export function updateCabin(parts, out, t, o) {
  const { kind } = parts, kmhMax = parts.needles.speed ? parts.needles.speed.max : 160
  if (parts.steering) { if (kind === 'bike') parts.steering.rotation.y = -out.steerWheel * 0.12; else parts.steering.rotation.z = -out.steerWheel }
  const deg = (f) => ((135 - Math.min(1.02, Math.max(0, f)) * 270) * Math.PI) / 180
  if (parts.needles.speed) parts.needles.speed.pv.rotation.z = deg(out.kmh / kmhMax)
  if (parts.needles.rpm) parts.needles.rpm.pv.rotation.z = deg(out.rpm / parts.needles.rpm.max)
  parts.wipers.forEach((w, i) => { w.rotation.y = o.rain ? -0.15 + (0.5 + 0.5 * Math.sin(t * 5.5)) * 1.25 : 0 })
  parts.sway.forEach((s, i) => { s.rotation.z = Math.sin(t * 2 + i) * 0.04 + o.lateral * 0.05 + Math.sin(t * 17 + i * 3) * 0.02 * o.bump; s.rotation.x = o.pitch * 2 })
  const draw = (name, fn, key) => { const sc = parts.screens[name]; if (!sc || sc.last === key) return; sc.last = key; if (!sc.cv) return; const { g, c, t: tx } = sc.cv; g.fillStyle = '#06121a'; g.fillRect(0, 0, c.width, c.height); fn(g, c.width, c.height); tx.needsUpdate = true }
  const kmh = Math.round(out.kmh), gear = out.gear, title = (o.title || 'SAFAR').slice(0, 26)
  draw('cluster', (g, w, h) => { g.fillStyle = '#7ee8ff'; g.font = `bold ${h * 0.5}px Inter, sans-serif`; g.textAlign = 'left'; g.fillText(String(kmh), 8, h * 0.62); g.font = `${h * 0.2}px Inter, sans-serif`; g.fillText('km/h', 8, h * 0.9); g.textAlign = 'right'; g.font = `bold ${h * 0.45}px Inter, sans-serif`; g.fillStyle = '#ffb030'; g.fillText(gear, w - 10, h * 0.62); g.fillStyle = '#3a4a5a'; g.fillRect(w * 0.45, h * 0.78, w * 0.5, 6); g.fillStyle = '#7ee8ff'; g.fillRect(w * 0.45, h * 0.78, w * 0.5 * out.powerPct, 6) }, `c${kmh}${gear}${Math.round(out.powerPct * 20)}`)
  draw('center', (g, w, h) => { g.fillStyle = '#ffb030'; g.font = `bold ${h * 0.3}px Inter, sans-serif`; g.textAlign = 'left'; g.fillText(`${gear}  ${kmh}`, 10, h * 0.4); g.fillStyle = '#e8f6ff'; g.font = `${h * 0.18}px Inter, sans-serif`; g.fillText(title, 10, h * 0.75, w - 20); g.fillStyle = '#7ee8ff'; g.fillText(o.mode || '', 10, h * 0.95) }, `m${kmh}${gear}${title}${o.mode}`)
  if (parts.light) parts.light.intensity = 0.25 + 0.15 * Math.min(1, out.kmh / 80)
}
export const cabinFov = (kind) => FOV[kind]
