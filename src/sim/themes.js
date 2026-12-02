// Atmosphere presets. Each vehicle keeps its own SAFAR look at night (truck = warm dhaba highway, bus = classic night road,
// EV = neon, SUV = mountain rain, motorbike = dusk). Time of day and weather can be changed in the driving view.
export const NIGHT = {
  truck: { sky: ['#03050c', '#0a0d1c', '#3a2013'], fog: '#1d1410', fogD: 0.0042, ground: '#0b0907', leaf: '#0f2214', lamp: '#ffb45a' },
  bus: { sky: ['#040712', '#0b1430', '#40201c'], fog: '#1a1220', fogD: 0.0042, ground: '#0a0c12', leaf: '#0f2214', lamp: '#ffb45a' },
  ev: { sky: ['#02030a', '#091034', '#0e3d5f'], fog: '#0a2236', fogD: 0.004, ground: '#05080f', leaf: '#0a2a2c', lamp: '#7ee8ff', city: 1 },
  suv: { sky: ['#080d1c', '#1b2a44', '#8a5030'], fog: '#3a3040', fogD: 0.0048, ground: '#090d12', leaf: '#0c2418', lamp: '#ffd9a0', pine: 1 },
  bike: { sky: ['#1a1030', '#6a2d52', '#f0953c'], fog: '#8a4a40', fogD: 0.004, ground: '#140a16', leaf: '#1d2a18', lamp: '#ffc27a' },
}
export const DEFAULT_TOD = { truck: 'night', bus: 'night', ev: 'night', suv: 'night', bike: 'dusk' }
export const DEFAULT_WEATHER = { truck: 'clear', bus: 'clear', ev: 'clear', suv: 'rain', bike: 'clear' }
// light rig per time of day: hemisphere (sky, ground, intensity), sun/moon (colour, intensity, direction), exposure, headlights on, lamps on
export const TOD = {
  night: { hemi: ['#1c2540', '#07080d', 0.55], sun: ['#aab8ff', 1.1, [-0.4, 0.85, 0.35]], exposure: 1.1, head: 1, lamps: 1, stars: 1, glow: 1 },
  dusk: { sky: ['#1a1030', '#6a2d52', '#f0953c'], fog: '#8a4a40', fogD: 0.0038, hemi: ['#a06040', '#1a1020', 0.8], sun: ['#ffb070', 2.4, [-0.7, 0.35, -0.6]], exposure: 1.0, head: 0.8, lamps: 0.6, stars: 0.15, glow: 0.6 },
  day: { sky: ['#3a78c8', '#7db4ea', '#d8e6f2'], fog: '#aac4de', fogD: 0.0022, hemi: ['#bcd8f0', '#4a4a3a', 1.1], sun: ['#fff3d8', 3.0, [-0.5, 0.8, 0.3]], exposure: 1.0, head: 0.2, lamps: 0, stars: 0, glow: 0 },
}
