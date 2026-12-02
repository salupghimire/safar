// Builds and updates the 3D world from the ONE road model: continuous road + terrain ribbons (rebuilt in place as the vehicle
// advances), guardrails, bridges, tunnels, scenery pinned to world coordinates, traffic that drives along the road,
// sky / lights / fog / rain. Contains no rendering-context code, so it can be built and stepped in Node for tests.
import * as THREE from 'three'
import { SHOULDER, LANES } from './roadModel.js'
import { buildExterior, TRAFFIC_COLORS, box, cyl } from './vehicles3d.js'
import { glowTexture, roadTexture, noiseTexture, labelTexture, windowTexture } from './textures.js'
import { NIGHT, TOD, DEFAULT_TOD, DEFAULT_WEATHER } from './themes.js'
import { CONFIGS } from './vehicleConfigs.js'
const CL = 24, DS = 4, ROWS = CL / DS + 1, NCH = 30, BEHIND = 3
const LATS = [7.6, 8.0, 10.6, 14, 21, 33, 52, 82, 130, 205, 300, 420]
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }

export function createWorld({ road, kind = 'bus', quality = 1 }) {
  const scene = new THREE.Scene(), disposables = [], L = new THREE.Object3D()
  const own = (o) => { disposables.push(o); return o }
  const N = NIGHT[kind] || NIGHT.bus
  const cond = { tod: DEFAULT_TOD[kind] || 'night', weather: DEFAULT_WEATHER[kind] || 'clear' }
  const glowTex = own(glowTexture())
  // ---------- sky, stars, moon/sun, lights
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top;uniform vec3 mid;uniform vec3 hor;varying vec3 vP;void main(){float h=clamp(vP.y,0.,1.);vec3 c=mix(hor,mid,smoothstep(0.,.35,h));c=mix(c,top,smoothstep(.3,1.,h));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), own(skyMat)); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky)
  const sp = new Float32Array(420 * 3); for (let i = 0; i < 420; i++) { const a = hash(i, 1) * 6.283, e = 0.06 + hash(i, 2) * 1.2, r = 850; sp.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3) }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3))
  const starMat = own(new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, color: '#ffffff', fog: false, transparent: true, depthWrite: false })); const stars = new THREE.Points(sg, starMat); stars.frustumCulled = false; scene.add(stars)
  const moonMat = own(new THREE.SpriteMaterial({ map: glowTex, color: '#e6ecff', fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending })); const moon = new THREE.Sprite(moonMat); moon.scale.set(95, 95, 1); scene.add(moon)
  const hemi = new THREE.HemisphereLight(0xffffff, 0x222233, 0.5); scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.camera.left = sun.shadow.camera.bottom = -16; sun.shadow.camera.right = sun.shadow.camera.top = 16; sun.shadow.camera.near = 1; sun.shadow.camera.far = 110
  sun.shadow.mapSize.set(quality > 0.6 ? 1024 : 512, quality > 0.6 ? 1024 : 512); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; scene.add(sun, sun.target)
  scene.fog = new THREE.FogExp2('#101018', 0.004)
  const sunDir = new THREE.Vector3(), state = { exposure: 1.1, wet: 0, rain: false, headI: 1, lampI: 1, glowI: 1 }
  // ---------- ground & road materials
  const roadTex = own(roadTexture(8)), roadMat = own(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.78, metalness: 0.05, envMapIntensity: 0.25 }))
  const terrTex = own(noiseTexture('#ffffff', [1, 1])), terrMat = own(new THREE.MeshStandardMaterial({ map: terrTex, vertexColors: true, roughness: 1, envMapIntensity: 0.05 }))
  if (terrTex) { terrTex.repeat.set(1, 1) }
  const concrete = own(new THREE.MeshStandardMaterial({ color: '#7d7a73', roughness: 0.9, side: THREE.DoubleSide })), steel = own(new THREE.MeshStandardMaterial({ color: '#9aa1ac', metalness: 0.9, roughness: 0.35, envMapIntensity: 0.8, side: THREE.DoubleSide }))
  const tunnelLit = own(new THREE.MeshStandardMaterial({ color: '#2a2a22', emissive: '#ffd9a0', emissiveIntensity: 1.6 })), tunnelMat = own(new THREE.MeshStandardMaterial({ color: '#5d5b57', roughness: 0.95, side: THREE.DoubleSide }))
  // ---------- chunks (continuous ribbons, rebuilt in place)
  const roadGeoIdx = [], terrIdx = []
  for (let r = 0; r < ROWS - 1; r++) roadGeoIdx.push(r * 2, r * 2 + 1, r * 2 + 2, r * 2 + 1, r * 2 + 3, r * 2 + 2)
  const TV = LATS.length * 2
  for (let r = 0; r < ROWS - 1; r++) for (let side = 0; side < 2; side++) for (let c = 0; c < LATS.length - 1; c++) { const a = r * TV + side * LATS.length + c, b = a + 1, c2 = a + TV, d = c2 + 1; terrIdx.push(a, c2, b, b, c2, d) }
  const chunks = new Map(), freeChunks = []
  function newChunk() {
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ROWS * 2 * 3), 3)); rg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(ROWS * 2 * 2), 2)); rg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(ROWS * 2 * 3), 3)); rg.setIndex(roadGeoIdx)
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ROWS * TV * 3), 3)); tg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(ROWS * TV * 2), 2)); tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ROWS * TV * 3), 3)); tg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(ROWS * TV * 3), 3)); tg.setIndex(terrIdx)
    const rm = new THREE.Mesh(rg, roadMat), tm = new THREE.Mesh(tg, terrMat); rm.frustumCulled = tm.frustumCulled = false; rm.receiveShadow = true
    const extras = new THREE.Group(); scene.add(rm, tm, extras); return { rm, tm, extras, rg, tg, idx: -1 }
  }
  const col = new THREE.Color(), gcol = new THREE.Color(), rock = new THREE.Color('#3b3a38'), grav = new THREE.Color('#4a443b'), snow = new THREE.Color('#dfe6f2')
  function clearExtras(ch) { while (ch.extras.children.length) { const o = ch.extras.children.pop(); o.geometry && o.geometry.dispose() } }
  function strip(A, B, mat, shadow = false) { // quad strip between two polylines of [x,y,z]
    const n = A.length, pos = new Float32Array(n * 6), idx = []
    A.forEach((p, i) => { pos.set(p, i * 6); pos.set(B[i], i * 6 + 3) }); for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = shadow; return m
  }
  function fillChunk(ch, idx) {
    ch.idx = idx; const s0 = idx * CL, rp = ch.rg.attributes.position, ru = ch.rg.attributes.uv, tp = ch.tg.attributes.position, tc = ch.tg.attributes.color, tu = ch.tg.attributes.uv
    gcol.set(N.ground)
    for (let r = 0; r < ROWS; r++) {
      const s = s0 + r * DS, f = road.frame(s)
      for (let k = 0; k < 2; k++) { const lat = k ? SHOULDER : -SHOULDER; rp.setXYZ(r * 2 + k, f.x + f.rx * lat, f.y - lat * f.bank, f.z + f.rz * lat); ru.setXY(r * 2 + k, k, s / 36) }
      for (let side = 0; side < 2; side++) for (let c = 0; c < LATS.length; c++) {
        const lat = (side ? 1 : -1) * LATS[c], y = road.terrain(s, lat), vi = r * TV + side * LATS.length + c
        tp.setXYZ(vi, f.x + f.rx * lat, y, f.z + f.rz * lat); tu.setXY(vi, (f.x + f.rx * lat) / 9, (f.z + f.rz * lat) / 9)
        const a = LATS[c], rockMix = ss(40, 160, a) * 0.6 + ss(30, 80, y - f.y) * 0.5, snowMix = ss(70, 100, y - f.y) * (N.pine ? 1 : 0.35)
        col.copy(a < 9 ? grav : gcol).lerp(rock, Math.min(1, rockMix)).lerp(snow, snowMix); tc.setXYZ(vi, col.r, col.g, col.b)
      }
    }
    rp.needsUpdate = ru.needsUpdate = tp.needsUpdate = tc.needsUpdate = tu.needsUpdate = true; ch.rg.computeVertexNormals(); ch.tg.computeVertexNormals()
    // guardrails, bridges, tunnels (only where the road model says so)
    clearExtras(ch)
    const rows = []; for (let r = 0; r < ROWS; r++) { const s = s0 + r * DS; rows.push({ s, f: road.frame(s), rail: road.railAt(s), br: road.bridgeAt(s), tn: road.tunnelAt(s) }) }
    const pt = (r, lat, up) => [r.f.x + r.f.rx * lat, r.f.y - lat * r.f.bank + up, r.f.z + r.f.rz * lat]
    if (rows.some((r) => r.rail)) [-1, 1].forEach((sd) => { const lat = sd * (SHOULDER + 0.15), R = rows.filter((r) => r.rail || r.br > 0)
      if (R.length > 1) { ch.extras.add(strip(R.map((r) => pt(r, lat, 0.5)), R.map((r) => pt(r, lat, 0.95)), steel)); ch.extras.add(strip(R.map((r) => pt(r, lat, 0)), R.map((r) => pt(r, lat, 0.5)), concrete)) } })
    if (rows.some((r) => r.br > 0.02)) {
      const R = rows.filter((r) => r.br > 0.02)
      if (R.length > 1) { ch.extras.add(strip(R.map((r) => pt(r, -SHOULDER - 0.2, -0.15)), R.map((r) => pt(r, SHOULDER + 0.2, -0.15)), concrete, true)); ch.extras.add(strip(R.map((r) => pt(r, -SHOULDER - 0.2, -1.2)), R.map((r) => pt(r, -SHOULDER - 0.2, -0.15)), concrete)); ch.extras.add(strip(R.map((r) => pt(r, SHOULDER + 0.2, -0.15)), R.map((r) => pt(r, SHOULDER + 0.2, -1.2)), concrete))
        ;[-1, 1].forEach((sd) => ch.extras.add(strip(R.map((r) => pt(r, sd * (SHOULDER + 0.2), 0)), R.map((r) => pt(r, sd * (SHOULDER + 0.2), 1.0)), concrete, true))) }
      const r = rows[0]; if (r.br > 0.5) [-3.5, 3.5].forEach((lat) => { const p = pt(r, lat, -1.2), gy = road.terrain(r.s, lat), h = Math.max(0.5, p[1] - gy); const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, h, 10), concrete); col2.position.set(p[0], p[1] - h / 2, p[2]); col2.castShadow = true; ch.extras.add(col2) })
    }
    if (rows.some((r) => r.tn > 0.02)) {
      const R = rows.filter((r) => r.tn > 0.02), arc = (r, th, rad) => pt(r, Math.cos(th) * rad, Math.sin(th) * rad)
      for (let a = 0; a < 12; a++) { const t1 = (a / 12) * Math.PI, t2 = ((a + 1) / 12) * Math.PI; if (R.length > 1) ch.extras.add(strip(R.map((r) => arc(r, t1, 7.0)), R.map((r) => arc(r, t2, 7.0)), tunnelMat)) }
      if (R.length > 1) ch.extras.add(strip(R.map((r) => pt(r, -0.35, 6.9)), R.map((r) => pt(r, 0.35, 6.9)), tunnelLit))
    }
  }
  const ensureChunks = (s) => {
    const ic = Math.floor(s / CL), lo = Math.max(0, ic - BEHIND), hi = lo + NCH
    for (const [i, ch] of chunks) if (i < lo || i >= hi) { chunks.delete(i); freeChunks.push(ch) }
    for (let i = lo; i < hi; i++) if (!chunks.has(i)) { const ch = freeChunks.pop() || newChunk(); fillChunk(ch, i); chunks.set(i, ch) }
  }
  // ---------- instanced scenery (world-fixed, regenerated from slot hashes when the vehicle moves)
  const inst = (geo, mat, n, shadow = false) => { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = shadow; scene.add(m); return m }
  const gm = (c, o = {}) => own(new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, ...o }))
  const NL = 40, NP = 110, NT = 180
  const lampPole = inst(own(new THREE.CylinderGeometry(0.09, 0.13, 9, 8)), gm('#30343c', { metalness: 0.6 }), NL), lampArm = inst(own(new THREE.BoxGeometry(1.8, 0.12, 0.12)), gm('#30343c', { metalness: 0.6 }), NL)
  const lampHead = inst(own(new THREE.BoxGeometry(0.6, 0.16, 0.34)), own(new THREE.MeshStandardMaterial({ color: '#222', emissive: N.lamp, emissiveIntensity: 3 })), NL)
  const poolMat = own(new THREE.MeshBasicMaterial({ map: glowTex, color: N.lamp, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })), lampPool = inst(own(new THREE.PlaneGeometry(1, 1)), poolMat, NL)
  const posts = inst(own(new THREE.BoxGeometry(0.1, 0.85, 0.1)), own(new THREE.MeshStandardMaterial({ color: '#e8e4d8', emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.6 })), NP)
  const trunk = inst(own(new THREE.CylinderGeometry(0.2, 0.3, 2.4, 6)), gm('#2a1d12'), NT, true), leaf = inst(own(new THREE.ConeGeometry(1.8, N.pine ? 8 : 5.5, 7)), gm(N.leaf, { flatShading: true }), NT, true)
  const glowN = 120, gPos = new Float32Array(glowN * 3), gCol = new Float32Array(glowN * 3), gSize = new Float32Array(glowN); let gn = 0
  const gGeo = new THREE.BufferGeometry(); gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3).setUsage(THREE.DynamicDrawUsage)); gGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3).setUsage(THREE.DynamicDrawUsage)); gGeo.setAttribute('size', new THREE.BufferAttribute(gSize, 1).setUsage(THREE.DynamicDrawUsage))
  const gMat = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uScale: { value: 600 }, map: { value: glowTex } },
    vertexShader: 'uniform float uScale;attribute float size;attribute vec3 color;varying vec3 vC;varying float vF;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float d=-mv.z;gl_Position=projectionMatrix*mv;gl_PointSize=size*uScale/max(d,.5);vC=color;vF=clamp(1.-d/430.,0.,1.);}',
    fragmentShader: 'uniform sampler2D map;varying vec3 vC;varying float vF;void main(){float a=texture2D(map,gl_PointCoord).r;gl_FragColor=vec4(vC*a*vF*1.5,1.);}' }))
  const glowPts = new THREE.Points(gGeo, gMat); glowPts.frustumCulled = false; scene.add(glowPts)
  const addGlow = (x, y, z, size, c) => { if (gn >= glowN) return; gPos.set([x, y, z], gn * 3); gCol.set([c.r, c.g, c.b], gn * 3); gSize[gn++] = size }
  const lampC = new THREE.Color(N.lamp), whiteC = new THREE.Color('#ffe9b0'), redC = new THREE.Color('#ff2a1a')
  // dhabas
  const dhabas = []
  function makeDhaba() {
    const g = new THREE.Group(), wall = gm('#3a2a22'), roof = gm('#5f2118'), winT = own(windowTexture(7, 2, 0.9))
    g.add(box(7, 3.6, 11, wall, 3.5, 1.8, 0)); const front = new THREE.Mesh(own(new THREE.PlaneGeometry(10.4, 2.2)), own(new THREE.MeshStandardMaterial({ map: winT, emissiveMap: winT, emissive: '#ffffff', emissiveIntensity: 1.1, color: '#000000' }))); front.position.set(-0.03, 1.8, 0); front.rotation.y = -Math.PI / 2; g.add(front)
    const rf = new THREE.Mesh(own(new THREE.ConeGeometry(1, 1, 4)), roof); rf.rotation.y = Math.PI / 4; rf.scale.set(5.9, 1.7, 8.6); rf.position.set(3.5, 4.45, 0); rf.castShadow = true; g.add(rf)
    const lab = own(labelTexture(['ढाबा', 'DHABA'], { w: 512, h: 160, bg: '#7a1d14', fg: '#ffe9b0', border: '#ffe9b0' })); if (lab) { const sgn = new THREE.Mesh(own(new THREE.PlaneGeometry(3.6, 1.1)), own(new THREE.MeshStandardMaterial({ map: lab, emissiveMap: lab, emissive: '#ffffff', emissiveIntensity: 1.2 }))); sgn.position.set(-0.06, 3.0, 0); sgn.rotation.y = -Math.PI / 2; g.add(sgn) }
    const apron = new THREE.Mesh(own(new THREE.PlaneGeometry(10, 26)), gm('#4b443a')); apron.rotation.x = -Math.PI / 2; apron.position.set(-4, 0.03, 0); apron.receiveShadow = true; g.add(apron)
    const spill = new THREE.Mesh(own(new THREE.PlaneGeometry(22, 24)), own(new THREE.MeshBasicMaterial({ map: glowTex, color: '#ffb45a', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }))); spill.rotation.x = -Math.PI / 2; spill.position.set(-3, 0.06, 0); g.add(spill)
    ;[-5.2, 5.2].forEach((z, i) => { const t = buildExterior('truck', { paint: TRAFFIC_COLORS[(i * 2 + 1) % 7], paint2: TRAFFIC_COLORS[(i + 3) % 7] }); t.group.position.set(-5.4, 0, z); t.group.rotation.y = i ? Math.PI : 0; t.group.traverse((o) => { if (o.isMesh) o.castShadow = false }); g.add(t.group); t.wheels.forEach((w) => { w.pivot.position.set(w.x, w.r, w.z) }); g.userData.trucks = (g.userData.trucks || []).concat(t) })
    g.visible = false; scene.add(g); return g
  }
  for (let i = 0; i < 3; i++) dhabas.push({ g: makeDhaba(), k: -1 })
  // road signs + EV towers
  const signs = [{ g: null }, { g: null }, { g: null }], signCache = new Map()
  const makeSign = (n) => { let m = signCache.get(n); if (!m) { const t = labelTexture(['HOME', n + ' km'], { w: 256, h: 128, bg: '#0f5a3a', fg: '#ffffff', border: '#ffffff' }); m = own(new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.35, roughness: 0.6 })); signCache.set(n, m) } return m }
  const signGeo = own(new THREE.PlaneGeometry(2.6, 1.3)), signPostGeo = own(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6))
  signs.forEach((sg2) => { const g = new THREE.Group(); g.add(new THREE.Mesh(signGeo, makeSign(0)), box(0.12, 3.2, 0.12, steel, -1.1, -1.4, -0.05), box(0.12, 3.2, 0.12, steel, 1.1, -1.4, -0.05)); g.children[0].position.y = 0; sg2.g = g; sg2.mesh = g.children[0]; g.visible = false; scene.add(g) })
  const NTW = 70, towerT = own(windowTexture(4, 14, 0.5)), towers = N.city ? inst(own(new THREE.BoxGeometry(1, 1, 1)), own(new THREE.MeshStandardMaterial({ color: '#0a1830', emissiveMap: towerT, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.5 })), NTW) : null
  // slots -> instances
  let staticGn = 0
  const rebuild = (sP) => {
    gn = 0; let n
    const place = (mesh, i, x, y, z, ry, sx = 1, sy = 1, sz = 1) => { L.position.set(x, y, z); L.rotation.set(0, ry, 0); L.scale.set(sx, sy, sz); L.updateMatrix(); mesh.setMatrixAt(i, L.matrix) }
    // lamps
    n = 0; for (let k = Math.floor((sP - 90) / 30); k < Math.floor((sP - 90) / 30) + NL && n < NL; k++) { const s = k * 30; if (s < 0 || road.bridgeAt(s) > 0 || road.tunnelAt(s) > 0.001) continue; const sd = k & 1 ? 1 : -1, lat = sd * 7.6, f = road.frame(s), x = f.x + f.rx * lat, z = f.z + f.rz * lat, y = road.terrain(s, lat), ry = -f.psi + (sd < 0 ? Math.PI : 0)
      const ax = -Math.cos(ry) * 0.9, az = Math.sin(ry) * 0.9 // arm points toward the road
      place(lampPole, n, x, y + 4.5, z, ry); place(lampArm, n, x - Math.cos(ry) * 0.9, y + 9, z + Math.sin(ry) * 0.9, ry); place(lampHead, n, x - Math.cos(ry) * 1.7, y + 8.9, z + Math.sin(ry) * 1.7, ry)
      place(lampPool, n, x - Math.cos(ry) * 2 - f.rx * -sd * 0, y + 0.05, z + Math.sin(ry) * 2, 0, 16, 1, 16); L.rotation.set(-Math.PI / 2, 0, 0); L.position.set(x + (f.rx * -sd) * 3.2, road.terrain(s, lat - sd * 3.2) + 0.06, z + f.rz * -sd * 3.2); L.scale.set(16, 16, 1); L.updateMatrix(); lampPool.setMatrixAt(n, L.matrix)
      addGlow(x - Math.cos(ry) * 1.7, y + 8.9, z + Math.sin(ry) * 1.7, 1.6, lampC); n++ }
    ;[lampPole, lampArm, lampHead, lampPool].forEach((m) => { m.count = n; m.instanceMatrix.needsUpdate = true })
    // reflector posts
    n = 0; for (let k = Math.floor((sP - 60) / 12); k < Math.floor((sP - 60) / 12) + NP / 2 + 20 && n < NP; k++) { const s = k * 12; if (s < 0 || road.railAt(s) || road.dhabaBlock(s, SHOULDER + 0.4) || road.dhabaBlock(s, -SHOULDER - 0.4)) continue; for (const sd of [-1, 1]) { if (n >= NP) break; const lat = sd * (SHOULDER + 0.35), f = road.frame(s); place(posts, n++, f.x + f.rx * lat, road.terrain(s, lat) + 0.42, f.z + f.rz * lat, -f.psi) } }
    posts.count = n; posts.instanceMatrix.needsUpdate = true
    // trees (never inside a dhaba pad, bridge or tunnel)
    let nt = 0; for (let k = Math.floor((sP - 70) / 8); k < Math.floor((sP - 70) / 8) + 80 && nt < NT; k++) for (const sd of [-1, 1]) { const s = k * 8 + hash(k, sd) * 6, h = hash(k, sd + 11); if (s < 0 || h > 0.62 || nt >= NT) continue; const lat = sd * (10 + hash(k, sd + 5) * 32); if (road.dhabaBlock(s, lat) || road.bridgeAt(s) > 0 || road.tunnelAt(s) > 0.001) continue
      const f = road.frame(s), x = f.x + f.rx * lat, z = f.z + f.rz * lat, y = road.terrain(s, lat), sc = 0.7 + hash(k, sd + 3) * 0.9
      place(trunk, nt, x, y + 1.2 * sc, z, 0, sc, sc, sc); place(leaf, nt, x, y + (N.pine ? 6 : 4.4) * sc, z, hash(k, sd) * 6, sc * (N.pine ? 0.7 : 1), sc, sc * (N.pine ? 0.7 : 1)); nt++ }
    trunk.count = leaf.count = nt; trunk.instanceMatrix.needsUpdate = leaf.instanceMatrix.needsUpdate = true
    // dhabas from sites
    const sites = []; for (let s = Math.floor(sP / 100) * 100 - 200; s < sP + 560; s += 20) { const d = road.dhabaSite(s); if (d && Math.abs(s - d.s) < 10 && !sites.some((q) => q.k === d.k)) sites.push(d) }
    dhabas.forEach((o) => { if (o.k >= 0 && !sites.some((q) => q.k === o.k)) { o.k = -1; o.g.visible = false } })
    sites.forEach((d) => { if (dhabas.some((o) => o.k === d.k)) return; const o = dhabas.find((q) => q.k < 0); if (!o) return; o.k = d.k; const f = road.frame(d.s), lat = d.side * 14.5, ry = -f.psi + (d.side < 0 ? Math.PI : 0); o.g.visible = true; o.g.position.set(f.x + f.rx * lat, road.terrain(d.s, lat), f.z + f.rz * lat); o.g.rotation.y = ry; o.g.userData.site = d })
    // HOME signs every 700 m
    signs.forEach((sg2, i) => { const k = Math.floor((sP - 100) / 700) + i, s = k * 700 + 120; if (s < 0 || road.bridgeAt(s) > 0 || road.tunnelAt(s) > 0 || road.dhabaBlock(s, 9)) { sg2.g.visible = false; return } const sd = k & 1 ? 1 : -1, lat = sd * 8.2, f = road.frame(s), left = Math.max(1, 6 - (k % 6)); sg2.mesh.material = makeSign(left); sg2.g.visible = true; sg2.g.position.set(f.x + f.rx * lat, road.terrain(s, lat) + 2.9, f.z + f.rz * lat); sg2.g.rotation.y = -f.psi + (sd > 0 ? Math.PI : 0) + 0.2 * sd })
    if (towers) { let nw = 0; for (let k = Math.floor((sP - 60) / 40); k < Math.floor((sP - 60) / 40) + 40 && nw < NTW; k++) for (const sd of [-1, 1]) { const s = k * 40 + hash(k, sd) * 30, lat = sd * (70 + hash(k, sd + 2) * 140), h = 25 + hash(k, sd + 4) * 90; if (s < 0 || nw >= NTW) continue; const f = road.frame(s); place(towers, nw++, f.x + f.rx * lat, road.terrain(s, lat) + h / 2, f.z + f.rz * lat, -f.psi, 18 + hash(k, sd + 6) * 14, h, 18); } towers.count = nw; towers.instanceMatrix.needsUpdate = true }
    dhabas.forEach((o) => { if (o.k >= 0) { const g = o.g, d = g.userData.site, f = road.frame(d.s); for (let i = -4; i <= 4; i++) addGlow(g.position.x + f.rx * (d.side * -0.2) + f.tx * i * 1.2, g.position.y + 3.5 - Math.abs(i) * 0.04, g.position.z + f.rz * (d.side * -0.2) + f.tz * i * 1.2, 0.5, whiteC) } })
    staticGn = gn
  }
  // ---------- traffic and obstacles (they live on the road: s, lat, speed)
  const traffic = []
  const KINDS = ['truck', 'bus', 'ev', 'suv', 'bike', 'rock', 'cone']
  function spawn(sP, forceKind, ahead) {
    const k = forceKind || KINDS[Math.floor(Math.random() * KINDS.length)], lane = LANES[Math.floor(Math.random() * 3)], veh = !['rock', 'cone'].includes(k)
    let group, hw, hl, m, speed = 0, ext = null
    if (veh) { ext = buildExterior(k, { paint: TRAFFIC_COLORS[Math.floor(Math.random() * 7)], paint2: TRAFFIC_COLORS[Math.floor(Math.random() * 7)] }); group = ext.group; hw = CONFIGS[k].W / 2; hl = CONFIGS[k].L / 2; m = CONFIGS[k].mass; speed = CONFIGS[k].cruise * (0.35 + Math.random() * 0.25); ext.wheels.forEach((w) => { w.pivot.position.set(w.x, w.r, w.z) }); group.traverse((o) => { if (o.isMesh) o.castShadow = false }) }
    else if (k === 'rock') { group = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), gm('#4b4f58', { flatShading: true })); group.scale.set(1.2, 0.8, 1); group.position.y = 0.5; hw = 0.8; hl = 0.8; m = 2000; group.castShadow = true; const w = new THREE.Group(); w.add(group); group = w }
    else { group = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.75, 12), gm('#ff7a1a', { emissive: '#ff4a00', emissiveIntensity: 0.4 })); c.position.y = 0.38; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12), gm('#f6ecd8')); b.position.y = 0.4; group.add(c, b); hw = 0.3; hl = 0.3; m = 30 }
    const e = { kind: k, s: sP + (ahead ?? 240 + Math.random() * 60), lat: lane, speed, group, ext, hw, hl, m, static: !veh, e: veh ? 0.3 : 0.25, spin: 0, x: 0, z: 0, psi: 0, vx: 0, vz: 0 }
    scene.add(group); traffic.push(e); return e
  }
  function disposeObj(o) { o.traverse((n) => { n.geometry && n.geometry.dispose && n.geometry.dispose(); if (n.material) [].concat(n.material).forEach((mt) => mt.dispose && mt.dispose()) }) }
  function poseTraffic(e, dt) {
    if (e.vLat) { e.lat += e.vLat * dt; e.vLat *= 0.97 }
    e.s += e.speed * dt; const f = road.frame(e.s), p = road.surface(e.s, e.lat)
    e.x = p.x; e.z = p.z; e.psi = f.psi; e.vx = f.tx * e.speed; e.vz = f.tz * e.speed
    e.group.position.set(p.x, p.y, p.z); e.group.rotation.set(Math.atan(f.slope), -f.psi, -f.bank, 'YXZ')
    if (e.ext) { e.spin = (e.spin + (e.speed / 0.45) * dt) % 6.283; e.ext.wheels.forEach((w) => { w.spin.rotation.x = -e.spin }) }
  }
  // ---------- weather + time of day
  const rainN = 260, rp = new Float32Array(rainN * 6), rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3).setUsage(THREE.DynamicDrawUsage))
  const rainMat = own(new THREE.LineBasicMaterial({ color: '#b8d0ff', transparent: true, opacity: 0.35, depthWrite: false })), rainLines = new THREE.LineSegments(rainGeo, rainMat); rainLines.frustumCulled = false; rainLines.visible = false; scene.add(rainLines)
  const rainSeed = Array.from({ length: rainN }, (_, i) => [hash(i, 9) * 30 - 15, hash(i, 10) * 14, hash(i, 11) * 44 - 36])
  const sky3 = [new THREE.Color(), new THREE.Color(), new THREE.Color()], fogC = new THREE.Color(), tmp = new THREE.Color()
  function applyConditions() {
    const T = TOD[cond.tod], skyCols = cond.tod === 'night' ? N.sky : T.sky, fogCol = cond.tod === 'night' ? N.fog : T.fog, fogD = cond.tod === 'night' ? N.fogD : T.fogD
    const wx = cond.weather; let dark = wx === 'rain' ? 0.72 : 1, fogMul = wx === 'rain' ? 1.7 : wx === 'fog' ? 3.8 : 1
    sky3.forEach((c, i) => { c.set(skyCols[i]).multiplyScalar(dark); if (wx === 'fog') c.lerp(tmp.set(fogCol), 0.7) }); skyMat.uniforms.top.value.copy(sky3[0]); skyMat.uniforms.mid.value.copy(sky3[1]); skyMat.uniforms.hor.value.copy(sky3[2])
    fogC.set(fogCol).multiplyScalar(dark); scene.fog.color.copy(fogC); scene.fog.density = fogD * fogMul; scene.background = fogC.clone()
    hemi.color.set(T.hemi[0]); hemi.groundColor.set(T.hemi[1]); hemi.intensity = T.hemi[2] * (wx === 'rain' ? 0.8 : 1); sun.color.set(T.sun[0]); sun.intensity = T.sun[1] * (wx === 'clear' ? 1 : wx === 'rain' ? 0.45 : 0.6); sunDir.set(...T.sun[2]).normalize()
    state.exposure = T.exposure; state.headI = T.head * (wx === 'clear' ? 1 : 1.4); state.lampI = T.lamps; state.glowI = T.glow; state.rain = wx === 'rain'; state.wet = wx === 'rain' ? 1 : 0
    roadMat.roughness = state.wet ? 0.3 : 0.78; roadMat.metalness = state.wet ? 0.15 : 0.05; roadMat.envMapIntensity = state.wet ? 0.9 : 0.25
    starMat.opacity = T.stars * (wx === 'clear' ? 1 : 0.15); stars.visible = starMat.opacity > 0.02; moonMat.color.set(cond.tod === 'day' ? '#fff3d8' : cond.tod === 'dusk' ? '#ffb070' : '#e6ecff'); moonMat.opacity = cond.tod === 'day' ? 0.5 : wx === 'clear' ? 1 : 0.4
    poolMat.opacity = 0.4 * T.lamps; rainLines.visible = state.rain; lampHead.material.emissiveIntensity = 0.3 + 2.7 * T.lamps
  }
  applyConditions()
  const ground2 = { y: 0 }
  function update(dt, camPos, sP, t) {
    ensureChunks(sP); if (Math.abs(sP - (update.lastS ?? -1e9)) > 6) { rebuild(sP); update.lastS = sP }
    sky.position.copy(camPos); stars.position.copy(camPos); moon.position.copy(camPos).addScaledVector(sunDir, 850)
    if (state.rain) { const a = rainGeo.attributes.position; for (let i = 0; i < rainN; i++) { const r = rainSeed[i], y = (r[1] - ((t * 18 + i * 0.7) % 14) + 14) % 14; a.setXYZ(i * 2, camPos.x + r[0], camPos.y + y - 2, camPos.z + r[2]); a.setXYZ(i * 2 + 1, camPos.x + r[0] - 0.1, camPos.y + y - 2.9, camPos.z + r[2] + 0.2) } a.needsUpdate = true }
    for (let i = traffic.length - 1; i >= 0; i--) { const e = traffic[i]; poseTraffic(e, dt); if (e.s < sP - 80 || e.s > sP + 520) { scene.remove(e.group); disposeObj(e.group); traffic.splice(i, 1) } }
  }
  const setConditions = (c) => { Object.assign(cond, c); applyConditions() }
  function dispose() { chunks.forEach((c) => { c.rg.dispose(); c.tg.dispose(); clearExtras(c) }); freeChunks.forEach((c) => { c.rg.dispose(); c.tg.dispose() }); traffic.forEach((e) => disposeObj(e.group)); disposables.forEach((o) => o && o.dispose && o.dispose()); signCache.forEach((m) => m.dispose()); scene.traverse((o) => { o.geometry && o.geometry.dispose && o.geometry.dispose() }) }
  return { scene, sun, sunDir, hemi, state, cond, setConditions, update, spawn, traffic, ensureChunks, rebuild, dispose, gMat, chunks, dhabas, signs, glowTex, N, sky, addGlow: (x, y, z, size, c) => addGlow(x, y, z, size, c), lampC, whiteC, redC, rainLines, glowBegin: () => { gn = staticGn }, glowEnd: () => { gGeo.attributes.position.needsUpdate = gGeo.attributes.color.needsUpdate = gGeo.attributes.size.needsUpdate = true; gGeo.setDrawRange(0, gn) } }
}
