import * as T from 'three'
import {
  Part,
  grp,
  V,
  black,
  rubber,
  steel,
  white,
  gold,
  cyan,
  red,
  pi,
  half,
  satin,
  enamel,
} from './modelMesh.js'
const yellow = 0xe3fa45
const kitCache = new Map()
const shafts = [1.035, 0.995, 0.98, 0.965, 0.95, 0.942, 0.93, 0.921, 0.914, 0.903, 0.895, 0.89, 0.884, 0.842]
export const lengthOf = (k) => shafts[k] ?? 1
function club(k) {
  const b = new Part(),
    m = lengthOf(k),
    y = -m,
    light = 0xd5e3e9,
    mark = k === 13 ? red : k >= 10 ? gold : yellow
  b.pipe(k < 4 ? black : steel, [0, 0.09, 0], [0, y, 0], 0.008, 0.0049)
  b.pipe(rubber, [0, 0.133, 0], [0, -0.184, 0], k === 13 ? 0.023 : 0.016, 0.012)
  for (let i = 0; i < 5; i++)
    b.pipe(i % 2 ? black : mark, [0, 0.129 - 0.004 * i, 0], [0, 0.126 - 0.004 * i, 0], 0.017)
  for (let h of [-0.19, -0.21, -0.239, y + 0.094])
    b.pipe(h === -0.21 ? mark : black, [0, h, 0], [0, h - 0.017, 0], 0.009)
  b.pipe(steel, [0, y + 0.071, 0], [0, y, 0], 0.008, 0.011)
  if (k < 4) {
    const t = 1 - 0.092 * k
    b.profile(
      0x202c36,
      [
        [-0.034, 0.041, 0.028, 0.022],
        [-0.027, 0.065, 0.049, 0.012],
        [0.003, 0.067, 0.062, 0.011],
        [0.02, 0.057, 0.059, 0.004],
        [0.031, 0.037, 0.038, -0.006],
        [0.034, 0.025, 0.023, -0.009],
      ].map((r) => r.map((n) => n * t)),
      18,
      [0.046 * t, y, 0.036],
      [0, 0, -0.35],
    )
    b.oval(steel, [0.047 * t, y + 0.001, -0.009], [0.064 * t, 0.034 * t, 0.01], [0.23, 0, -0.35], 16)
    b.oval(0x546064, [0.047 * t, y + 0.002, -0.017], [0.049 * t, 0.025 * t, 0.003], [0.23, 0, -0.35], 16)
    for (const x of [0.019, 0.076])
      b.box(mark, [x * t, y + 0.035 - x * 0.34, 0.024], [0.004, 0.001, 0.045], [0, 0, -0.35])
  } else if (k === 13) {
    b.box(black, [0.038, y + 0.006, 0.007], [0.116, 0.045, 0.051], [0, 0, -0.41])
    b.box(steel, [0.038, y + 0.007, -0.019], [0.121, 0.04, 0.006], [0, 0, -0.41])
    b.box(white, [0.05, y + 0.027, 0.015], [0.003, 0.003, 0.079], [0, 0, -0.41])
    for (let s of [-1, 1])
      b.oval(red, [0.047 + s * 0.038, y + 0.021 - s * 0.016, 0.023], [0.011, 0.006, 0.029], [0, 0, -0.41])
  } else {
    let loft = 0.27 + (k - 4) * 0.067
    b.box(steel, [0.039, y + 0.004, 0.002], [0.097, 0.051, 0.019], [loft, 0, -0.22, 'ZXY'])
    b.box(light, [0.039, y + 0.006, 0.011], [0.093, 0.019, 0.018], [loft, 0, -0.22, 'ZXY'])
    b.box(black, [0.039, y + 0.007, 0.019], [0.053, 0.012, 0.005], [loft, 0, -0.22, 'ZXY'])
    b.oval(k > 9 ? gold : steel, [0.082, y - 0.005, 0.004], [0.014, 0.033, 0.01], [loft, 0, -0.22, 'ZXY'])
    for (let i = -3; i < 4; i++) {
      b.box(
        0x61717a,
        [0.04, y + 0.004 + 0.005 * i * Math.cos(loft), -0.008 + 0.005 * i * Math.sin(loft)],
        [0.076, 0.001, 0.002],
        [loft, 0, -0.22, 'ZXY'],
      )
    }
  }
  return b.bake(null, satin)
}
const accents = [
  0x5cf6d8, 0xfbbc42, 0xfd6782, 0x7ff0fc, 0xb1ff35, 0xf9914b, 0xbcdcff, 0x52f1a6, 0xb47bfc, 0x48a6ff, 0xf958fa,
  0xffed67,
]
function blaster(k) {
  const b = new Part(),
    a = accents[k],
    wide = k === 3 || k === 5 || k === 9 || k === 10
  const m = [0.424, 0.267, 0.654, 0.391, 0.4, 0.367, 0.388, 0.475, 0.369, 0.294, 0.444, 0.314][k],
    r = wide ? 0.103 : 0.055
  const shell = k === 3 || k === 6 || k === 9 ? 0xc7dfef : k === 4 ? 0x943470 : 0x283850
  const ring = (z, radius, thick, col) => b.loop(col, [0, 0.102, -z], radius, thick)
  b.pipe(rubber, [0, -0.094, 0.025], [0, 0.086, -0.026], 0.029, 0.035)
  b.pipe(black, [0, 0.091, 0.102], [0, 0.091, -m], 0.054, 0.043, 14)
  b.box(shell, [0, 0.088, -0.053], [0.112, 0.124, 0.251])
  b.box(black, [0, 0.086, 0.073], [0.09, 0.093, 0.014])
  for (let j = 0; j < 4; j++) b.box(a, [0, 0.053 + j * 0.016, 0.082], [0.05, 0.009, 0.004])
  b.box(a, [0, 0.15, -0.018], [0.077, 0.014, 0.086])
  b.box(black, [0, 0.17, -0.025], [0.035, 0.013, 0.054])
  b.pipe(shell, [0, 0.102, -0.115], [0, 0.102, -m + 0.035], 0.071, r, 14)
  b.pipe(black, [0, 0.102, -m + 0.051], [0, 0.102, -m], r + 0.009, r + 0.014, 16)
  ring(m, r, 0.009, a)
  for (let s of [-1, 1]) {
    b.oval(steel, [s * 0.055, 0.091, -0.03], [0.009, 0.032, 0.032])
    b.oval(a, [s * 0.065, 0.091, -0.03], [0.004, 0.023, 0.023])
    b.box(a, [s * 0.056, 0.129, -0.092], [0.009, 0.012, 0.111])
  }
  switch (k) {
    case 0:
      for (let i = 0; i < 3; i++) ring(0.178 + i * 0.06, 0.066, 0.007, a)
      break
    case 1:
      b.box(a, [0, 0.119, -0.198], [0.123, 0.066, 0.113])
      break
    case 2:
      b.pipe(black, [0, 0.206, 0.059], [0, 0.206, -0.22], 0.032, 0.044)
      b.oval(a, [0, 0.206, 0.06], [0.026, 0.026, 0.009])
      break
    case 3:
      for (let i = 0; i < 8; i++)
        b.oval(
          white,
          [0.091 * Math.cos((i * pi) / 4), 0.102 + 0.091 * Math.sin((i * pi) / 4), -0.255],
          [0.032, 0.032, 0.067],
        )
      break
    case 4:
      b.oval(a, [0, 0.195, -0.222], [0.081, 0.071, 0.11])
      b.oval(black, [0, 0.252, -0.19], [0.047, 0.023, 0.034])
      break
    case 5:
      for (let i = 0; i < 3; i++) ring(0.16 + i * 0.063, 0.1 + 0.014 * i, 0.013, i === 1 ? white : a)
      break
    case 6:
      for (let i = 0; i < 5; i++)
        b.pipe(
          a,
          [0.055 * Math.cos(i * 1.257), 0.103 + 0.055 * Math.sin(i * 1.257), -0.158],
          [0.112 * Math.cos(i * 1.257), 0.103 + 0.112 * Math.sin(i * 1.257), -0.371],
          0.029,
          0.004,
          5,
        )
      break
    case 7:
      for (let i = 0; i < 4; i++) ring(0.206 + i * 0.053, 0.067, 0.025, i % 2 ? black : a)
      break
    case 8:
      for (const s of [-1, 1]) b.pipe(a, [s * 0.046, 0.089, -0.151], [s * 0.1, 0.089, -0.413], 0.023, 0.011)
      break
    case 9:
      ring(0.23, 0.164, 0.019, a)
      ring(0.245, 0.139, 0.008, white)
      break
    case 10:
      for (let i = 0; i < 3; i++) ring(0.22 + i * 0.059, 0.119, 0.015, i === 1 ? white : a)
      break
    case 11:
      b.loop(a, [0, 0.205, -0.211], 0.073, 0.012, [0, half, 0])
      b.oval(a, [0, 0.205, -0.211], [0.035, 0.035, 0.035])
      break
  }
  return b.bake(null, enamel)
}
export function hold(mount, gun, k) {
  const key = gun >= 0 ? 'g' + gun : 'c' + k
  if (mount.name === key) return
  if (!kitCache.has(key)) kitCache.set(key, gun >= 0 ? blaster(gun) : club(k))
  mount.clear()
  mount.add(kitCache.get(key).clone())
  mount.name = key
}
// Four curled fingers, wrapped thumb, padded palm, piping and cuff.
export function glove(parent, s, c, detail = false) {
  const b = new Part(),
    n = detail ? 12 : 7
  b.oval(white, [s * 0.037, 0, 0.005], [0.033, 0.052, 0.05], undefined, n)
  b.oval(0x97a7ad, [s * 0.064, 0.003, 0.009], [0.009, 0.031, 0.032], undefined, n)
  b.oval(black, [s * 0.069, 0.006, 0.01], [0.007, 0.027, 0.026], undefined, n)
  b.box(c, [s * 0.076, 0.01, 0.007], [0.003, 0.008, 0.029], [0.47, 0, 0])
  for (let i = 0; i < 4; i++) {
    const y = -0.033 + 0.022 * i
    b.oval(
      0xe1e4df,
      [s * 0.014, y, -0.025],
      [0.038 - 0.002 * Math.abs(2 - i), 0.011, 0.014],
      [0, -s * 0.16, 0],
      n,
    )
    b.oval(white, [-s * 0.011, y, -0.005], [0.013, 0.011, 0.022], undefined, n)
  }
  b.oval(white, [-s * 0.002, 0.021, 0.022], [0.017, 0.034, 0.015], [0.25, 0, 0.51 * s], n)
  b.pipe(black, [0.035 * s, 0, 0.026], [0.05 * s, 0, 0.077], 0.036, 0.031)
  b.pipe(c, [0.044 * s, 0, 0.057], [0.046 * s, 0, 0.064], 0.036)
  return b.bake(parent)
}
export function phase(swing, charge, putt) {
  if (swing < 0) return -(charge || 0) * (putt ? 0.34 : 2.31)
  const d = swing - 0.32
  if (d < 0) return -(putt ? 0.34 : 2.31) * Math.sin((-d / 0.32) * half)
  return (putt ? 0.42 : 2.49) * Math.sin(Math.min(1, d / 0.4) * half)
}
