// SI units. Angles are radians in the Y-up scene, with yaw zero facing -Z.
// The ball's centre rides one radius above the same terrain used for rendering.
const G = 9.80665,
  R = 0.02135,
  CUP = 0.054,
  DEG = Math.PI / 180
const clamp = (a, lo, hi) => Math.min(hi, Math.max(lo, a))
const length = (x, z) => Math.sqrt(x * x + z * z)

// Nominal total distance (calibrated on a level fairway), impact speed, launch,
// backspin in RPM, and face-angle error in degrees at a full timing miss.
export const clubs = [
  ['Driver', 'DR', 253, 71, 13, 2480, 7.2],
  ['3 Wood', '3W', 235, 62, 15, 3140, 6.5],
  ['5 Wood', '5W', 216, 57, 17, 3620, 6.0],
  ['Hybrid', 'HY', 202, 54, 18, 3910, 5.5],
  ['4 Iron', '4I', 188, 51, 19, 4380, 5.0],
  ['5 Iron', '5I', 177, 49, 20, 4820, 4.7],
  ['6 Iron', '6I', 164, 46.5, 22, 5370, 4.4],
  ['7 Iron', '7I', 150, 44, 24, 6150, 4.1],
  ['8 Iron', '8I', 135, 41, 27, 6930, 3.8],
  ['9 Iron', '9I', 119, 38, 30, 7560, 3.5],
  ['Pitching Wedge', 'PW', 106, 35.5, 34, 8140, 3.2],
  ['Sand Wedge', 'SW', 83, 31, 40, 8720, 3.0],
  ['Lob Wedge', 'LW', 57, 26, 48, 9140, 2.8],
  ['Putter', 'PT', 26, 5.25, 0, 0, 1.8],
].map(([name, short, range, speed, angle, rpm, accuracy]) => ({
  name,
  short,
  range,
  speed,
  angle,
  rpm,
  accuracy,
}))

// Rolling resistance (m/s²), normal restitution, tangent retention,
// and grip available for the next strike.
const turf = {
  tee: [1.45, 0.3, 0.63, 1],
  fairway: [1.7, 0.28, 0.61, 1],
  green: [0.53, 0.21, 0.48, 1],
  rough: [3.9, 0.16, 0.42, 0.9],
  deep: [6.1, 0.09, 0.31, 0.79],
  sand: [7.8, 0.06, 0.24, 0.69],
  path: [1.2, 0.57, 0.78, 0.95],
  bridge: [1.3, 0.48, 0.71, 0.95],
  rock: [2.1, 0.54, 0.68, 0.85],
  ice: [0.32, 0.61, 0.84, 0.92],
}

export function ballAt(c, x, z) {
  return {
    x,
    y: c.height(x, z) + R,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    moving: false,
    rolling: false,
    holed: false,
    penalty: '',
    fromX: x,
    fromZ: z,
    age: 0,
    spin: 0,
    side: 0,
    bounces: 0,
    ghost: false,
    skip: false,
    magnet: false,
    calm: false,
    ignore: null,
    rim: false,
    dropping: false,
    sx: 0,
    sz: 0,
    lastX: Infinity,
    lastZ: Infinity,
  }
}

function lieFactor(lie, club) {
  if (lie === 'sand' && club >= 10 && club <= 12) return club === 11 ? 0.94 : 0.86
  if (lie === 'deep' && club >= 9 && club <= 12) return 0.89
  if (club === 0 && lie !== 'tee') return (turf[lie]?.[3] || 1) * 0.93
  return turf[lie]?.[3] || 1
}

