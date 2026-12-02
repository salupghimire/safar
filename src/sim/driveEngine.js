// Ties the pieces together: fixed-step physics -> 3D world -> cameras. It only needs a renderer-like object
// (render / setRenderTarget / domElement / toneMappingExposure), so it also runs headless in Node for tests.
import * as THREE from 'three'
import { createRoad, LANES } from './roadModel.js'
import { createVehicle } from './vehiclePhysics.js'
import { CONFIGS } from './vehicleConfigs.js'
import { createWorld } from './world3d.js'
import { buildExterior } from './vehicles3d.js'
import { buildCabin, updateCabin } from './cabins3d.js'
import { shadowTexture } from './textures.js'
const STEP = 1 / 120
const CAM = { truck: { h: 6.4, side: 3.2, look: 1.8 }, bus: { h: 7.0, side: 3.4, look: 2.0 }, ev: { h: 3.7, side: 2.3, look: 0.9 }, suv: { h: 4.2, side: 2.5, look: 1.1 }, bike: { h: 2.9, side: 1.9, look: 1.0 } }
const angDiff = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export function createDriveEngine({ renderer, kind, paint, input, getTitle = () => '', quality = 1, view = 'chase', reduceMotion = false, makeEnv = null }) {
  const C = CONFIGS[kind], road = createRoad(11), world = createWorld({ road, kind, quality }), scene = world.scene, low = quality < 0.6
  const v = createVehicle(kind, road, { s: 220, lat: 0 }), bike = !!C.lean
  if (makeEnv) scene.environment = makeEnv(world)
  // ---- player model + cabin
  const ext = buildExterior(kind, paint ? { paint } : {}), cabin = buildCabin(kind), pivot = new THREE.Group(); pivot.rotation.order = 'YXZ'
  ext.root.position.y = -C.hRest; ext.root.add(cabin.group); pivot.add(ext.root); scene.add(pivot, ext.wheelsGroup)
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(C.W + 0.8, C.L + 0.8), new THREE.MeshBasicMaterial({ map: shadowTexture(), color: shadowTexture() ? '#ffffff' : '#000000', transparent: true, opacity: 0.55, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = -C.hRest + 0.03; pivot.add(blob)
  const spots = (bike ? [0] : [-1, 1]).map((sd) => { const l = new THREE.SpotLight(0xfff0cf, 1500, 90, 0.55, 0.55, 1.6); l.position.set(sd * C.W * 0.3, 0.85, -C.L / 2 + 0.2); l.target.position.set(sd * C.W * 0.3, 0, -C.L / 2 - 30); ext.root.add(l, l.target); return l })
  const camChase = new THREE.PerspectiveCamera(52, 1, 0.2, 1200), camFP = new THREE.PerspectiveCamera(cabin.parts.fov, 1, 0.05, 1200)
  camFP.position.copy(cabin.parts.eye); ext.root.add(camFP)
  // ---- mirrors (render targets, only on capable devices)
  const mirrors = cabin.parts.mirrors.map((m) => { const rt = new THREE.WebGLRenderTarget(m.size[0], m.size[1]); rt.texture.colorSpace = THREE.SRGBColorSpace; rt.texture.wrapS = THREE.RepeatWrapping; rt.texture.repeat.x = -1; rt.texture.offset.x = 1; const cam = new THREE.PerspectiveCamera(m.fov, m.size[0] / m.size[1], 0.3, 600); return { ...m, rt, cam } })
  // ---- state
  const S = { view, t: 0, acc: 0, last: null, spawnT: 25, vehT: 3, maxVeh: 3 + Math.round(Math.random()), shake: 0, flash: 0, hits: 0, note: '', noteT: 0, base: v.s, arrive: 0, ys: v.yw, ch: { yaw: v.psi, pos: new THREE.Vector3(), look: new THREE.Vector3(), ready: false }, frameNo: 0, mirrorsOn: !low, speedAvg: 0, home: 6 }
  const tmpV = new THREE.Vector3(), tmpD = new THREE.Vector3(), tail = new THREE.Vector3()
  const cfgCam = CAM[kind]
  // ---- fuel: the tank drains with distance; Refuel / Charge (key F) stops the vehicle, fills it, then it drives on
  const FUEL_KM = { truck: 15, bus: 14, suv: 10, ev: 8, bike: 6 } // % of a full tank per km
  const PICK_WAIT = 3 // seconds on the green spot (bikes do not wait)
  Object.assign(S, { fuel: 100, refuelReq: false, lowWarned: false, lastS: v.s, pick: null, pickCd: 14, pickups: 0, pkMsg: '', pkMsgT: 0, pc: null, ph: false, fc: null, fh: false })
  const spotG = new THREE.Group(), spotMat = new THREE.MeshBasicMaterial({ color: 0x2ee06a, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })
  const spotM = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 7.5), spotMat); spotM.rotation.x = -Math.PI / 2; spotG.add(spotM); spotG.visible = false; scene.add(spotG)
  const say = (t, sec = 4) => { S.pkMsg = t; S.pkMsgT = sec }
  function startPickup() {
    let s = v.s + 330 + Math.random() * 120, n = 0
    while (road.railAt(s) && n++ < 16) s += 40
    const lat = LANES.reduce((a, b) => (Math.abs(b - v.latT) < Math.abs(a - v.latT) ? b : a), LANES[1])
    S.pick = { s, lat, state: 'ahead', t: 0 }
    const f = road.frame(s), p = road.surface(s, lat)
    spotG.position.set(p.x, p.y + 0.07, p.z); spotG.rotation.set(Math.atan(f.slope), -f.psi, -f.bank, 'YXZ'); spotG.visible = true
    say(`Passenger waiting ${Math.round(s - v.s)} m ahead - ${bike ? 'ride through' : 'stop on'} the green spot`, 6)
  }
  function endPickup(msg, cd) { S.pick = null; S.pc = null; S.ph = false; spotG.visible = false; S.pickCd = cd; say(msg, 3.5) }
  function updatePickup(dt) {
    S.pc = null; S.ph = false
    const P = S.pick
    if (!P) { S.pickCd -= dt; if (S.pickCd <= 0) startPickup(); return }
    const d = P.s - v.s, laneOk = Math.abs(v.lat - P.lat) < 2
    spotMat.opacity = 0.42 + 0.14 * Math.sin(S.t * 4)
    if (P.state === 'waiting') { S.ph = true; P.t += dt; if (P.t >= PICK_WAIT) { S.pickups++; endPickup('Passenger on board ✓ +200', 8) } return }
    if (bike) { if (laneOk && Math.abs(d) < 3) { S.pickups++; endPickup('Passenger on board ✓ +200', 8) } else if (d < -5) endPickup('Passenger missed - the next one is coming', 4); return }
    if (laneOk && d < 110 && d > -2 && !(input.current && input.current.throttle)) S.pc = Math.max(1.2, Math.sqrt(2 * 2.4 * Math.max(0, d - 0.8)))
    if (laneOk && d < 2.5 && d > -3 && Math.abs(v.vx) < 1.6) { P.state = 'waiting'; P.t = 0; S.ph = true; S.pc = null; say('Passenger boarding…', PICK_WAIT) }
    else if (d < -4) endPickup('Passenger missed - the next one is coming', 4)
  }
  function updateFuel(dt) {
    S.fc = null; S.fh = false
    const ds = v.s - S.lastS; S.lastS = v.s
    if (ds > 0 && ds < 50) S.fuel = Math.max(0, S.fuel - ds * (FUEL_KM[kind] / 1000) * (v.boostT > 0 ? 2 : 1))
    if (S.refuelReq) {
      if (input.current && input.current.throttle) { S.refuelReq = false; S.note = 'Refuel cancelled'; S.noteT = 2 }
      else if (v.vx > 0.8) S.fc = 0
      else { S.fh = true; S.fuel = Math.min(100, S.fuel + 60 * dt); if (S.fuel >= 100) { S.refuelReq = false; S.fh = false; S.note = kind === 'ev' ? 'Fully charged ⚡' : 'Tank full ⛽'; S.noteT = 2.5 } }
    }
    if (S.fuel > 20) S.lowWarned = false
    if (S.fuel <= 20 && S.fuel > 0 && !S.lowWarned) { S.lowWarned = true; S.note = kind === 'ev' ? 'Battery low - stop and charge' : 'Fuel low - stop and refuel'; S.noteT = 3 }
    if (S.fuel <= 0 && !v.noFuel) { S.note = kind === 'ev' ? 'Battery empty - stop and charge' : 'Out of fuel - stop and refuel'; S.noteT = 4 }
    v.noFuel = S.fuel <= 0
  }
  function applyHolds() { v.cap = S.pc == null ? S.fc : S.fc == null ? S.pc : Math.min(S.pc, S.fc); v.hold = !!(S.ph || S.fh) }
  function refuel() {
    if (S.refuelReq) { S.refuelReq = false; return }
    if (S.fuel >= 99.5) { S.note = 'Already full'; S.noteT = 2; return }
    S.refuelReq = true; S.note = 'Slowing down to refuel…'; S.noteT = 2
  }
  const VEH = ['truck', 'bus', 'ev', 'suv', 'bike'] // other road users: only 3-4 vehicles at a time
  for (let i = 0; i < 3; i++) world.spawn(v.s, VEH[Math.floor(Math.random() * VEH.length)], 110 + i * 95)
  function applyView() {
    const cab = S.view === 'cabin'
    ext.shell.visible = !cab || bike; ext.wheelsGroup.visible = !cab; cabin.group.visible = cab
    ext.shell.traverse((o) => { if (o.userData && o.userData.rider) o.visible = !cab })
  }
  applyView()
  function syncPlayer() {
    pivot.position.set(v.x, v.yw, v.z); pivot.rotation.set(v.th, -v.psi, bike ? -v.lean : -v.ph)
    const sn = Math.sin(v.psi), cs = Math.cos(v.psi)
    for (const w of ext.wheels) {
      const wx = v.x + cs * w.x - w.z * sn, wz = v.z + sn * w.x + w.z * cs, gy = road.ground(wx, wz, v.s, world.state.wet).y
      w.pivot.position.set(wx, gy + w.r, wz); w.pivot.rotation.set(0, -(v.psi + (w.front ? v.delta : 0)), bike ? -v.lean : 0, 'YXZ'); w.spin.rotation.x = -v.wheelRot
    }
    if (bike) ext.steer.rotation.y = -v.delta * 0.9
    const braking = v.brk > 0.15; ext.setBrake(braking)
    const hi = world.state.headI * 1500; spots.forEach((l) => (l.intensity = hi * (kind === 'truck' || kind === 'bus' ? 1.3 : 1)))
  }
  function updateCamera(dt) {
    const sr = Math.min(1, Math.abs(v.vx) / C.vmax)
    S.ys += (v.yw - S.ys) * (1 - Math.exp(-dt * 4)); S.ch.yaw += angDiff(v.psi - S.ch.yaw) * (1 - Math.exp(-dt * 3.2))
    const k = S.view === 'chase' ? 1 : 0; let mode = S.view
    if (mode === 'chase') {
      const back = C.cameraBack * (0.85 + 0.3 * sr) - v.ax * 0.12, fy = Math.sin(S.ch.yaw), fz = -Math.cos(S.ch.yaw), rx = Math.cos(S.ch.yaw), rz = Math.sin(S.ch.yaw)
      tmpV.set(v.x - fy * back + rx * cfgCam.side, S.ys + cfgCam.h - C.hRest, v.z - fz * back + rz * cfgCam.side)
      if (!S.ch.ready) { S.ch.pos.copy(tmpV); S.ch.ready = true } else S.ch.pos.lerp(tmpV, 1 - Math.exp(-dt * 5))
      const gy = road.ground(S.ch.pos.x, S.ch.pos.z, v.s).y; if (S.ch.pos.y < gy + 1.4) S.ch.pos.y = gy + 1.4
      tmpD.set(v.x + fy * 8, S.ys - C.hRest + cfgCam.look, v.z + fz * 8); S.ch.look.lerp(tmpD, S.ch.ready ? 1 - Math.exp(-dt * 8) : 1)
      camChase.position.copy(S.ch.pos); camChase.lookAt(S.ch.look); const fov = 52 + sr * 10 + Math.min(1, Math.abs(v.ax) / 6) * 0 // wider when fast
      if (Math.abs(camChase.fov - fov) > 0.05) { camChase.fov = fov; camChase.updateProjectionMatrix() }
    } else { camFP.position.set(cabin.parts.eye.x, cabin.parts.eye.y - Math.max(-0.03, Math.min(0.03, v.vh * 0.03)), cabin.parts.eye.z); camFP.rotation.set(-v.th * 0.2, -v.delta * 0.45, bike ? -v.lean * 0.6 : 0) }
    return mode
  }
  function renderMirrors() {
    if (S.view !== 'cabin' || !S.mirrorsOn) { mirrors.forEach((m) => m.mesh.material.map && (m.mesh.material.map = null, m.mesh.material.color.set('#10151c'), m.mesh.material.needsUpdate = true)); return }
    ext.shell.visible = true; ext.wheelsGroup.visible = true; cabin.group.visible = false; ext.shell.traverse((o) => { if (o.userData && o.userData.rider) o.visible = true })
    mirrors.forEach((m, i) => {
      if ((S.frameNo + i) % (m.id === 'rear' ? 2 : 3) !== 0) return
      tmpV.copy(m.pos); ext.root.localToWorld(tmpV); tmpD.set(Math.sin(m.yaw), 0, 1).transformDirection(ext.root.matrixWorld)
      m.cam.position.copy(tmpV); m.cam.lookAt(tmpV.x + tmpD.x, tmpV.y + tmpD.y, tmpV.z + tmpD.z); renderer.setRenderTarget(m.rt); renderer.render(scene, m.cam); renderer.setRenderTarget(null)
      if (m.mesh.material.map !== m.rt.texture) { m.mesh.material.map = m.rt.texture; m.mesh.material.color.set('#ffffff'); m.mesh.material.needsUpdate = true }
    })
    applyView()
  }
  function physics() {
    for (let i = 0; i < 6 && S.acc >= STEP; i++, S.acc -= STEP) {
      v.step(input.current || {}, STEP)
      const obs = world.traffic.filter((e) => !e.collided && Math.abs(e.s - v.s) < 30)
      const ev = v.collide(obs)
      for (const e of ev) { if (e.type === 'crash' && e.ob) { e.ob.collided = true; const t = road.frame(e.ob.s); if (!e.ob.static) e.ob.speed = Math.max(0, (e.ob.vx || 0) * t.tx + (e.ob.vz || 0) * t.tz); e.ob.vLat = Math.sign(e.ob.x - v.x || 1) * 3 }
        if (e.impact > 1.2) { S.hits++; S.shake = Math.min(1, e.impact / 12); S.flash = Math.min(1, 0.3 + e.impact / 14); S.note = 'Bump! Easing off, recovering…'; S.noteT = 2; navigator.vibrate?.(60) } }
    }
    if (S.acc > STEP * 6) S.acc = 0
  }
  function frame(now) {
    if (S.last === null) S.last = now; const dt = Math.min(0.05, Math.max(0, (now - S.last) / 1000)); S.last = now; S.t += dt; S.acc += dt; S.frameNo++
    updatePickup(dt); updateFuel(dt); applyHolds()
    physics()
    S.vehT -= dt; if (S.vehT <= 0) { S.vehT = 2 + Math.random() * 3; if (world.traffic.filter((e) => !e.static).length < S.maxVeh) world.spawn(v.s, VEH[Math.floor(Math.random() * VEH.length)]) }
    S.spawnT -= dt; if (S.spawnT <= 0) { S.spawnT = 20 + Math.random() * 10; world.spawn(v.s, Math.random() < 0.5 ? 'rock' : 'cone') } // rare road debris
    S.shake = Math.max(0, S.shake - dt * 2.5); S.flash = Math.max(0, S.flash - dt * 2); S.noteT = Math.max(0, S.noteT - dt); S.pkMsgT = Math.max(0, S.pkMsgT - dt); if (S.noteT === 0) S.note = ''
    const km = (v.s - S.base) / 1000; if (km >= S.home && !S.arrive) { S.arrive = 4; S.note = 'घर पुग्यो — Welcome home ❤'; S.noteT = 4 } if (S.arrive > 0) { S.arrive -= dt; if (S.arrive <= 0) S.base = v.s }
    syncPlayer(); pivot.updateMatrixWorld(true)
    const out = v.out(); updateCabin(cabin.parts, out, S.t, { rain: world.state.rain, lateral: v.ay / 6, pitch: v.th, bump: Math.min(1, Math.abs(v.vh) * 3), title: getTitle(), mode: S.view === 'chase' ? 'CHASE' : 'CABIN' })
    // dynamic glows: tail lights of the player and the traffic
    world.glowBegin()
    const tl = (g, hl, hw, y, br) => { for (const sd of [-1, 1]) { tail.set(sd * hw, y, hl); g.localToWorld(tail); world.addGlow(tail.x, tail.y, tail.z, br ? 1.5 : 0.8, world.redC) } }
    if (S.view === 'chase') tl(ext.root, C.L / 2, C.W * 0.38, 0.95, v.brk > 0.15)
    world.traffic.forEach((e) => { if (e.ext) { e.group.updateMatrixWorld(); tl(e.group, e.hl, e.hw * 0.7, 0.95, false) } })
    world.glowEnd()
    const mode = updateCamera(dt); world.update(dt, mode === 'chase' ? camChase.position : camFP.getWorldPosition(tmpV.clone()), v.s, S.t)
    world.gMat.uniforms.uScale.value = (renderer.domElement.height || 600) / (2 * Math.tan(((mode === 'chase' ? camChase.fov : camFP.fov) * Math.PI) / 360))
    renderer.toneMappingExposure = world.state.exposure
    if (S.shake > 0 && !reduceMotion) { const cam = mode === 'chase' ? camChase : camFP; cam.position.x += (Math.random() - 0.5) * S.shake * 0.25; cam.position.y += (Math.random() - 0.5) * S.shake * 0.25 }
    renderMirrors()
    renderer.render(scene, mode === 'chase' ? camChase : camFP)
  }
  function resize(w, h) { const a = w / Math.max(1, h); [camChase, camFP].forEach((c) => { c.aspect = a; c.updateProjectionMatrix() }); camChase.fov = 52 + (a < 1 ? Math.min(28, (1 - a) * 40) : 0); camChase.updateProjectionMatrix() }
  const hud = () => { const o = v.out(); return { kmh: Math.round(o.kmh), gear: o.gear, left: Math.max(0, S.home - (v.s - S.base) / 1000), hits: S.hits, note: S.note, flash: S.flash, rpm: Math.round(o.rpm), boost: Math.ceil(v.boostT), ready: v.boostCd <= 0 && v.boostT <= 0, cd: Math.ceil(v.boostCd), fuel: Math.round(S.fuel), refueling: S.refuelReq, pickups: S.pickups, pickMsg: S.pkMsgT > 0 ? S.pkMsg : '', pick: S.pick ? { state: S.pick.state, dist: Math.max(0, Math.round(S.pick.s - v.s)), wait: Math.max(0, Math.ceil(PICK_WAIT - S.pick.t)) } : null } }
  function dispose() { spotM.geometry.dispose(); spotMat.dispose(); mirrors.forEach((m) => m.rt.dispose()); world.dispose(); pivot.traverse((o) => { o.geometry && o.geometry.dispose(); o.material && [].concat(o.material).forEach((m) => m.dispose && m.dispose()) }); ext.wheelsGroup.traverse((o) => { o.geometry && o.geometry.dispose() }); scene.environment && scene.environment.dispose && scene.environment.dispose() }
  return { v, world, road, ext, cabin, pivot, camChase, camFP, state: S, frame, resize, hud, dispose, setView(x) { S.view = x; applyView(); S.ch.ready = false }, setConditions(c) { world.setConditions(c) }, refuel, STEP }
}
