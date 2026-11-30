// Shared vehicle movement model. Keyboard and touch both feed the same input object
// ({throttle,brake,slow,left,right}) and every renderer reads the same state.
// Speeds are normalised: 1.0 = 140 km/h. Profile rates are in km/h per second.
export const KMH = 140
export const EDGE = 0.9 // lateral limit (road edge = 1.0)
export const PROFILES = {
  bus:   { cruise: 60, max: 95,  acc: 12, coast: 6, brake: 38, engine: 14, crawl: 20, steer: 1.8, ret: 3.2, lat: 0.95, roll: -0.05, pitch: 0.03,  wheel: 0.45, wr: 0.5 },
  truck: { cruise: 50, max: 85,  acc: 8,  coast: 5, brake: 30, engine: 12, crawl: 15, steer: 1.5, ret: 2.8, lat: 0.85, roll: -0.06, pitch: 0.04,  wheel: 0.4,  wr: 0.55 },
  ev:    { cruise: 75, max: 130, acc: 28, coast: 8, brake: 55, engine: 30, crawl: 15, steer: 2.6, ret: 4.2, lat: 1.1,  roll: -0.04, pitch: 0.025, wheel: 0.55, wr: 0.34 },
  suv:   { cruise: 70, max: 120, acc: 20, coast: 7, brake: 48, engine: 16, crawl: 18, steer: 2.2, ret: 3.6, lat: 1.05, roll: -0.07, pitch: 0.035, wheel: 0.5,  wr: 0.38 },
  bike:  { cruise: 80, max: 140, acc: 32, coast: 9, brake: 52, engine: 20, crawl: 20, steer: 3.4, ret: 5,   lat: 1.3,  roll: 0.18,  pitch: 0.03,  wheel: 0.6,  wr: 0.32 },
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const toward = (v, t, r) => (v < t ? Math.min(t, v + r) : Math.max(t, v - r))

export function createState(vehicle) {
  const P = PROFILES[vehicle] || PROFILES.bus
  return { vehicle, P, speed: P.cruise / KMH, x: 0, steer: 0, roll: 0, pitch: 0, accel: 0, braking: false, wheelRot: 0, wheelAngle: 0 }
}

export function stepVehicle(st, inp = {}, dt = 1 / 60) {
  dt = clamp(dt, 0, 0.1)
  const P = st.P, k = 1 / KMH, max = P.max * k, cruise = P.cruise * k, crawl = P.crawl * k
  const brake = !!inp.brake
  const gas = !!inp.throttle && !inp.slow // W + S cancel each other
  const slow = !!inp.slow && !inp.throttle
  const prev = st.speed
  let v = st.speed
  if (brake) v = Math.max(0, v - P.brake * k * dt) // brake always wins
  else if (gas) v = Math.min(max, v + P.acc * k * dt * (1 - 0.55 * (v / max)))
  else if (slow) v = toward(v, crawl, P.engine * k * dt)
  else v = v < cruise ? Math.min(cruise, v + P.acc * 0.8 * k * dt) : Math.max(cruise, v - P.coast * k * dt) // default cruising
  st.speed = v
  st.braking = brake && prev > 0
  const a = dt ? (v - prev) / dt : 0
  st.accel += (a - st.accel) * Math.min(1, dt * 8)

  const axis = (inp.right ? 1 : 0) - (inp.left ? 1 : 0)
  const rate = axis === 0 ? P.ret : st.steer * axis < 0 ? P.steer + P.ret : P.steer
  st.steer = toward(st.steer, axis, rate * dt)
  const auth = clamp(1 - 0.4 * (v / max), 0.5, 1) // less steering authority at speed
  const move = Math.min(1, v / 0.18) // cannot steer sideways while stopped
  st.x += st.steer * P.lat * auth * move * dt * 0.9
  if (st.x > EDGE) { st.x = EDGE; if (st.steer > 0) st.steer *= 0.9 }
  else if (st.x < -EDGE) { st.x = -EDGE; if (st.steer < 0) st.steer *= 0.9 }

  const rollT = st.steer * P.roll * (0.4 + 0.6 * (v / max))
  st.roll += (rollT - st.roll) * Math.min(1, dt * 6)
  const pitchT = clamp(-st.accel * P.pitch * 6, -0.07, 0.07)
  st.pitch += (pitchT - st.pitch) * Math.min(1, dt * 5)
  st.wheelRot = (st.wheelRot + ((v * KMH) / 3.6) * dt / P.wr) % (Math.PI * 2)
  st.wheelAngle = st.steer * P.wheel
  return st
}
