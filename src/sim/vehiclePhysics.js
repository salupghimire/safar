// Planar vehicle dynamics (bicycle model with load-dependent tyres and a friction circle) + a 3-DOF sprung body
// (heave / pitch / roll) driven by the real ground height under each wheel. Fixed-step, no rendering code.
import { CONFIGS } from './vehicleConfigs.js'
import { ROAD_HALF, WALL } from './roadModel.js'
const G = 9.81, TAU = Math.PI * 2
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

export function createVehicle(kind, road, o = {}) {
  const C = CONFIGS[kind], bike = !!C.lean, ms = C.mass * 0.9, nf = bike ? 1 : 2
  const corners = bike ? [{ x: C.a, y: 0 }, { x: -C.b, y: 0 }] : [{ x: C.a, y: -C.track / 2 }, { x: C.a, y: C.track / 2 }, { x: -C.b, y: -C.track / 2 }, { x: -C.b, y: C.track / 2 }]
  const shF = C.b / C.Lw, shR = C.a / C.Lw
  const sp = corners.map((c) => { const front = c.x > 0, m = (ms * (front ? shF : shR)) / nf, fr = C.susp.f * (front ? 1 : 1.1), k = m * (TAU * fr) ** 2, c0 = G / (TAU * fr) ** 2; return { k, c0, m, cd: 2 * C.susp.zeta * Math.sqrt(k * m), free: C.hRest + c0 } })
  const s0 = o.s ?? 220, lat0 = o.lat ?? 0, p = road.surface(s0, lat0), f = road.frame(s0)
  const v = { C, kind, bike, road, wet: o.wet || 0, x: p.x, z: p.z, psi: f.psi, vx: C.cruise, vy: 0, r: 0, delta: 0, latT: lat0, s: s0, lat: lat0,
    yw: 0, th: 0, ph: 0, vh: 0, wth: 0, wph: 0, thr: 0, brk: 0, I: 0.4, gear: 0, gearT: 0, rpm: C.engine.idle, ax: 0, ay: 0, lean: 0, wheelRot: 0,
    gnd: [], gPrev: [], Fz: [], contact: null, hit: 0, t: 0, revMode: false, boostT: 0, boostCd: 20, boostHeld: false, railCd: 0, dtc: 1 / 120, cap: null, hold: false, noFuel: false }
  const world = (i) => { const c = corners[i], sn = Math.sin(v.psi), cs = Math.cos(v.psi); return { x: v.x + sn * c.x + cs * c.y, z: v.z - cs * c.x + sn * c.y } }
  const sample = () => { for (let i = 0; i < corners.length; i++) { const w = world(i); v.gnd[i] = road.ground(w.x, w.z, v.s, v.wet) } }
  sample()
  const gC = road.ground(v.x, v.z, v.s, v.wet); v.yw = gC.y + C.hRest
  v.th = (v.gnd[0].y - v.gnd[bike ? 1 : 2].y) / C.Lw; if (!bike) v.ph = ((v.gnd[0].y + v.gnd[2].y) - (v.gnd[1].y + v.gnd[3].y)) / (2 * C.track)
  v.gPrev = v.gnd.map((g) => g.y)

  v.autoGear = () => { const e = C.engine; if (e.type === 'ev') return; const wOm = Math.abs(v.vx) / C.rW; let g = e.gears.length - 1; while (g > 0 && (wOm * e.gears[g] * e.final * 60) / TAU < e.down * 1.3) g--; v.gear = g; v.rpm = Math.max(e.idle, (wOm * e.gears[g] * e.final * 60) / TAU) }
  v.autoGear()
  v.step = (inp, dt) => {
    v.t += dt; v.dtc = dt
    const sn = Math.sin(v.psi), cs = Math.cos(v.psi), e = C.engine
    // ---- ground contact under every wheel (shared world coordinates)
    sample()
    const gc = road.ground(v.x, v.z, v.s, v.wet); v.s = gc.s; v.lat = gc.lat; v.frame = gc.frame
    if (v.s < 12 && v.vx < 0) v.vx = 0
    let muG = 0, rollF = 0; v.gnd.forEach((g) => { muG += g.mu; rollF += g.roll }); muG /= v.gnd.length; rollF /= v.gnd.length
    const mu = C.mu * muG
    // ---- suspension: spring-damper per wheel, forces integrate heave / pitch / roll
    let sumF = 0, Mp = 0, Mr = 0
    for (let i = 0; i < corners.length; i++) {
      const c = corners[i], S = sp[i], u = v.yw + v.th * c.x - v.ph * c.y
      const comp = S.free - (u - v.gnd[i].y), gdot = (v.gnd[i].y - v.gPrev[i]) / dt, ud = v.vh + v.wth * c.x - v.wph * c.y
      let F = S.k * comp + S.cd * (gdot - ud)
      const over = comp - S.c0 - C.susp.travel; if (over > 0) F += S.k * 8 * over
      v.Fz[i] = Math.max(0, F); sumF += v.Fz[i]; Mp += v.Fz[i] * c.x; Mr += -v.Fz[i] * c.y
      v.gPrev[i] = v.gnd[i].y
    }
    v.vh += (sumF / ms - G) * dt; v.yw += v.vh * dt
    v.wth += ((Mp + ms * v.ax * C.hcg) / C.Ip) * dt; v.th += v.wth * dt
    if (!bike) { v.wph += ((Mr - ms * v.ay * C.hcg) / C.Ir) * dt; v.ph += v.wph * dt }
    const rawF = bike ? v.Fz[0] : v.Fz[0] + v.Fz[1], rawR = bike ? v.Fz[1] : v.Fz[2] + v.Fz[3]
    v.fzF = v.fzF === undefined ? rawF : v.fzF + (rawF - v.fzF) * Math.min(1, dt * 18); v.fzR = v.fzR === undefined ? rawR : v.fzR + (rawR - v.fzR) * Math.min(1, dt * 18) // tyre load relaxation
    const Fzf = Math.max(0.2 * C.mass * G * shF, v.fzF), Fzr = Math.max(0.2 * C.mass * G * shR, v.fzR)
    // ---- driver: W / Space / S, otherwise automatic cruise control
    const speed = v.vx, axis = inp.steer ? clamp(inp.steer, -1, 1) : (inp.right ? 1 : 0) - (inp.left ? 1 : 0), latMax = Math.max(1, ROAD_HALF - C.W / 2 - (bike ? 0.8 : 0.25)) // the lane target can never leave the asphalt
    const rev = !!inp.rev && C.reverse > 0, wantRev = rev || (!!inp.slow && !inp.throttle && speed < 1.2 && C.reverse > 0)
    // booster: ready 20 s after the start, then once every 60 s; lasts 5 s (key Shift / B or the Boost button)
    if (inp.boost && !v.boostHeld && v.boostCd <= 0 && v.boostT <= 0) { v.boostT = 5; v.boostCd = 60 }
    v.boostHeld = !!inp.boost; v.boostT = Math.max(0, v.boostT - dt); v.boostCd = Math.max(0, v.boostCd - dt)
    const boosting = v.boostT > 0 && !inp.brake && !wantRev, vcap = C.vmax * (boosting ? 1.3 : 1)
    let thrT = 0, brkT = 0
    if (inp.brake) { brkT = 1 }
    else if (rev) { if (speed > 0.5) brkT = 0.7; else if (inp.throttle) thrT = -0.9; else brkT = Math.abs(speed) > 0.15 ? 0.4 : 0 } // R: gas drives backwards
    else if (wantRev) { thrT = -0.4 }
    else if (inp.throttle && !inp.slow) { thrT = 1; v.I = clamp(v.thr, 0, 0.8) }
    else if (inp.slow) { brkT = speed > 1.2 ? 0.3 : 0 }
    else { const er = C.cruise - speed; v.I = clamp(v.I + er * 0.12 * dt, 0, 0.8); thrT = clamp(0.3 * er + v.I, 0, 1); if (speed > C.cruise + 0.3) brkT = clamp((speed - C.cruise - 0.3) * 0.05, 0, 0.18) }
    if (boosting) thrT = 1
    // pickup: ease down so the vehicle stops on the green spot (cap), stand still while the passenger boards (hold); empty tank = no drive
    if (v.cap != null && !inp.brake && !rev && !wantRev) { const er2 = v.cap - speed; if (er2 < 0) { thrT = Math.min(thrT, 0); brkT = Math.max(brkT, clamp(-er2 * 0.35, 0, 0.8)) } else thrT = Math.min(thrT, clamp(0.3 * er2 + v.I, 0, 1)) }
    if (v.hold) { thrT = 0; brkT = 1 }
    if (v.noFuel) { thrT = Math.min(thrT, 0); brkT = Math.max(brkT, speed > 0.3 ? 0.3 : 0) }
    v.thr += clamp(thrT - v.thr, -3.5 * dt, 2.2 * dt); v.brk += clamp(brkT - v.brk, -4 * dt, 3.2 * dt); v.revMode = wantRev || (v.revMode && speed < 0.3 && !!inp.slow)
    // ---- engine, gearbox
    const isEV = e.type === 'ev', ratio = e.gears[v.gear] * e.final, wOm = Math.abs(speed) / C.rW
    let rpm = wOm * ratio * 60 / TAU; if (!isEV) rpm = clamp(rpm, e.idle, e.red)
    if (!isEV && v.thr >= 0 && speed > -0.5) { v.gearT -= dt; if (v.gearT <= 0) { if (rpm > e.up && v.gear < e.gears.length - 1) { v.gear++; v.gearT = 0.8 } else if (rpm < e.down && v.gear > 0) { v.gear--; v.gearT = 0.8 } } }
    v.rpm += (rpm - v.rpm) * Math.min(1, dt * 12)
    const x = isEV ? 0 : rpm / e.red; let Fd = 0
    if (v.thr > 0) { const T = isEV ? Math.min(e.tmax, e.pmax / Math.max(rpm * TAU / 60, 1)) : e.tmax * clamp(1 - 1.6 * (x - 0.5) ** 2, 0.35, 1); Fd = (T * ratio * e.eff / C.rW) * v.thr; Fd *= (boosting ? 1.9 : 1) * clamp(1 - (speed - vcap) / 1.5, 0, 1) }
    else if (v.thr < 0 && speed > -C.reverse) Fd = -(e.tmax * e.gears[0] * e.final * 0.5 * e.eff / C.rW) * (-v.thr) * 0.5
    let Fe = 0; if (v.thr < 0.03 && speed > 1.5) Fe = isEV ? -C.regen * C.mass * G * ss(1.5, 4, speed) * (1 + 1.2 * v.brk) : -e.brake * x * (ratio / (e.gears[0] * e.final) + 0.3)
    const Fb = -Math.tanh(speed * 3) * v.brk * C.brakeG * C.mass * G
    let Fxf = 0, Fxr = 0; const dF = Fd + Fe
    if (C.drive === 'rwd') Fxr += dF; else if (C.drive === 'awd') { Fxf += 0.4 * dF; Fxr += 0.6 * dF } else Fxf += dF
    Fxf += 0.65 * Fb; Fxr += 0.35 * Fb
    Fxf = clamp(Fxf, -0.98 * mu * Fzf, 0.98 * mu * Fzf); Fxr = clamp(Fxr, -0.98 * mu * Fzr, 0.98 * mu * Fzr)
    // ---- steering: lane-keeping assist (pure pursuit) while moving, steering input moves the lane target
    let dT
    if (!wantRev && (speed > 0.6 || (axis === 0 && v.assist))) { v.assist = true
      v.latT = clamp(v.latT + axis * C.latRate * Math.min(1, speed / 6) * dt, -latMax, latMax)
      if (bike) v.latT = clamp(v.latT, v.lat - 2.2, v.lat + 2.2) // a bike only leans so far ahead of itself: quick but no overshoot
      const Ld = bike ? clamp(3.5 + 0.7 * speed, 6, 26) : clamp(5 + 1.0 * speed, 7, 42), pt = road.surface(v.s + Ld, v.latT), dx = pt.x - v.x, dz = pt.z - v.z
      const fw = dx * sn - dz * cs, rt = dx * cs + dz * sn
      dT = Math.atan((2 * C.Lw * Math.sin(Math.atan2(rt, Math.max(fw, 0.1)))) / Math.max(Math.hypot(fw, rt), 1)) + clamp(0.012 * (12 / Math.max(speed, 12)) ** 2 * (v.latT - v.lat), -0.04, 0.04)
    } else { v.assist = false; dT = axis * C.lock * 0.7; if (axis !== 0 || wantRev) v.latT = v.lat }
    const lim = Math.min(C.lock / (1 + (speed / C.v0) ** 2), 2.5 * Math.atan((0.9 * mu * G * C.Lw) / Math.max(speed * speed, 1)))
    dT = clamp(dT, -lim, lim)
    v.delta += clamp(dT - v.delta, -C.steerRate * dt * (Math.abs(dT) < Math.abs(v.delta) ? 1.6 : 1), C.steerRate * dt * (Math.abs(dT) < Math.abs(v.delta) ? 1.6 : 1))
    // ---- tyres + body forces
    const d = v.delta, vxs = Math.max(Math.abs(v.vx), 0.5)
    const af = Math.atan2(v.vy + C.a * v.r, vxs) - d, ar = Math.atan2(v.vy - C.b * v.r, vxs)
    const mf = Math.sqrt(Math.max(1, (mu * Fzf) ** 2 - Fxf ** 2)), mr = Math.sqrt(Math.max(1, (mu * Fzr) ** 2 - Fxr ** 2))
    const F0f = C.mass * G * shF, F0r = C.mass * G * shR // tyre load sensitivity: stiffness grows slower than load (keeps braking-in-a-turn stable)
    const Cf = C.cal * F0f * (Fzf / F0f) ** (C.loadExp ?? 0.65), Cr = C.cal * (C.rb || 1.12) * F0r * (Fzr / F0r) ** (C.loadExp ?? 0.65)
    const Fyf = -mf * Math.tanh((Cf * af) / mf), Fyr = -mr * Math.tanh((Cr * ar) / mr)
    const grade = (bike ? v.gnd[0].y - v.gnd[1].y : (v.gnd[0].y + v.gnd[1].y - v.gnd[2].y - v.gnd[3].y) / 2) / C.Lw
    const tilt = bike ? 0 : ((v.gnd[0].y + v.gnd[2].y) - (v.gnd[1].y + v.gnd[3].y)) / (2 * C.track)
    const aero = 0.5 * 1.2 * C.cdA * speed * Math.abs(speed), roll = C.crr * rollF * C.mass * G * Math.tanh(speed * 4)
    const Fx = Fxf * Math.cos(d) - Fyf * Math.sin(d) + Fxr - C.mass * G * grade - aero - roll
    const Fy = Fxf * Math.sin(d) + Fyf * Math.cos(d) + Fyr + C.mass * G * tilt
    const Mz = C.a * (Fxf * Math.sin(d) + Fyf * Math.cos(d)) - C.b * Fyr - C.Iz * (C.yd || 1.5) * (v.r - v.vx * (v.frame ? v.frame.kappa : 0)) // yaw damping about the road's own turn rate
    v.ax += (Fx / C.mass - v.ax) * Math.min(1, dt * 10); v.ay += (Fy / C.mass - v.ay) * Math.min(1, dt * 10)
    v.vx += (Fx / C.mass + v.vy * v.r) * dt; v.vy += (Fy / C.mass - v.vx * v.r) * dt; v.r += (Mz / C.Iz) * dt
    const w = v.vx > 0 ? ss(1.2, 4.5, v.vx) : 0
    if (w < 1) { const rk = (v.vx * Math.tan(v.delta)) / C.Lw; v.r = v.r * w + rk * (1 - w); v.vy = v.vy * w + C.b * rk * (1 - w) }
    if (bike) { // lean follows the turn (a bit more than the pure balance angle), fades in with speed so a slow bike stays upright, and responds faster
      const target = clamp(Math.atan((v.vx * v.r) / G) * 1.15, -0.8, 0.8) * ss(0.5, 3.5, Math.abs(v.vx))
      v.lean += (target - v.lean) * Math.min(1, dt / 0.08)
      if (v.vx > vcap) v.vx += (vcap - v.vx) * Math.min(1, dt * 4) // top speed limit (was exceeded: 125 vs 120 km/h)
    }
    // ---- integrate in world coordinates
    v.psi += v.r * dt
    const sn2 = Math.sin(v.psi), cs2 = Math.cos(v.psi)
    v.x += (v.vx * sn2 + v.vy * cs2) * dt; v.z += (-v.vx * cs2 + v.vy * sn2) * dt
    v.wheelRot = (v.wheelRot + (v.vx / C.rW) * dt) % TAU
    v.hit = Math.max(0, v.hit - dt)
  }
  // ---- collisions: vehicle box vs obstacle boxes (+ guardrail wall), impulse based
  v.collide = (obstacles) => {
    const events = []
    const T = { x: Math.sin(v.psi), z: -Math.cos(v.psi) }, R = { x: Math.cos(v.psi), z: Math.sin(v.psi) }
    const hw = C.W / 2, hl = C.L / 2
    for (const ob of obstacles) {
      const oT = { x: Math.sin(ob.psi), z: -Math.cos(ob.psi) }, oR = { x: Math.cos(ob.psi), z: Math.sin(ob.psi) }
      const dx = v.x - ob.x, dz = v.z - ob.z
      let best = Infinity, n = null
      for (const ax of [T, R, oT, oR]) {
        const rA = hl * Math.abs(T.x * ax.x + T.z * ax.z) + hw * Math.abs(R.x * ax.x + R.z * ax.z)
        const rB = ob.hl * Math.abs(oT.x * ax.x + oT.z * ax.z) + ob.hw * Math.abs(oR.x * ax.x + oR.z * ax.z)
        const dist = dx * ax.x + dz * ax.z, ov = rA + rB - Math.abs(dist)
        if (ov <= 0) { n = null; best = -1; break }
        if (ov < best) { best = ov; n = { x: dist >= 0 ? ax.x : -ax.x, z: dist >= 0 ? ax.z : -ax.z } }
      }
      if (!n) continue
      const mo = ob.static ? Infinity : ob.m, wvx = v.vx * T.x + v.vy * R.x, wvz = v.vx * T.z + v.vy * R.z
      const rvx = wvx - (ob.vx || 0), rvz = wvz - (ob.vz || 0), vn = rvx * n.x + rvz * n.z
      const share = ob.static ? 1 : (1 / C.mass) / (1 / C.mass + 1 / mo)
      v.x += n.x * best * share; v.z += n.z * best * share
      if (vn < 0) {
        const rcx = -n.x * hw, rcz = -n.z * hl, cross = rcx * n.z - rcz * n.x, e2 = ob.e ?? 0.2
        const j = (-(1 + e2) * vn) / (1 / C.mass + (ob.static ? 0 : 1 / mo) + (cross * cross) / C.Iz)
        const nvx = wvx + (j * n.x) / C.mass, nvz = wvz + (j * n.z) / C.mass
        v.vx = nvx * T.x + nvz * T.z; v.vy = nvx * R.x + nvz * R.z
        v.r += -((rcz * j * n.x - rcx * j * n.z) / C.Iz) * 0.5
        if (!ob.static) { ob.vx = (ob.vx || 0) - (j * n.x) / mo; ob.vz = (ob.vz || 0) - (j * n.z) / mo }
        v.hit = 0.6; events.push({ type: 'crash', impact: -vn, ob })
      }
    }
    // road-edge barrier: a soft, body-aware wall just outside the shoulder (the guardrail where one is drawn).
    // It eases the vehicle back, scrubs a little speed and lines it up with the road - no snapping, no bouncing.
    const fr = v.frame, dtc = v.dtc
    v.railCd = Math.max(0, v.railCd - dtc)
    if (fr) {
      const dth = Math.atan2(Math.sin(v.psi - fr.psi), Math.cos(v.psi - fr.psi)), ext = hw * Math.abs(Math.cos(dth)) + hl * Math.abs(Math.sin(dth))
      const sg = v.lat >= 0 ? 1 : -1, pen = Math.abs(v.lat) + ext - WALL
      if (pen > 0) {
        const nx = -sg * fr.rx, nz = -sg * fr.rz, k = Math.min(1, 0.3 + pen * 1.5)
        v.x += nx * pen * k; v.z += nz * pen * k
        const wvx = v.vx * T.x + v.vy * R.x, wvz = v.vx * T.z + v.vy * R.z, vn = wvx * nx + wvz * nz
        if (vn < 0) {
          const nvx = wvx - 1.05 * vn * nx, nvz = wvz - 1.05 * vn * nz; v.vx = nvx * T.x + nvz * T.z; v.vy = nvx * R.x + nvz * R.z
          if (-vn > 1.2 && v.railCd <= 0) { v.hit = 0.6; v.railCd = 0.6; events.push({ type: 'rail', impact: -vn }) }
        }
        v.vx *= 1 - 0.9 * dtc; v.vy *= 1 - 4 * dtc; v.psi -= dth * Math.min(1, 4 * dtc); v.r *= 1 - Math.min(1, 10 * dtc)
      }
    }
    return events
  }
  v.out = () => ({ kmh: Math.max(0, v.vx * 3.6), speed: v.vx, rpm: v.rpm, gear: v.revMode || v.vx < -0.2 ? 'R' : C.engine.type === 'ev' ? 'D' : String(v.gear + 1), steerWheel: clamp(v.delta * C.steerRatio, -3.6, 3.6), throttle: v.thr, brake: v.brk, powerPct: C.engine.type === 'ev' ? clamp(v.thr, 0, 1) : v.rpm / C.engine.red })
  return v
}
