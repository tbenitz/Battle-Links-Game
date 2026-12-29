// A bolt can move farther than a wrist's width in one physics step.
// Intersect the entire step with each bone's cylinder and both rounded ends.
export function firstContact(start, end, zones, radius = 0.065) {
  const dx = end.x - start.x,
    dy = end.y - start.y,
    dz = end.z - start.z
  const length2 = dx * dx + dy * dy + dz * dz
  let best = Infinity,
    hit = null
  for (const zone of zones) {
    const { a, b } = zone
    const r2 = (zone.radius + radius) ** 2
    const x = start.x - a.x,
      y = start.y - a.y,
      z = start.z - a.z
    const u = b.x - a.x,
      v = b.y - a.y,
      w = b.z - a.z
    const axis2 = u * u + v * v + w * w,
      along = x * u + y * v + z * w,
      slope = dx * u + dy * v + dz * w
    function test(A, B, C, cylinder) {
      let t = 0
      if (C > 0) {
        if (A <= 1e-12 || B >= 0) return
        const det = B * B - A * C
        if (det < 0) return
        t = (-B - Math.sqrt(det)) / A
      }
      if (t > 1 || t >= best) return
      const h = along + slope * t
      if (cylinder && (h < 0 || h > axis2)) return
      best = t
      hit = zone
    }
    const dot = x * dx + y * dy + z * dz,
      c = x * x + y * y + z * z - r2
    test(length2, dot, c, false)
    if (axis2 > 1e-12) {
      test(length2, dot - slope, c - 2 * along + axis2, false)
      test(
        length2 - (slope * slope) / axis2,
        dot - (along * slope) / axis2,
        c - (along * along) / axis2,
        true,
      )
    }
  }
  if (!hit) return null
  return {
    part: hit.part,
    side: hit.side,
    point: { x: start.x + dx * best, y: start.y + dy * best, z: start.z + dz * best },
  }
}

// Time in seconds since impact. First yield, catch the weight on the other
// side, then settle. Only the hands ease back to the ball at club contact.
const smooth = (x) => {
  x = Math.max(0, Math.min(1, x))
  return x * x * (3 - 2 * x)
}
export function response(state) {
  const { reaction: r, flinch, swing } = state
  if (!r || !flinch) return null
  const t = r.duration - flinch
  const leg = r.part === 'leg',
    arm = r.part === 'arm'
  const force = 0.63 + 0.37 * r.severity
  const pulse = (delay, peak, end) => {
    const u = t - delay
    return force * smooth(u / peak) * (1 - smooth((u - peak) / (end - peak)))
  }
  const shock = pulse(0, arm ? 0.095 : 0.14, leg ? 0.65 : 0.46)
  const load = pulse(0.055, 0.19, leg ? 0.99 : 0.69)
  const catchStep = leg ? pulse(0.09, 0.18, 0.61) : 0
  const recover = pulse(0.34, 0.22, r.duration - 0.34)
  const away = shock - 0.28 * recover
  const loose = smooth(Math.abs(swing - 0.32) / 0.115)
  return {
    part: r.part,
    side: r.side,
    sink: leg ? 0.135 * load - 0.018 * recover : 0.04 * load,
    shift: leg ? -r.side * (0.117 * load - 0.031 * recover) : 0.035 * r.dz * away,
    push: r.dx * (leg ? 0.048 : 0.072) * away,
    roll: leg ? -r.side * (0.21 * load - 0.056 * recover) : r.dz * 0.14 * away,
    twist: (arm ? r.side * 0.32 : r.dx * 0.19) * away,
    duck: (leg ? 0.16 : arm ? 0.09 : 0.24) * load,
    brace: leg ? shock : 0,
    step: catchStep,
    elbow: arm ? shock : 0,
    jerk: (arm ? r.side * 0.34 : r.dz * 0.12) * away * loose,
    lift: (arm ? 0.115 * shock : leg ? -0.09 * load : 0.048 * shock) * loose,
    sway: loose * (leg ? -r.side * 0.105 * load : arm ? r.side * 0.092 * away : 0.055 * r.dz * away),
  }
}