export function strike(c, b, shot) {
  if (b.holed || b.moving) return
  const k = shot.club,
    club = clubs[k],
    putt = k === 13
  const lie = c.surface(b.x, b.z)
  const p = clamp(shot.power, 0.006, 1),
    err = clamp(shot.error || 0, -1, 1)
  const shape = putt ? 0 : shot.spin || 0
  const launch = (club.angle + shape * 4) * DEG
  const dir = shot.yaw - err * DEG * club.accuracy
  const speed = p * club.speed * (shot.boost || 1) * lieFactor(lie, k) * (1 - 0.11 * err * err)
  const horizontal = speed * Math.cos(launch)
  Object.assign(b, {
    moving: true,
    rolling: putt,
    fromX: b.x,
    fromZ: b.z,
    y: c.height(b.x, b.z) + R,
    vx: -Math.sin(dir) * horizontal,
    vz: -Math.cos(dir) * horizontal,
    vy: speed * Math.sin(launch),
    penalty: '',
    age: 0,
    bounces: 0,
    lastX: Infinity,
    ignore: null,
    spin: club.rpm * p * (1 + 1.38 * shape),
    side: putt ? 0 : p * ((shot.curve || 0) * 1950 + err * 1630),
    ghost: !!shot.ghost,
    skip: !!shot.skip,
    magnet: !!shot.magnet,
    calm: !!shot.calm,
    rim: false,
    dropping: false,
  })
}

// A small spatial index shared by preview shots, real shots and vehicles.
const grids = new WeakMap(),
  CELL = 16
function bucket(c, x, z) {
  if (!c.obstacles?.length) return
  let grid = grids.get(c)
  if (!grid || grid.size !== c.obstacles.length) {
    grid = { bins: new Map(), size: c.obstacles.length }
    for (const o of c.obstacles) {
      const reach = Math.max(o.r, o.crown || 0) + 1.4
      const entry = { o, y: c.height(o.x, o.z) }
      for (let i = Math.floor((o.x - reach) / CELL); i <= Math.floor((o.x + reach) / CELL); i++)
        for (let j = Math.floor((o.z - reach) / CELL); j <= Math.floor((o.z + reach) / CELL); j++) {
          const key = i * 65536 + j
          if (!grid.bins.has(key)) grid.bins.set(key, [])
          grid.bins.get(key).push(entry)
        }
    }
    grids.set(c, grid)
  }
  return grid.bins.get(Math.floor(x / CELL) * 65536 + Math.floor(z / CELL))
}

function reflectBall(c, b, x0, z0) {
  const list = bucket(c, b.x, b.z)
  if (!list) {
    b.ignore = null
    return ''
  }
  if (b.ignore && length(x0 - b.ignore.x, z0 - b.ignore.z) > Math.max(b.ignore.crown || 0, b.ignore.r) + 0.15)
    b.ignore = null
  for (const { o, y } of list) {
    if (b.ignore === o || b.y > y + o.h + R) continue
    let dx = b.x - o.x,
      dz = b.z - o.z,
      gap = o.r + R
    const foliage = o.crown && b.y > y + o.h * 0.39
    if (foliage) {
      const t = (b.y - y - o.h * 0.73) / (o.h * 0.34)
      gap = Math.max(gap, o.crown * Math.sqrt(Math.max(0, 1 - t * t)))
    }
    // Test closest point on the last step so a fast drive cannot tunnel
    // through a narrow trunk.
    const ux = b.x - x0,
      uz = b.z - z0
    const t = clamp((ux * dx + uz * dz) / (ux * ux + uz * uz || 1), 0, 1)
    const sep = length(dx - t * ux, dz - t * uz)
    if (sep >= gap) continue
    if (b.ghost) {
      b.ghost = false
      b.ignore = o
      continue
    }
    const back = Math.min(1, t + Math.sqrt((gap * gap - sep * sep) / (ux * ux + uz * uz || 1)))
    dx -= ux * back
    dz -= uz * back
    const r = length(dx, dz) || 1
    const nx = dx / r,
      nz = dz / r
    const v = b.vx * nx + b.vz * nz
    if (v >= 0) continue
    b.x = o.x + nx * (gap + 0.012)
    b.z = o.z + nz * (gap + 0.012)
    const absorb = foliage ? 0.29 : o.type === 'rock' ? 0.72 : 0.55
    b.vx = (b.vx - 2 * v * nx) * absorb
    b.vz = (b.vz - 2 * v * nz) * absorb
    b.vy *= absorb
    b.side *= 0.25
    b.spin *= 0.25
    b.ignore = o
    return o.type
  }
  return ''
}

