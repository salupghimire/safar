// Exterior 3D models. Local axes: x right, y up, forward = -z, origin on the ground under the vehicle centre.
// Wheels are returned separately (they are placed in world space on the ground by the simulation).
import * as THREE from 'three'
import { CONFIGS } from './vehicleConfigs.js'
import { labelTexture } from './textures.js'
export const PAINT = { truck: '#8a4326', bus: '#7a2a1d', ev: '#e7e1d2', suv: '#4a5a3a', bike: '#c98a2e' }
export const TRAFFIC_COLORS = ['#a8452f', '#2f6b8a', '#c9a45c', '#3b7a4a', '#6b4a8a', '#d9d4c6', '#2a2d34']
const std = (o) => new THREE.MeshStandardMaterial(o)
function mats(paint, paint2) {
  return {
    paint: std({ color: paint, metalness: 0.55, roughness: 0.3, envMapIntensity: 1.1 }), paint2: std({ color: paint2 || paint, metalness: 0.5, roughness: 0.4, envMapIntensity: 1 }),
    glass: std({ color: '#0a111c', metalness: 0.85, roughness: 0.06, envMapIntensity: 1.6 }), rubber: std({ color: '#0b0b0d', roughness: 0.95 }),
    rim: std({ color: '#b7bcc6', metalness: 1, roughness: 0.28, envMapIntensity: 1.2 }), dark: std({ color: '#15161a', metalness: 0.2, roughness: 0.7 }),
    chrome: std({ color: '#d0d4dc', metalness: 1, roughness: 0.2, envMapIntensity: 1.3 }), cream: std({ color: '#f1e8d2', roughness: 0.5 }),
    head: std({ color: '#fff4d6', emissive: '#fff0c8', emissiveIntensity: 2.4 }), tail: std({ color: '#5a0808', emissive: '#ff1d1d', emissiveIntensity: 1.2 }),
    amber: std({ color: '#7a4a00', emissive: '#ffb030', emissiveIntensity: 1.6 }), lit: std({ color: '#2a2216', emissive: '#ffd9a0', emissiveIntensity: 0.55, metalness: 0.3, roughness: 0.2 }),
  }
}
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o }
const box = (w, h, l, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, l), m, x, y, z)
const cyl = (rt, rb, h, seg, m, x, y, z, rx = 0, rz = 0) => { const o = mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z); o.rotation.x = rx; o.rotation.z = rz; return o }
function prism(pts, width, m, bevel = 0.04) { // side profile [z,y] extruded across the width
  const sh = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? sh.lineTo(z, y) : sh.moveTo(z, y))); sh.closePath()
  const depth = Math.max(0.01, width - 2 * bevel), g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 })
  g.translate(0, 0, -depth / 2); g.rotateY(-Math.PI / 2); return mesh(g, m)
}
function slab(p1, p2, width, th, m, off = 0.012) { // thin glass panel along a profile line
  const dz = p2[0] - p1[0], dy = p2[1] - p1[1], len = Math.hypot(dz, dy), o = mesh(new THREE.BoxGeometry(width, th, len), m)
  o.rotation.x = -Math.atan2(dy, dz); o.position.set(0, (p1[1] + p2[1]) / 2 + (dz / len) * off, (p1[0] + p2[0]) / 2 - (dy / len) * off); return o
}
function wheel(M, r, w) {
  const pivot = new THREE.Group(), spin = new THREE.Group()
  const tire = cyl(r, r, w, 24, M.rubber, 0, 0, 0, 0, Math.PI / 2), rim = cyl(r * 0.62, r * 0.62, w * 1.02, 18, M.rim, 0, 0, 0, 0, Math.PI / 2), cap = cyl(r * 0.2, r * 0.2, w * 1.06, 10, M.dark, 0, 0, 0, 0, Math.PI / 2)
  spin.add(tire, rim, cap)
  for (let i = 0; i < 3; i++) { const sp = mesh(new THREE.BoxGeometry(w * 1.04, r * 1.15, r * 0.16), M.dark); sp.rotation.x = (i * Math.PI) / 3; spin.add(sp) }
  pivot.add(spin); return { pivot, spin }
}
export function buildExterior(kind, o = {}) {
  const C = CONFIGS[kind], M = mats(o.paint || PAINT[kind], o.paint2), root = new THREE.Group(), shell = new THREE.Group(), wheelsGroup = new THREE.Group(), steer = new THREE.Group()
  root.add(shell)
  const wheels = [], tails = [M.tail], heads = [M.head], W = C.W, L = C.L
  const addWheel = (x, z, r, w, front) => { const a = wheel(M, r, w); wheelsGroup.add(a.pivot); wheels.push({ ...a, front, x, z, r }); return a }
  const plate = (x, y, z, ry = 0) => { const p = box(0.5, 0.13, 0.02, M.cream, x, y, z); p.rotation.y = ry; shell.add(p) }
  const sideWheels = (axle, r, w, front) => { const xw = W / 2 - w / 2 + 0.03; addWheel(-xw, axle, r, w, front); addWheel(xw, axle, r, w, front) }
  if (kind === 'ev') {
    shell.add(prism([[-2.35, 0.3], [-2.38, 0.58], [-2.1, 0.8], [-0.95, 0.92], [-0.25, 1.4], [1.0, 1.4], [1.75, 0.98], [2.28, 0.95], [2.35, 0.6], [2.3, 0.3]], W, M.paint, 0.05))
    shell.add(prism([[-0.62, 0.98], [-0.27, 1.34], [0.98, 1.34], [1.62, 1.0]], W + 0.012, M.glass, 0), slab([-0.95, 0.92], [-0.25, 1.4], W * 0.9, 0.02, M.glass), slab([1.0, 1.4], [1.75, 0.98], W * 0.9, 0.02, M.glass))
    shell.add(box(W * 0.86, 0.05, 0.03, M.tail, 0, 0.8, 2.36), box(0.45, 0.09, 0.03, M.head, 0.65, 0.64, -2.38), box(0.45, 0.09, 0.03, M.head, -0.65, 0.64, -2.38), box(1.1, 0.25, 0.04, M.dark, 0, 0.5, -2.39))
    plate(0, 0.52, 2.37); sideWheels(-C.a, 0.34, 0.24, true); sideWheels(C.b, 0.34, 0.24, false)
  } else if (kind === 'suv') {
    shell.add(prism([[-2.4, 0.35], [-2.42, 0.78], [-2.2, 1.0], [-1.0, 1.08], [-0.4, 1.72], [1.95, 1.78], [2.4, 1.7], [2.42, 0.5], [2.35, 0.35]], W, M.paint, 0.05))
    shell.add(prism([[-0.3, 1.12], [0, 1.66], [1.9, 1.66], [2.0, 1.12]], W + 0.012, M.glass, 0), slab([-1.0, 1.08], [-0.4, 1.72], W * 0.9, 0.02, M.glass), box(W * 0.8, 0.5, 0.03, M.glass, 0, 1.35, 2.41))
    shell.add(cyl(0.38, 0.38, 0.2, 18, M.rubber, 0, 0.95, 2.52, Math.PI / 2), cyl(0.18, 0.18, 0.22, 12, M.rim, 0, 0.95, 2.52, Math.PI / 2), box(0.06, 0.06, 1.9, M.dark, 0.7, 1.84, 0.7), box(0.06, 0.06, 1.9, M.dark, -0.7, 1.84, 0.7))
    shell.add(box(0.08, 0.3, 0.04, M.tail, 0.93, 1.0, 2.43), box(0.08, 0.3, 0.04, M.tail, -0.93, 1.0, 2.43), box(0.4, 0.14, 0.04, M.head, 0.7, 0.85, -2.43), box(0.4, 0.14, 0.04, M.head, -0.7, 0.85, -2.43), box(W, 0.18, 0.2, M.dark, 0, 0.45, -2.38), box(W, 0.18, 0.2, M.dark, 0, 0.45, 2.4))
    plate(0, 0.55, 2.43); sideWheels(-C.a, 0.42, 0.3, true); sideWheels(C.b, 0.42, 0.3, false)
  } else if (kind === 'truck') {
    shell.add(prism([[-4.2, 0.85], [-4.2, 2.05], [-4.0, 2.35], [-3.45, 3.05], [-2.6, 3.1], [-2.6, 0.85]], 2.4, M.paint, 0.05), prism([[-3.9, 2.4], [-3.5, 2.95], [-2.9, 2.95], [-2.9, 2.4]], 2.42, M.glass, 0), slab([-4.0, 2.35], [-3.45, 3.0], 2.2, 0.03, M.glass))
    shell.add(box(2.2, 0.3, 8.0, M.dark, 0, 0.85, 0), box(2.5, 2.2, 6.6, M.paint2, 0, 2.1, 0.95), box(2.52, 0.25, 6.62, M.cream, 0, 1.6, 0.95), box(2.5, 0.35, 0.3, M.dark, 0, 0.55, -4.25), box(0.25, 0.3, 0.04, M.head, 0.85, 1.1, -4.22), box(0.25, 0.3, 0.04, M.head, -0.85, 1.1, -4.22))
    shell.add(cyl(0.08, 0.08, 2.2, 8, M.chrome, 1.3, 2.3, -2.45), cyl(0.08, 0.08, 2.2, 8, M.chrome, -1.3, 2.3, -2.45), box(0.3, 0.3, 0.04, M.tail, 1.0, 1.0, 4.28), box(0.3, 0.3, 0.04, M.tail, -1.0, 1.0, 4.28))
    for (let i = -2; i <= 2; i++) shell.add(box(0.14, 0.1, 0.06, M.amber, i * 0.4, 3.12, -3.2))
    const lab = labelTexture(['HORN OK PLEASE'], { w: 512, h: 128, bg: '#c9a45c', fg: '#2a1008', border: '#2a1008' }); if (lab) { const p = mesh(new THREE.PlaneGeometry(2.1, 0.55), std({ map: lab, roughness: 0.6 }), 0, 2.1, 4.27); p.rotation.y = Math.PI; shell.add(p) }
    plate(0, 0.9, 4.3); sideWheels(-C.a, 0.52, 0.4, true); sideWheels(C.b - 0.6, 0.52, 0.45, false); sideWheels(C.b + 0.55, 0.52, 0.45, false)
  } else if (kind === 'bus') {
    shell.add(prism([[-5.6, 0.55], [-5.6, 2.9], [-5.3, 3.32], [5.4, 3.32], [5.6, 3.1], [5.6, 0.55]], W, M.paint, 0.05), box(W + 0.02, 0.22, 11.0, M.cream, 0, 1.3, 0))
    shell.add(box(0.02, 1.0, 9.6, M.lit, W / 2 + 0.01, 2.45, -0.2), box(0.02, 1.0, 9.6, M.lit, -W / 2 - 0.01, 2.45, -0.2))
    for (let i = 0; i < 10; i++) { shell.add(box(0.04, 1.02, 0.09, M.dark, W / 2 + 0.02, 2.45, -4.8 + i * 1.07), box(0.04, 1.02, 0.09, M.dark, -W / 2 - 0.02, 2.45, -4.8 + i * 1.07)) }
    const ws = box(2.3, 1.25, 0.04, M.glass, 0, 2.55, -5.62); ws.rotation.x = 0.08; shell.add(ws)
    shell.add(box(1.2, 0.28, 0.03, M.amber, 0, 3.05, -5.64), box(1.6, 0.3, 3, M.dark, 0, 3.47, 1), box(0.3, 0.3, 0.04, M.head, 0.9, 0.95, -5.62), box(0.3, 0.3, 0.04, M.head, -0.9, 0.95, -5.62), box(0.3, 0.3, 0.04, M.tail, 0.9, 0.95, 5.62), box(0.3, 0.3, 0.04, M.tail, -0.9, 0.95, 5.62), box(2.3, 1.0, 0.03, M.glass, 0, 2.55, 5.62), box(W, 0.3, 0.25, M.dark, 0, 0.6, -5.65))
    const lab = labelTexture(['SAFAR'], { w: 256, h: 64, bg: '#ffb030', fg: '#2a1008' }); if (lab) { const p = mesh(new THREE.PlaneGeometry(1.1, 0.26), new THREE.MeshBasicMaterial({ map: lab }), 0, 3.05, -5.66); p.rotation.y = Math.PI; shell.add(p) }
    plate(0, 0.9, 5.64); sideWheels(-C.a, 0.55, 0.3, true); sideWheels(C.b, 0.55, 0.32, false)
  } else { // motorcycle
    const bodyMat = M.paint
    shell.add(mesh(new THREE.CapsuleGeometry(0.17, 0.42, 4, 10), bodyMat, 0, 0.88, -0.22), box(0.34, 0.32, 0.5, M.dark, 0, 0.45, 0.1), box(0.3, 0.1, 0.72, M.dark, 0, 0.86, 0.5), box(0.16, 0.06, 0.4, M.paint, 0, 0.78, 0.9), cyl(0.05, 0.045, 0.95, 10, M.chrome, 0.2, 0.4, 0.5, Math.PI / 2), box(0.14, 0.07, 0.04, M.tail, 0, 0.8, 1.1))
    const t = shell.children[0]; t.rotation.x = Math.PI / 2
    const swing = box(0.08, 0.1, 0.8, M.dark, 0, 0.35, 0.65); shell.add(swing)
    // rider (jacket, helmet, arms, legs)
    shell.add(mesh(new THREE.CapsuleGeometry(0.16, 0.34, 4, 8), M.paint2, 0, 1.28, 0.28), mesh(new THREE.SphereGeometry(0.15, 14, 12), M.cream, 0, 1.68, 0.12), box(0.24, 0.07, 0.1, M.glass, 0, 1.68, -0.01), mesh(new THREE.CapsuleGeometry(0.06, 0.4, 3, 6), M.paint2, 0.22, 1.28, -0.05), mesh(new THREE.CapsuleGeometry(0.06, 0.4, 3, 6), M.paint2, -0.22, 1.28, -0.05), mesh(new THREE.CapsuleGeometry(0.075, 0.4, 3, 6), M.dark, 0.2, 0.8, 0.28), mesh(new THREE.CapsuleGeometry(0.075, 0.4, 3, 6), M.dark, -0.2, 0.8, 0.28))
    shell.children[shell.children.length - 3].rotation.x = 1.2; shell.children[shell.children.length - 4].rotation.x = 1.2
    for (let i = 1; i <= 7; i++) shell.children[shell.children.length - i].userData.rider = true
    steer.add(cyl(0.025, 0.025, 0.8, 8, M.chrome, 0.1, 0.75, 0, 0.18, 0), cyl(0.025, 0.025, 0.8, 8, M.chrome, -0.1, 0.75, 0, 0.18, 0), cyl(0.02, 0.02, 0.72, 8, M.dark, 0, 1.12, 0.05, 0, Math.PI / 2), cyl(0.14, 0.14, 0.14, 16, M.dark, 0, 1.02, -0.2, Math.PI / 2), cyl(0.1, 0.1, 0.03, 16, M.head, 0, 1.02, -0.28, Math.PI / 2))
    steer.position.set(0, 0, -0.62); shell.add(steer)
    addWheel(0, -C.a, 0.32, 0.14, true); addWheel(0, C.b, 0.32, 0.18, false)
  }
  const group = new THREE.Group(); group.add(root, wheelsGroup)
  return { kind, group, root, shell, wheelsGroup, steer, wheels, tailMats: tails, headMats: heads, M, setBrake(on) { this.tailMats.forEach((m) => (m.emissiveIntensity = on ? 5 : 1.2)) } }
}

export { box, cyl, prism, slab, std, mesh }
