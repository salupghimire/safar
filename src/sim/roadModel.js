// Procedural highway in WORLD coordinates (x right, y up, z back; the road starts heading -Z).
// s = distance along the centreline, lat = signed offset to the right of it. Everything that needs the road
// (physics, meshes, scenery, traffic, cameras) asks this one model, so they can never disagree.
export const ROAD_HALF = 6.5      // asphalt half-width (wider road)
export const SHOULDER = 7.6       // asphalt + gravel shoulder half-width (guardrails sit just outside)
export const WALL = SHOULDER + 0.3 // road-edge barrier: vehicles can never leave the road past this line
export const LANES = [-4, 0, 4]
const TAU = Math.PI * 2
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const periodic = (s, start, period, len) => { if (s < start) return 0; const b = (s - start) % period; return b < len ? ss(0, 20, b) * ss(0, 20, len - b) : 0 }
export const BRIDGE = { start: 1500, period: 1900, len: 110 }
export const TUNNEL = { start: 2500, period: 2300, len: 170 }
export const DHABA = { start: 640, period: 480, halfS: 17, x0: 7.6, x1: 24 } // roadside dhaba sites (flat pad) - used by terrain AND scenery

export function createRoad(seed = 11) {
  const r = mulberry32(seed)
  const KW = [[1 / 430, 880, r() * TAU], [1 / 560, 410, r() * TAU], [1 / 950, 190, r() * TAU]]
  const EW = [[5, 1400, r() * TAU], [2.2, 610, r() * TAU], [0.8, 230, r() * TAU]]
  const kappa = (s) => { let k = 0; for (const [a, l, p] of KW) k += a * Math.sin((TAU * s) / l + p); return k * ss(120, 420, s) }
  const elev = (s) => { let y = 0; for (const [a, l, p] of EW) y += a * Math.sin((TAU * s) / l + p); return y * ss(100, 360, s) }
  const bankAt = (s) => Math.max(-0.06, Math.min(0.06, kappa(s) * 20))
  const X = [0], Z = [0], P = [0]
  const ensure = (i) => { while (X.length <= i) { const k = X.length - 1, p1 = P[k] + kappa(k + 0.5), pm = (P[k] + p1) / 2; X.push(X[k] + Math.sin(pm)); Z.push(Z[k] - Math.cos(pm)); P.push(p1) } }
  function frame(s) {
    s = Math.max(0, s); const i = Math.floor(s); ensure(i + 2); const f = s - i
    const psi = P[i] + (P[i + 1] - P[i]) * f
    return { s, x: X[i] + (X[i + 1] - X[i]) * f, z: Z[i] + (Z[i + 1] - Z[i]) * f, y: elev(s), psi, tx: Math.sin(psi), tz: -Math.cos(psi), rx: Math.cos(psi), rz: Math.sin(psi), kappa: kappa(s), bank: bankAt(s), slope: elev(s + 0.5) - elev(s - 0.5) }
  }
  const surface = (s, lat) => { const f = frame(s); return { x: f.x + f.rx * lat, y: f.y - lat * f.bank, z: f.z + f.rz * lat } }
  const bridgeAt = (s) => periodic(s, BRIDGE.start, BRIDGE.period, BRIDGE.len)
  const tunnelAt = (s) => periodic(s, TUNNEL.start, TUNNEL.period, TUNNEL.len)
  const railAt = (s) => bridgeAt(s) > 0.02 || tunnelAt(s) > 0.02 || Math.abs(kappa(s)) > 1 / 330
  const dhabaSite = (s) => {
    const k = Math.round((s - DHABA.start) / DHABA.period); if (k < 0) return null
    const s0 = DHABA.start + k * DHABA.period
    for (const d of [-80, 0, 80]) if (bridgeAt(s0 + d) > 0 || tunnelAt(s0 + d) > 0) return null
    if (Math.abs(kappa(s0)) > 1 / 330) return null
    return { k, s: s0, side: k % 2 ? 1 : -1 }
  }
  // smooth terrain used by the render meshes (physics adds bump() on top)
  function terrain(s, lat) {
    const f = frame(s), a = Math.abs(lat)
    if (a <= SHOULDER) return f.y - lat * f.bank
    const d = a - SHOULDER, edge = f.y - Math.sign(lat) * SHOULDER * f.bank
    const hills = (Math.sin(s * 0.011 + lat * 0.021) * 2.4 + Math.sin(s * 0.027 - lat * 0.013 + 1.7) * 1.5) * ss(2, 26, d)
    const mount = ss(60, 380, a) * (40 + 85 * (0.5 + 0.5 * Math.sin(s * 0.0045 + lat * 0.004))) * (0.65 + 0.35 * Math.sin(s * 0.013 - lat * 0.007 + 0.6))
    const drop = 14 * bridgeAt(s) * (1 - ss(28, 75, a))
    let y = edge - Math.min(d, 3) * 0.15 + hills + mount - drop
    const dh = dhabaSite(s)
    if (dh && Math.sign(lat) === dh.side) { const w = (1 - ss(DHABA.halfS - 2, DHABA.halfS + 10, Math.abs(s - dh.s))) * ss(SHOULDER, SHOULDER + 1, a) * (1 - ss(DHABA.x1, DHABA.x1 + 10, a)); y = y * (1 - w) + (edge - 0.15) * w }
    return y
  }
  const dhabaBlock = (s, lat) => { const dh = dhabaSite(s); return !!dh && Math.sign(lat) === dh.side && Math.abs(s - dh.s) < DHABA.halfS + 2 && Math.abs(lat) > DHABA.x0 - 0.5 && Math.abs(lat) < DHABA.x1 + 2 }
  // small vertical roughness only the suspension feels
  function bump(s, lat) {
    const a = Math.abs(lat)
    if (a < ROAD_HALF - 0.4) { const j = (s + 3 * Math.sin(s * 0.02)) % 21; return 0.004 * Math.sin(s * 3.1) * Math.sin(s * 0.73) - (j < 0.25 ? 0.006 * Math.sin((j / 0.25) * Math.PI) : 0) }
    if (a < ROAD_HALF) return 0.009 * Math.sin(s * 12.5) // rumble strip
    if (a < SHOULDER) return 0.02 * Math.sin(s * 5 + lat * 3) * Math.cos(s * 1.7)
    return 0.07 * Math.sin(s * 2.3 + lat * 1.7) * Math.sin(s * 0.9 - lat * 0.5)
  }
  function project(x, z, hint = 0) {
    let best = hint, bd = Infinity
    for (let k = -24; k <= 24; k += 4) { const f = frame(hint + k), d = (x - f.x) ** 2 + (z - f.z) ** 2; if (d < bd) { bd = d; best = hint + k } }
    let s = Math.max(0, best), f, lat = 0
    for (let n = 0; n < 3; n++) { f = frame(s); const dx = x - f.x, dz = z - f.z; lat = dx * f.rx + dz * f.rz; s = Math.max(0, s + (dx * f.tx + dz * f.tz) / Math.max(0.3, 1 - lat * f.kappa)) }
    f = frame(s); lat = (x - f.x) * f.rx + (z - f.z) * f.rz
    return { s, lat, frame: f }
  }
  // ground under a world point: height (terrain + bump), friction class, rolling resistance factor
  function ground(x, z, hint, wet = 0) {
    const p = project(x, z, hint), a = Math.abs(p.lat)
    const y = terrain(p.s, p.lat) + bump(p.s, p.lat)
    const type = a <= ROAD_HALF ? 0 : a <= SHOULDER ? 1 : 2
    const mu = [1.0 * (1 - 0.28 * wet), 0.62 * (1 - 0.2 * wet), 0.5 * (1 - 0.2 * wet)][type]
    return { y, s: p.s, lat: p.lat, type, mu, roll: [1, 2, 4][type], frame: p.frame }
  }
  return { frame, surface, terrain, bump, project, ground, bridgeAt, tunnelAt, railAt, kappa, elev, dhabaSite, dhabaBlock }
}