// Low-speed entry depends on both the open chord length and time available
// to drop below the far lip. A fast crossing skips or lips out.
function cupContact(b, pin, x0, z0) {
  const dx = b.x - pin.x,
    dz = b.z - pin.z,
    d2 = dx * dx + dz * dz
  const ux = b.x - x0,
    uz = b.z - z0
  const t = clamp((ux * dx + uz * dz) / (ux * ux + uz * uz || 1), 0, 1)
  const px = dx - t * ux,
    pz = dz - t * uz,
    offset = length(px, pz)
  if (offset > CUP) {
    b.rim = false
    return ''
  }
  const speed = length(b.vx, b.vz)
  // At the front edge, look along the velocity to estimate the full chord.
  const lateral = Math.abs(dx * b.vz - dz * b.vx) / (speed || 1)
  const chord = 2 * Math.sqrt(Math.max(0, CUP * CUP - lateral * lateral))
  const penetration = CUP - lateral
  const maxEntry = chord * Math.sqrt(G / (2 * R)) * Math.min(1, penetration / R)
  if (!b.rim && speed < maxEntry && offset < CUP - 0.005) {
    b.dropping = true
    b.rolling = false
    b.vx *= 0.32
    b.vz *= 0.32
    b.vy = Math.min(0, b.vy)
    return ''
  }
  if (b.rim || (d2 < CUP * CUP && dx * ux + dz * uz < 0)) return ''
  b.rim = true
  // Deflect outward at the far rim. A centre hit with too much speed
  // keeps its line but loses energy to a small hop.
  const nx = px / (offset || 1),
    nz = pz / (offset || 1)
  const impulse = (Math.min(speed * 0.74, 1.25) * offset) / CUP
  b.vx = b.vx * 0.68 + nx * impulse
  b.vz = b.vz * 0.68 + nz * impulse
  b.vy = Math.min(0.57, speed * 0.12)
  b.rolling = false
  return 'rim'
}

function stop(b) {
  b.vx = b.vy = b.vz = 0
  b.moving = b.rolling = false
  b.age = 0
}

function grade(c, b) {
  // Cache the gradient between nearby integration points on the same slope.
  if ((b.x - b.lastX) ** 2 + (b.z - b.lastZ) ** 2 < 0.16 ** 2) return
  b.lastX = b.x
  b.lastZ = b.z
  b.sx = (c.height(b.x + 0.1, b.z) - c.height(b.x - 0.1, b.z)) * 5
  b.sz = (c.height(b.x, b.z + 0.1) - c.height(b.x, b.z - 0.1)) * 5
}

function flight(b, wind, dt) {
  const u = b.vx - (b.calm ? 0 : wind.x),
    v = b.vy,
    w = b.vz - (b.calm ? 0 : wind.z)
  const speed = Math.sqrt(u * u + v * v + w * w),
    h = length(u, w) || 1
  // Quadratic drag and a spin-dependent lift/side force perpendicular to
  // relative airflow. Factor = .5 * air density * area / ball mass.
  const factor = 0.0191 * speed
  const lift = factor * clamp((0.00465 * b.spin) / (speed + 18), -0.14, 0.28)
  const bend = factor * clamp((0.004 * b.side) / (speed + 18), -0.22, 0.22)
  const drag = factor * (0.222 + Math.abs(b.spin) * 0.000006)
  const ax = -drag * u - (lift * v * u) / h - bend * w
  const ay = -G - drag * v + lift * h
  const az = -drag * w - (lift * v * w) / h + bend * u
  b.x += (b.vx + 0.5 * ax * dt) * dt
  b.y += (b.vy + 0.5 * ay * dt) * dt
  b.z += (b.vz + 0.5 * az * dt) * dt
  b.vx += ax * dt
  b.vy += ay * dt
  b.vz += az * dt
  b.spin *= 1 - 0.041 * dt
  b.side *= 1 - 0.055 * dt
}

