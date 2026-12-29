// All terrain queries, from the AI and club solver through to the renderer,
// share this function. Metres, Y up. Alternate lanes return to the clubhouse.
export function stream(key) {
  let state = 2166136261
  for (const c of String(key)) state = Math.imul(state ^ c.charCodeAt(0), 16777619)
  return () => {
    let x = (state += 0x6d2b79f5)
    x = Math.imul(x ^ (x >>> 15), x | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}
const { sin, cos, abs, round, min, max, sqrt } = Math
export const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
const mix = (a, b, t) => a + (b - a) * t
export const WIDTH = 112
export function course(seed, count = 3, theme = 0) {
  const random = stream(seed + ' / ' + theme),
    holes = [],
    obstacles = []
  const parOrder = [4, 3, 5, 5, 3, 4, 4, 5, 3, 3, 5, 4, 5, 4, 3, 3, 4, 5]
  let start = 0
  const amp = [1, 1.85, 0.9, 0.74, 1.5, 1.14, 1.07, 0.58, 1.37, 0.46][theme]
  const phase = random() * 5
  function hillside(x, z) {
    return (
      amp *
      (2.6 * sin(x * 0.044 + z * 0.022 + phase) +
        1.48 * sin(z * 0.051 - x * 0.035) +
        0.78 * cos(z * 0.071 + x * 0.086) +
        0.36 * sin(0.16 * z + 0.048 * x))
    )
  }
  const xmin = -53,
    xmax = (count - 1) * WIDTH + 53
  for (let i = 0; i < count; i++) {
    const x = WIDTH * i,
      dir = i % 2 ? 1 : -1,
      par = parOrder[i]
    const length = round(
      par === 4 ? 285 + random() * 54 : par === 3 ? 120 + random() * 59 : 412 + random() * 68,
    )
    const end = start + dir * length,
      tee = { x, z: start },
      pin = { x, z: end }
    const curve = (random() > 0.5 ? 1 : -1) * (6 + random() * 8)
    const sign = i === 0 ? -1 : random() > 0.5 ? 1 : -1
    const teeY = hillside(x, start) * 0.3 + (i === 0 ? 4.35 : 3.05),
      pinY = hillside(x, end) * 0.64 + 0.68
    const tilt = (random() - 0.5) * 0.012,
      cant = (random() - 0.5) * 0.012
    const bend = random() * 6,
      ph = random() * 5
    const center = (z) =>
      x + curve * sin((Math.PI * (z - tee.z) * dir) / length) + bend * sin((z - tee.z) * 0.043)
    const width = (z) => (theme === 5 ? 13 : 17.5) + 2 * sin(z * 0.068 + ph) + 1.3 * cos(z * 0.123 - ph)
    const path = (z) => x + sign * (29 + 3 * cos((z - tee.z) * 0.056 + ph) + 3 * sin(z * 0.028))
    const t = i === 0 ? 50 : round(min(105, length * 0.39 + random() * 23))
    const pond = { x: x + sign * 32, z: start + dir * t, rx: 20 + random() * 4, rz: min(38, t - 21), y: -0.76 }
    const traps = [
      { x: x - sign * (14 + random() * 4), z: end - dir * (6 + random() * 7), rx: 6, rz: 8 },
      { x: x + sign * 15, z: end + dir * (3 + random() * 7), rx: 5.4, rz: 7.7 },
      {
        x: x - sign * (18 + random() * 4),
        z: start + dir * (i === 0 ? 64 : length * 0.61),
        rx: 8 + random() * 2,
        rz: 12,
      },
    ]
    if (par === 5) traps.push({ x: x + sign * 16, z: start + dir * 245, rx: 7, rz: 17 })
    const h = {
      index: i,
      par,
      dir,
      tee,
      pin,
      length,
      curve,
      center,
      width,
      path,
      pond,
      traps,
      teeY,
      pinY,
      tilt,
      cant,
      sign,
    }
    holes.push(h)
    start = end
  }
  const result = { y: 0, s: 'rough', d: 0 }
  function sample(x, z, out = result) {
    const lane = max(0, min(count - 1, round(x / WIDTH)))
    const h = holes[lane],
      dx = x - h.tee.x,
      ad = abs(dx),
      dz = z - h.pin.z,
      t = (z - h.tee.z) * h.dir
    let y = hillside(x, z),
      s = 'rough'
    if (ad > 53 || t < -53 || t > h.length + 53) {
      const other = holes[lane + 1]
      const prev = holes[lane - 1]
      const endLane = (dx > 0 && other && abs(z - h.pin.z) < 44) || (dx < 0 && prev && abs(z - h.tee.z) < 44)
      if (!endLane) s = 'ob'
    }
    if (ad < 55 && t > -40 && t < h.length + 42) {
      if (t < 37) {
        const d = max(ad - 11, abs(t) - 8)
        y = mix(h.teeY, y, smooth(d / 21))
        if (ad < 9.4 && abs(t) < 7.3) s = 'tee'
      }
      if (t > 9 && t < h.length - 2 && abs(x - h.center(z)) < h.width(z) * (0.7 + 0.3 * smooth((t - 9) / 40)))
        s = 'fairway'
      if (ad > 35 + 3 * sin(z * 0.33 + x * 0.24) && t > 10 && t < h.length - 32) s = 'deep'
      if (t > h.length - 38 && ad < 38) {
        const d = sqrt(dx * dx + dz * dz * 0.82)
        const gy = h.pinY + dx * h.tilt + dz * h.cant + 0.1 * smooth((d - 4) / 7) * sin(dx * 0.9 + dz * 0.16)
        y = mix(gy, y, smooth((d - 14) / 18))
        if (d < 11.6 + sin(dx * 0.31 + dz * 0.12)) s = 'green'
        else if (d < 13 + sin(dx * 0.31 + dz * 0.12)) s = 'fairway'
      }
      for (let i = 0; i < h.traps.length; i++) {
        const b = h.traps[i]
        if (abs(x - b.x) > b.rx * 1.5 || abs(z - b.z) > b.rz * 1.5) continue
        const u = (x - b.x) / b.rx,
          v = (z - b.z) / b.rz
        const d = u * u + v * v + 0.25 * sin(5 * v + 2 * u) + 0.095 * cos(u * 6 - 3 * v)
        y -= 0.67 * smooth((1.5 - d) / 1.14)
        if (d < 1) s = 'sand'
      }
      const p = h.pond,
        path = abs(x - h.path(z)),
        v = (z - p.z) / p.rz,
        u = (x - p.x) / p.rx
      const lake = u * u + v * v + 0.065 * cos(v * 7 + u * 6) + 0.052 * sin(u * 9 - v * 4)
      if (lake < 2.7 && ad < 54) {
        const edge = min(smooth((55 - ad) / 4), smooth((t - 7) / 10))
        const bank = p.y + max(0, lake - 1) * 2
        y = mix(y, bank, edge * smooth((2.7 - lake) / 1.4))
        if (lake < 1) {
          y = p.y
          s = theme === 8 ? 'ice' : 'water'
        }
        if (path < 2.18 && abs(v) < 1.1) {
          y = p.y + 0.58 + 0.54 * (1 - v * v)
          s = 'bridge'
        }
      }
      if (s !== 'bridge' && path < 1.93 && t >= -20 && t <= h.length + 20) s = 'path'
    }
    // A lateral track between the previous green and the next tee.
    if (
      (dx > 21 && lane < count - 1 && abs(z - h.pin.z) < 1.95) ||
      (dx < -21 && lane > 0 && abs(z - h.tee.z) < 1.95)
    )
      s = 'path'
    if (x < xmin || x > xmax) s = 'ob'
    out.y = y
    out.s = s
    return out
  }
  const height = (x, z) => sample(x, z).y,
    surface = (x, z) => sample(x, z).s
  for (const h of holes) {
    const { x, z } = h.tee,
      dir = h.dir
    const side = -h.sign,
      lodge = { x: x + side * 36, z: z - dir * 9, r: 11.3, h: 10, type: 'building' }
    if (h.index % 3 === 0 || theme === 7 || theme === 9) obstacles.push(lodge)
    for (let j = 0; j < round((h.length + 45) * (theme === 5 ? 0.51 : theme === 4 ? 0.13 : 0.32)); j++) {
      const t = -24 + random() * (h.length + 59)
      const a = x + (random() > 0.5 ? 1 : -1) * (17 + random() * 37),
        b = z + dir * t
      if ((abs(t) < 15 && abs(a - x) < 24) || (abs(t - h.length) < 16 && abs(a - x) < 24)) continue
      const s = surface(a, b)
      if ((s !== 'rough' && s !== 'deep') || abs(a - h.path(b)) < 4) continue
      if (h.index % 3 === 0 && abs(a - lodge.x) < 16 && abs(b - lodge.z) < 14) continue
      if (obstacles.some((o) => (o.x - a) ** 2 + (o.z - b) ** 2 < 15)) continue
      const rock = random() < (theme === 2 ? 0.45 : 0.09)
      const size = (random() * 0.62 + 0.55) * (theme === 5 ? 1.3 : theme === 2 ? 0.68 : 1)
      const form =
        theme === 3
          ? 'palm'
          : theme === 2
            ? 'cactus'
            : theme === 8 || theme === 1 || random() < 0.22
              ? 'pine'
              : 'oak'
      const rad = form === 'pine' ? 2.9 : form === 'palm' ? 3.3 : form === 'cactus' ? 1.6 : 5.15
      obstacles.push({
        x: a,
        z: b,
        type: rock ? 'rock' : 'tree',
        form,
        r: (rock ? 2.4 : 0.27) * size,
        h: (rock ? (theme === 2 ? 7 : 2.4) : form === 'oak' ? 12 : form === 'cactus' ? 9 : 16) * size,
        crown: rock ? 0 : rad * size,
      })
    }
  }
  return { seed, theme, holes, obstacles, height, surface, sample, xmin, xmax }
}
