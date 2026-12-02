// Per-vehicle physical data (SI units). Each vehicle has its own mass, centre of gravity, tyres, power, gearing,
// suspension and driver-aid tuning - they are not one model with different top speeds.
// Local axes: x right, y up, forward = -z. cgZ = 0 by construction; a = CG to front axle, b = CG to rear axle.
const kmh = (v) => v / 3.6
export const CONFIGS = {
  truck: { kind: 'truck', label: 'Truck', mass: 8500, L: 8.4, W: 2.5, H: 3.4, a: 3.3, b: 3.1, track: 2.05, rW: 0.52, hcg: 1.4, hRest: 0.8,
    drive: 'rwd', cal: 6.5, mu: 0.85, lock: 0.5, steerRate: 0.55, steerRatio: 20, latRate: 1.5, v0: 9,
    engine: { type: 'ice', tmax: 1100, idle: 600, red: 2400, up: 2050, down: 950, gears: [7.0, 4.2, 2.8, 1.9, 1.3, 1.0], final: 4.6, eff: 0.88, brake: 700 },
    cdA: 5.2, crr: 0.009, brakeG: 0.56, regen: 0, susp: { f: 1.4, zeta: 0.35, travel: 0.2 }, cruise: kmh(50), vmax: kmh(85), reverse: 3.5, cameraBack: 15 },
  bus: { kind: 'bus', label: 'Bus', mass: 12500, L: 11.2, W: 2.55, H: 3.35, a: 3.7, b: 3.2, track: 2.05, rW: 0.55, hcg: 1.3, hRest: 0.7,
    drive: 'rwd', cal: 6.5, mu: 0.85, lock: 0.5, steerRate: 0.5, steerRatio: 20, latRate: 1.4, v0: 9.5,
    engine: { type: 'ice', tmax: 1200, idle: 600, red: 2300, up: 1950, down: 900, gears: [6.4, 3.8, 2.5, 1.7, 1.2, 0.9], final: 4.4, eff: 0.88, brake: 800 },
    cdA: 6.0, crr: 0.009, brakeG: 0.53, regen: 0, susp: { f: 1.3, zeta: 0.3, travel: 0.2 }, cruise: kmh(60), vmax: kmh(95), reverse: 3.5, cameraBack: 17 },
  ev: { kind: 'ev', label: 'EV', mass: 1900, L: 4.7, W: 1.9, H: 1.45, a: 1.45, b: 1.4, track: 1.62, rW: 0.34, hcg: 0.5, hRest: 0.3,
    drive: 'awd', cal: 11, mu: 1.05, lock: 0.6, steerRate: 1.5, steerRatio: 14, latRate: 2.6, v0: 14,
    engine: { type: 'ev', tmax: 420, pmax: 220000, idle: 0, red: 14000, gears: [9.0], final: 1, eff: 0.92, brake: 0 },
    cdA: 0.62, crr: 0.011, brakeG: 0.9, regen: 0.2, susp: { f: 1.2, zeta: 0.32, travel: 0.12 }, cruise: kmh(75), vmax: kmh(130), reverse: 5, cameraBack: 9.5 },
  suv: { kind: 'suv', label: 'Jeep / SUV', mass: 2300, L: 4.8, W: 1.95, H: 1.85, a: 1.5, b: 1.45, track: 1.65, rW: 0.42, hcg: 0.72, hRest: 0.42,
    drive: 'awd', cal: 9, mu: 0.95, lock: 0.55, steerRate: 1.2, steerRatio: 15, latRate: 2.3, v0: 12,
    engine: { type: 'ice', tmax: 400, idle: 800, red: 5500, up: 4600, down: 1700, gears: [4.2, 2.5, 1.7, 1.3, 1.0, 0.8], final: 3.9, eff: 0.9, brake: 280 },
    cdA: 0.9, crr: 0.012, brakeG: 0.8, regen: 0, susp: { f: 1.1, zeta: 0.3, travel: 0.25 }, cruise: kmh(70), vmax: kmh(120), reverse: 4.5, cameraBack: 10.5 },
  bike: { kind: 'bike', label: 'Motorcycle', mass: 290, L: 2.1, W: 0.8, H: 1.55, a: 0.7, b: 0.75, track: 0, rW: 0.32, hcg: 0.62, hRest: 0.3,
    drive: 'rwd', yd: 6, loadExp: 0.15, cal: 14, mu: 1.1, lock: 0.45, steerRate: 2.4, steerRatio: 6, latRate: 2.2, v0: 16, lean: true,
    engine: { type: 'ice', tmax: 110, idle: 1200, red: 11000, up: 9500, down: 4200, gears: [11.0, 7.6, 5.6, 4.6, 3.9, 3.4], final: 1.0, eff: 0.9, brake: 25 },
    cdA: 0.4, crr: 0.014, brakeG: 0.72, regen: 0, susp: { f: 1.6, zeta: 0.6, travel: 0.12 }, cruise: kmh(80), vmax: kmh(120), reverse: 3, cameraBack: 7 },
}
Object.values(CONFIGS).forEach((c) => { c.Iz = c.mass * (0.26 * c.L) ** 2; c.Ip = c.mass * 0.9 * (0.3 * c.L) ** 2; c.Ir = c.mass * 0.9 * Math.max(0.2, 0.28 * c.track + 0.15 * c.H) ** 2; c.Lw = c.a + c.b })