function roll(c, b, pin, dt) {
  grade(c, b)
  const lie = c.surface(b.x, b.z)
  const resistance = (turf[lie] || turf.rough)[0]
  const x0 = b.x,
    z0 = b.z
  const g = (G * (5 / 7)) / (1 + b.sx * b.sx + b.sz * b.sz)
  b.vx -= g * b.sx * dt
  b.vz -= g * b.sz * dt
  if (b.magnet && pin) {
    const dx = pin.x - b.x,
      dz = pin.z - b.z,
      dist = length(dx, dz)
    if (dist < 2 && dist > 0.04) {
      b.vx += dt * ((1.24 * dx) / dist - b.vx * 1.15)
      b.vz += dt * ((1.24 * dz) / dist - b.vz * 1.15)
    }
  }
  const speed = length(b.vx, b.vz)
  const loss = Math.min(resistance * dt, speed)
  const k = 1 - (0.5 * loss) / (speed || 1)
  b.x += b.vx * k * dt
  b.z += b.vz * k * dt
  b.vx *= 2 * k - 1
  b.vz *= 2 * k - 1
  b.vy = 0
  b.y = c.height(b.x, b.z) + R
  let event = ''
  if (pin && Math.abs(b.x - pin.x) < CUP + speed * dt && Math.abs(b.z - pin.z) < CUP + speed * dt) {
    event = cupContact(b, pin, x0, z0)
    if (b.dropping || event) return event
  }
  if (speed <= loss + 0.001) stop(b)
  return event
}

function bounce(c, b, ground, lie) {
  grade(c, b)
  b.y = ground
  const mat = turf[lie] || turf.rough
  const n = 1 / Math.sqrt(1 + b.sx * b.sx + b.sz * b.sz),
    nx = -b.sx * n,
    nz = -b.sz * n
  const normal = b.vx * nx + b.vy * n + b.vz * nz
  if (normal >= 0) return ''
  const tx = b.vx - normal * nx,
    ty = b.vy - normal * n,
    tz = b.vz - normal * nz
  const speed = Math.sqrt(tx * tx + ty * ty + tz * tz)
  // A small share of residual spin converts to tangential speed. Backspin
  // shortens runout and can pull a wedge back on a receptive green.
  const spinBrake = b.spin * 0.00074
  const retained = clamp(mat[2] - spinBrake / (speed || 1), lie === 'green' ? -0.34 : 0.02, 0.94)
  const kick = -normal * mat[1]
  b.vx = tx * retained + nx * kick
  b.vy = ty * retained + n * kick
  b.vz = tz * retained + nz * kick
  b.spin *= 0.16
  b.side *= 0.25
  b.bounces++
  if (kick < 0.63 || b.bounces >= 5 || lie === 'sand') {
    b.rolling = true
    b.vy = 0
  }
  return normal < -0.85 ? (lie === 'sand' ? 'sand' : 'bounce') : ''
}

export function stepBall(c, b, hole, wind, dt) {
  if (!b.moving || b.holed) return ''
  const pin = hole?.pin
  b.age += dt
  if (b.dropping) {
    b.vy -= G * dt
    b.x += (b.vx + (pin.x - b.x) * 16) * dt
    b.z += (b.vz + (pin.z - b.z) * 16) * dt
    b.y += b.vy * dt
    if (b.y <= c.height(pin.x, pin.z) - 0.086) {
      stop(b)
      b.dropping = false
      b.holed = true
      b.x = pin.x
      b.z = pin.z
      b.y = c.height(pin.x, pin.z) - 0.086
      return 'cup'
    }
    return ''
  }
  const x0 = b.x,
    z0 = b.z
  if (b.rolling && b.vy > 0.01) b.rolling = false
  let event = ''
  if (b.rolling) event = roll(c, b, pin, dt)
  else flight(b, wind, dt)
  if (b.dropping) return ''
  event = reflectBall(c, b, x0, z0) || event
  const ground = c.height(b.x, b.z) + R
  if (b.y <= ground + 0.00001 || b.age > 28) {
    const lie = c.surface(b.x, b.z)
    if (lie === 'water' && b.skip && !b.rolling && length(b.vx, b.vz) > 2) {
      b.skip = false
      b.y = ground
      b.vy = Math.max(5, -b.vy * 0.82)
      b.vx *= 0.88
      b.vz *= 0.88
      return 'skip'
    }
    if (lie === 'water' || lie === 'ob') {
      stop(b)
      b.penalty = lie
      b.x = b.fromX
      b.z = b.fromZ
      b.y = c.height(b.x, b.z) + R
      return lie
    }
    if (!b.rolling && b.moving) {
      if (
        pin &&
        b.vy <= 0 &&
        !b.rim &&
        length(b.x - pin.x, b.z - pin.z) < CUP - R &&
        length(b.vx, b.vz) < 1.5
      ) {
        b.dropping = true
        return ''
      }
      event = bounce(c, b, ground, lie) || event
    }
    if (b.age > 28) {
      stop(b)
      b.y = ground
    }
  }
  return event
}

// Search by firing practice shots through the same terrain, including actual
// winds, trees and hazards. A practice shot uses a coarser timestep and no
// cup so its miss distance is measurable even when it crosses the pin.
export function plan(c, b, hole, wind, skill = 1, forcedClub) {
  const dx = hole.pin.x - b.x,
    dz = hole.pin.z - b.z,
    distance = length(dx, dz) || 0.0001
  const ux = dx / distance,
    uz = dz / distance,
    direct = Math.atan2(-ux, -uz)
  const lie = c.surface(b.x, b.z),
    rise = c.height(hole.pin.x, hole.pin.z) - c.height(b.x, b.z)
  const head = -wind.x * ux - wind.z * uz
  const need = distance + rise * 0.9 + head * Math.min(2, distance * 0.014)
  let club = forcedClub
  if (club == null || !clubs[club]) {
    if (lie === 'green' || (distance < 6 && lie === 'fairway')) club = 13
    else {
      club = lie === 'tee' ? 0 : 1
      for (let i = club + 1; i <= 12; i++)
        if (clubs[i].range * lieFactor(lie, i) ** 1.7 > need * 1.022) club = i
    }
  }
  const putt = club === 13,
    factor = lieFactor(lie, club)
  const range = clubs[club].range * factor ** 1.7
  // A good putt reaches the hole with some residual speed.
  const pace = putt ? Math.min(0.42, 0.14 + distance * 0.1) : 0
  let power = clamp(
    putt
      ? Math.sqrt(Math.max(0.02, distance + pace + rise * 13.22) / clubs[13].range) / factor
      : (Math.max(0.5, need) / range) ** 0.55,
    0.015,
    1,
  )
  const cross = wind.x * -uz + wind.z * ux
  const intended =
    distance > range + 24 && hole.center && !putt
      ? clamp(hole.center(b.z + uz * range) - b.x - ux * range, -12, 12)
      : 0
  let yaw = direct + (intended * uz) / range + (putt ? 0 : cross * Math.min(0.012, distance * 0.0001))
  let best = Infinity,
    choice = { club, yaw, power, spin: 0, curve: 0, error: 0 }
  const trial = ballAt(c, b.x, b.z)
  const limit = putt ? 6 : 5
  for (let k = 0; k < limit; k++) {
    trial.x = b.x
    trial.z = b.z
    strike(c, trial, { club, power, yaw })
    let impact = false
    while (trial.moving) {
      const ev = stepBall(c, trial, null, wind, putt ? 1 / 40 : 1 / 24)
      if (ev === 'tree' || ev === 'building' || ev === 'rock') impact = true
    }
    const missX = trial.x - hole.pin.x,
      missZ = trial.z - hole.pin.z
    const along = missX * ux + missZ * uz - pace
    const side = missZ * ux - missX * uz + uz * intended
    const surface = c.surface(trial.x, trial.z)
    const penalty = trial.penalty ? 2000 : impact ? 10 : surface === 'sand' ? 9 : surface === 'deep' ? 15 : 0
    const score = length(along, side) + penalty
    if (score < best) {
      best = score
      choice.yaw = yaw
      choice.power = power
    }
    if (score < (putt ? 0.005 : 0.65)) break
    if (impact || trial.penalty) {
      yaw = direct + (0.1 + 0.07 * k) * (k % 2 === 0 ? 1 : -1)
      if (k === 2) power *= 0.73
      continue
    }
    const traveled = Math.max(0.03, distance + pace + along)
    yaw += clamp(side / traveled, -0.25, 0.25)
    const ratio = clamp((distance + pace) / traveled, 0.53, 1.72)
    const next = clamp(power * Math.pow(ratio, putt ? 0.5 : 0.59), 0.008, 1)
    if (power === next && Math.abs(side) < 0.8) break
    power = next
  }
  const inaccuracy = clamp(1 - skill, 0, 1)
  if (inaccuracy > 0) {
    const miss = () => Math.random() + Math.random() - 1
    choice.yaw += miss() * inaccuracy * (putt ? 0.082 : 0.115)
    choice.error = miss() * inaccuracy * 0.58
    choice.power = clamp(choice.power * (1 + miss() * inaccuracy * (putt ? 0.24 : 0.15)), 0.008, 1)
  }
  return choice
}

// Top speed, acceleration, lateral response, trail grip, impact resistance.
// Sorted in the same order as the garage and the cart body variants.
const chassis = [
  [16, 8.4, 10, 0.79, 1],
  [15, 7.4, 9, 0.76, 1.2],
  [17, 9, 11, 1, 1.4],
  [23, 11, 9, 0.74, 0.88],
  [15, 8, 9, 0.92, 1.35],
  [14, 7, 8, 0.93, 2],
  [21, 13, 12, 0.85, 1],
  [19, 9, 11, 0.81, 1.18],
]

export function newCart(c, x, z, yaw = 0, type = 0) {
  return {
    x,
    z,
    y: c.height(x, z),
    yaw,
    type,
    speed: 0,
    steer: 0,
    pitch: 0,
    roll: 0,
    health: 100,
    lateral: 0,
    vy: 0,
    air: false,
    crashTime: 0,
    jumpTime: 0,
    landX: x,
    landZ: z,
  }
}

function pushOut(cart, o, radius) {
  const dx = cart.x - o.x,
    dz = cart.z - o.z
  const d = length(dx, dz)
  if (d >= radius) return 0
  const nx = d ? dx / d : 1,
    nz = d ? dz / d : 0
  cart.x = o.x + nx * radius
  cart.z = o.z + nz * radius
  const fx = -Math.sin(cart.yaw),
    fz = -Math.cos(cart.yaw)
  const ahead = fx * nx + fz * nz,
    side = fz * nx - fx * nz
  const inward = -(cart.speed * ahead + cart.lateral * side)
  if (inward <= 0) return 0
  cart.speed += 1.22 * inward * ahead
  cart.lateral += 1.22 * inward * side
  return inward
}

export function stepCart(c, v, input, dt) {
  const [top, accel, grip, trail, armor] = chassis[v.type] || chassis[0]
  const start = c.surface(v.x, v.z)
  const loose = start === 'deep' || start === 'rough' || start === 'water'
  const groundGrip = start === 'ice' ? 0.28 : start === 'sand' ? 0.51 : loose ? trail : 1
  const traction = input.traction ? 1 : groundGrip * (1 - 0.22 * (input.wet || 0))
  const maxSpeed = top * (input.turbo ? 1.58 : 1) * (0.54 + 0.46 * traction) * (0.5 + 0.005 * v.health)
  const gas = input.brake ? 0 : clamp(input.gas || 0, -1, 1)
  const turn = clamp(input.turn || 0, -1, 1)
  v.crashTime = Math.max(0, v.crashTime - dt)
  v.jumpTime = Math.max(0, v.jumpTime - dt)
  v.steer += (turn - v.steer) * (1 - Math.exp(-10 * dt))
  const oldSpeed = v.speed
  if (!v.air) {
    if (input.jump && v.jumpTime <= 0) {
      v.air = true
      v.vy = 6.2
      v.jumpTime = 2.5
    }
    const target = gas * maxSpeed * (gas < 0 ? 0.52 : 1)
    const rate =
      (input.brake
        ? 24
        : gas === 0
          ? 3 + Math.abs(v.speed) * 0.09
          : gas * v.speed < 0
            ? 15
            : accel * (input.turbo ? 1.42 : 1) * (input.accel ? 1.62 : 1)) * traction
    const gravity = -G * Math.sin(v.pitch) * 0.72
    if (Math.abs(v.speed) > 0.5 || gas) v.speed += dt * gravity
    v.speed += clamp(target - v.speed, -rate * dt, rate * dt)
    const rotation = v.steer * 2.48 * Math.tanh(v.speed / 6) * (0.35 + 0.65 * traction) * dt
    v.yaw += rotation
    // Rotate the velocity into the new frame. Road grip then damps slip.
    v.lateral -= v.speed * rotation
    v.lateral *= Math.exp(-grip * traction * (input.brake ? 0.44 : 1) * dt)
    v.speed *= Math.exp(-Math.abs(rotation) * 0.09)
  }
  const fx = -Math.sin(v.yaw),
    fz = -Math.cos(v.yaw)
  const x0 = v.x,
    z0 = v.z
  v.x += dt * (fx * v.speed + fz * v.lateral)
  v.z += dt * (fz * v.speed - fx * v.lateral)
  let impact = 0,
    event = ''
  for (const { o, y } of bucket(c, v.x, v.z) || []) {
    if (v.y > o.h + y || (input.clear && o.type !== 'building')) continue
    impact = Math.max(impact, pushOut(v, o, o.r + 0.94))
  }
  for (const other of input.others || []) {
    if (v === other || Math.abs(other.y - v.y) > 1.62) continue
    impact = Math.max(impact, pushOut(v, other, 1.85))
  }
  const s = c.surface(v.x, v.z)
  if (s === 'ob' || (s === 'water' && !input.water && !v.air)) {
    // Bump off shore, or recover on the last dry patch if a jump or
    // water-traversal pickup ended out over the water.
    if (start === 'water' || start === 'ob') {
      v.x = v.landX
      v.z = v.landZ
    } else {
      v.x = x0
      v.z = z0
    }
    impact = Math.max(impact, Math.abs(v.speed))
    v.speed *= -0.25
    v.lateral = 0
    if (s === 'water' && !v.crashTime) event = 'water'
  } else if (s !== 'water' && !v.air) {
    v.landX = v.x
    v.landZ = v.z
  }
  if (impact > 1.8 && !v.crashTime) {
    if (input.damage) v.health = Math.max(0, v.health - (impact * 1.7) / armor)
    v.crashTime = 0.55
    event = event || 'crash'
  }
  const ground = c.height(v.x, v.z)
  const rise = c.height(v.x + fx, v.z + fz) - c.height(v.x - fx, v.z - fz)
  const bank = c.height(v.x - fz * 0.68, v.z + fx * 0.68) - c.height(v.x + fz * 0.68, v.z - fx * 0.68)
  const a = 1 - Math.exp(-9 * dt)
  if (v.air) {
    v.vy -= G * dt
    v.y += v.vy * dt
    if (v.y <= ground) {
      v.y = ground
      v.vy = 0
      v.air = false
    }
  } else {
    // Damped suspension. Limit compression on abrupt bridge transitions.
    v.vy += dt * (320 * (ground - v.y) - 27 * v.vy)
    v.y = clamp(v.y + v.vy * dt, ground - 0.065, ground + 0.16)
  }
  const pitch = v.air ? 0.026 * v.vy : Math.atan2(rise, 2) + clamp(v.speed - oldSpeed, -0.2, 0.2) * 0.25
  const roll = Math.atan2(bank, 1.36) - v.steer * v.speed * 0.0055
  v.pitch += a * (clamp(pitch, -0.49, 0.49) - v.pitch)
  v.roll += a * (clamp(roll, -0.4, 0.4) - v.roll)
  return event
}
