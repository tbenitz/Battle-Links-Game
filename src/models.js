// Articulated athletes and first-person tools. +Y up, -Z down the fairway.
import * as T from 'three'
import { response } from './impact.js'
import { dress, swingCapture, strideCapture, hasTour } from './tour.js'
import { Part, grp, V, black, steel, white, gold, pi, half, cloth, rubber } from './modelMesh.js'
import { phase, glove, lengthOf, hold } from './modelKit.js'
import { bag } from './modelCart.js'
export { makeCart } from './modelCart.js'
const skin = [0xcb8c66, 0x915b41, 0xefbd94, 0x6a4135, 0xdc9d70, 0xb27152, 0xe2b193]
const hair = [0x513128, 0x231e26, 0x7d4930, 0x211e22, 0xcc9055, 0x372624]
const cotton = 0xe8e9dc
const ink = 0x222934
const mix = T.MathUtils.lerp,
  sat = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x))
const signs = [-1, 1]
const up = V(0, 1, 0),
  down = V(0, -1, 0)
const shade = (c, v) => new T.Color(c).multiplyScalar(v).getHex()

function torso(parent, c, tone, pants) {
  const b = new Part()
  b.profile(
    pants,
    [
      [-0.088, 0.117, 0.092, 0.012],
      [-0.034, 0.157, 0.12, 0.009],
      [0.052, 0.166, 0.12, 0.007],
      [0.087, 0.153, 0.107],
    ],
    14,
  )
  b.profile(
    c,
    [
      [0.072, 0.15, 0.112],
      [0.093, 0.167, 0.127],
      [0.116, 0.173, 0.128],
      [0.128, 0.164, 0.121],
      [0.145, 0.166, 0.124],
      [0.19, 0.153, 0.114],
      [0.209, 0.158, 0.119],
      [0.219, 0.153, 0.112],
      [0.29, 0.169, 0.123, -0.007],
      [0.376, 0.194, 0.134, -0.013],
      [0.424, 0.206, 0.119, -0.006],
      [0.464, 0.198, 0.103],
      [0.485, 0.148, 0.091],
      [0.506, 0.068, 0.066],
    ],
    16,
  )
  b.profile(
    ink,
    [
      [0.055, 0.162, 0.121],
      [0.093, 0.16, 0.122],
    ],
    16,
  )
  b.box(steel, [0, 0.073, -0.122], [0.065, 0.037, 0.011])
  b.box(black, [0, 0.074, -0.132], [0.046, 0.022, 0.01])
  b.pipe(tone, [0, 0.494, 0], [0, 0.594, 0.006], 0.072, 0.055)
  b.profile(
    shade(c, 0.52),
    [
      [0.478, 0.096, 0.096],
      [0.504, 0.093, 0.093],
      [0.532, 0.076, 0.076],
    ],
    14,
  )
  b.box(shade(c, 0.66), [0, 0.421, -0.131], [0.025, 0.11, 0.008], [-0.32, 0, 0])
  for (let j = 0; j < 3; j++)
    b.oval(white, [0, 0.384 + 0.031 * j, -0.148 + 0.009 * j], [0.005, 0.005, 0.004], undefined, 6)
  for (const s of signs) {
    b.box(c, [s * 0.049, 0.482, -0.089], [0.062, 0.058, 0.02], [-0.39, s * 0.37, s * 0.54])
    b.box(pants, [s * 0.114, 0.071, -0.089], [0.019, 0.052, 0.012], [0, -s * 0.66, 0])
    b.pipe(cotton, [s * 0.035, 0.478, 0.066], [s * 0.168, 0.446, 0.071], 0.004)
  }
  for (let j = 0; j < 3; j++)
    b.box(
      white,
      [-0.087 + j * 0.011, 0.397 - j * 0.006, -0.137 - j * 0.002],
      [0.005, 0.021, 0.004],
      [0, 0.4, -0.43],
    )
  for (let j = 0; j < 3; j++)
    b.box(white, [j * 0.022 - 0.022, 0.392, 0.124], [0.012, 0.051, 0.007], [0, 0, -0.43])
  return b.bake(parent)
}
function portrait(parent, i, c, tone) {
  const b = new Part(),
    h = hair[i % hair.length],
    hat = i % 3 === 0 ? white : i % 3 === 1 ? black : c
  // Keep the visor and wraparound glasses over the textured face.
  const detailed = hasTour()
  if (!detailed) {
    b.profile(
      tone,
      [
        [0, 0.032, 0.049, -0.037],
        [0.019, 0.052, 0.067, -0.03],
        [0.044, 0.069, 0.078, -0.019],
        [0.082, 0.076, 0.089, -0.012],
        [0.115, 0.081, 0.092, -0.009],
        [0.149, 0.083, 0.096, -0.004],
        [0.182, 0.084, 0.096, 0.001],
        [0.219, 0.064, 0.078, 0.003],
        [0.237, 0.022, 0.036],
      ],
      16,
    )
  }
  b.oval(h, [0, 0.128, 0.045], [0.082, 0.094, 0.063])
  if (i % 3 === 2) b.oval(h, [0, 0.058, 0.114], [0.045, 0.078, 0.044], [-0.56, 0, 0])
  for (let s of signs) {
    if (!detailed) b.oval(tone, [s * 0.079, 0.095, 0], [0.015, 0.028, 0.019])
    if (!detailed) b.oval(shade(tone, 0.6), [s * 0.087, 0.095, -0.003], [0.008, 0.018, 0.012])
    b.oval(h, [s * 0.077, 0.134, -0.022], [0.008, 0.026, 0.012])
    // Sunglasses with lenses, temple arms and a flush mirrored highlight.
    b.oval(black, [s * 0.04, 0.109, -0.099], [0.042, 0.027, 0.009], [0, -s * 0.36, 0])
    b.oval(i % 2 ? 0x255e6c : 0x263348, [s * 0.04, 0.109, -0.102], [0.037, 0.023, 0.009], [0, -s * 0.36, 0])
    b.pipe(black, [s * 0.072, 0.116, -0.089], [s * 0.084, 0.12, 0.013], 0.005)
    b.pipe(0x7ea7bd, [s * 0.018, 0.119, -0.119], [s * 0.052, 0.12, -0.107], 0.002)
  }
  b.pipe(black, [-0.014, 0.117, -0.11], [0.014, 0.117, -0.11], 0.004)
  if (!detailed) b.oval(tone, [0, 0.085, -0.1], [0.015, 0.029, 0.019], [0.31, 0, 0])
  if (!detailed) b.oval(shade(tone, 0.45), [0, 0.047, -0.098], [0.022, 0.003, 0.003])
  if (i % 4 === 1) b.oval(h, [0, 0.016, -0.074], [0.038, 0.019, 0.025])
  b.profile(
    hat,
    [
      [0.149, 0.093, 0.114],
      [0.164, 0.096, 0.118],
      [0.189, 0.093, 0.115],
      [0.211, 0.084, 0.099],
      [0.229, 0.067, 0.076],
      [0.239, 0.039, 0.045],
      [0.243, 0.014, 0.018],
    ],
    16,
  )
  b.oval(hat, [0, 0.153, -0.112], [0.099, 0.009, 0.082], [0.081, 0, 0], 16)
  b.oval(i % 3 === 0 ? c : black, [0, 0.145, -0.113], [0.098, 0.004, 0.083], [0.081, 0, 0], 16)
  b.oval(c, [0, 0.245, 0], [0.011, 0.007, 0.011])
  for (let j = -1; j < 2; j++)
    b.box(i % 3 === 0 ? c : white, [j * 0.014, 0.185, -0.117], [0.008, 0.033, 0.004], [-0.15, 0, -0.43])
  const head = b.bake(parent)
  head.position.set(0, detailed ? 0.58 : 0.527, detailed ? -0.008 : -0.026)
  if (detailed) {
    head.scale.set(1.045, 1.11, 1.12)
    head.geometry.translate(0, 0.01, -0.039)
  }
  return head
}
function arm(parent, s, c, tone) {
  const b = new Part()
  b.profile(
    tone,
    [
      [0, 0.043],
      [0.068, 0.047],
      [0.125, 0.055],
      [0.197, 0.051],
      [0.263, 0.042],
      [0.295, 0.04],
    ],
    9,
  )
  b.profile(
    c,
    [
      [-0.043, 0.044],
      [-0.016, 0.068],
      [0.025, 0.077],
      [0.087, 0.071],
      [0.141, 0.068],
      [0.154, 0.066],
      [0.169, 0.069],
      [0.179, 0.065],
    ],
    12,
  )
  b.pipe(white, [0, 0.159, 0], [0, 0.167, 0], 0.07)
  b.pipe(shade(c, 0.58), [0, 0.168, 0], [0, 0.178, 0], 0.068)
  const f = new Part()
  f.profile(
    tone,
    [
      [-0.032, 0.022],
      [-0.012, 0.038],
      [0.028, 0.046],
      [0.079, 0.044],
      [0.163, 0.034],
      [0.232, 0.029],
      [0.274, 0.028],
    ],
    10,
  )
  f.pipe(s === 1 ? black : white, [0, 0.211, 0], [0, 0.254, 0], 0.036)
  f.pipe(s === 1 ? c : ink, [0, 0.246, 0], [0, 0.251, 0], 0.037)
  return { a: b.bake(parent), b: f.bake(parent), hand: glove(parent, s, c) }
}
function leg(parent, s, c, tone, pants) {
  const b = new Part()
  b.profile(
    pants,
    [
      [-0.064, 0.061, 0.071],
      [-0.026, 0.086, 0.094],
      [0.025, 0.087, 0.098],
      [0.137, 0.081, 0.091],
      [0.239, 0.073, 0.079],
      [0.32, 0.066, 0.072],
      [0.341, 0.069, 0.074],
      [0.355, 0.067, 0.072],
    ],
    11,
  )
  b.pipe(tone, [0, 0.33, 0], [0, 0.425, 0], 0.056, 0.052)
  b.oval(tone, [0, 0.416, 0], [0.051, 0.052, 0.055])
  const calf = new Part()
  calf.profile(
    tone,
    [
      [0, 0.052, 0.05],
      [0.07, 0.049, 0.052],
      [0.14, 0.059, 0.065, 0.008],
      [0.178, 0.057, 0.061, 0.01],
      [0.265, 0.043, 0.048, 0.004],
      [0.37, 0.031, 0.033],
      [0.414, 0.029, 0.031],
    ],
    11,
  )
  calf.pipe(white, [0, 0.317, 0], [0, 0.43, 0], 0.042, 0.038)
  calf.pipe(c, [0, 0.335, 0], [0, 0.345, 0], 0.043)
  const shoe = new Part()
  shoe.profile(
    white,
    [
      [-0.076, 0.058, 0.144, -0.053],
      [-0.054, 0.059, 0.141, -0.054],
      [-0.025, 0.054, 0.117, -0.037],
      [0.01, 0.049, 0.075, 0.005],
      [0.018, 0.045, 0.061, 0.009],
    ],
    12,
  )
  shoe.profile(
    black,
    [
      [-0.087, 0.058, 0.143, -0.053],
      [-0.074, 0.061, 0.146, -0.053],
    ],
    12,
  )
  shoe.oval(c, [0, -0.022, 0.052], [0.051, 0.044, 0.034])
  for (let j = 0; j < 3; j++)
    shoe.box(ink, [0.056 * s, -0.039, -0.062 + 0.018 * j], [0.008, 0.033, 0.01], [0.45, 0, 0])
  return { a: b.bake(parent), b: calf.bake(parent), foot: shoe.bake(parent) }
}
function segment(part, a, b, len) {
  const axis = b.clone().sub(a)
  part.position.copy(a)
  part.scale.y = axis.length() / len
  part.quaternion.setFromUnitVectors(up, axis.normalize())
}
// Elbows and knees bend along a pole vector in the plane perpendicular
// to each target. A small amount of reach allows full-extension animation.
function solve(parts, start, end, pole, l1, l2) {
  const dir = end.clone().sub(start),
    d = Math.max(0.006, dir.length())
  dir.normalize()
  const bend = pole.addScaledVector(dir, -pole.dot(dir)).normalize()
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
  const joint = start
    .clone()
    .addScaledVector(dir, k)
    .addScaledVector(bend, Math.sqrt(Math.max(0, l1 * l1 - k * k)))
  segment(parts.a, start, joint, l1)
  segment(parts.b, joint, end, l2)
}
function swingWeight(swing, last) {
  if (swing < 0) return 1
  return (last + (1 - last) * 0.35 * smooth((swing - 0.29) / 0.27)) * (1 - smooth((swing - 0.74) / 0.26))
}
function clubPose(grip, k, a, swing) {
  // Grip moves on a short arc around the shoulders. The wrists unhinge into impact.
  const shaft = lengthOf(k),
    u = Math.abs(a) / 2.4
  const reach = k === 13 ? 0.3 : 0.38
  const y = Math.sqrt(shaft * shaft - reach * reach) + 0.036
  const armAngle = a * 0.61
  const waggle = (swing < 0 ? 1 : 1 - smooth(swing / 0.32)) * (k === 13 ? 0.051 : 0.088)
  grip.position.set(
    0.76 - reach - 0.047 - 0.237 * u * u - 0.67 * waggle * (1 - smooth(u * 4)),
    1.413 + (y - 1.413) * Math.cos(armAngle),
    (y - 1.413) * Math.sin(armAngle) + waggle,
  )
  grip.rotation.set(a, 0, Math.asin((reach - 0.67 * waggle * (1 - smooth(u * 4))) / shaft) + u * 0.27, 'XYZ')
}
// Rivals under about 30 pixels tall use a three-draw running silhouette.
// This level shares the gait phase so a camera move never restarts a stride.
function distantAthlete(root, c, tone, pants, index) {
  const far = grp(root),
    t = new Part(),
    l = new Part()
  t.profile(
    c,
    [
      [0.017, 0.145, 0.119],
      [0.368, 0.188, 0.125],
      [0.45, 0.21, 0.101],
      [0.508, 0.077, 0.08],
    ],
    8,
  )
  t.pipe(tone, [0, 0.48, 0], [0, 0.697, -0.026], 0.064, 0.094, 7)
  t.oval(
    index % 3 === 0 ? white : index % 3 === 1 ? black : c,
    [0, 0.705, -0.047],
    [0.106, 0.064, 0.15],
    undefined,
    7,
  )
  t.pipe(pants, [0, -0.069, 0], [0, 0.067, 0], 0.154, 0.16, 8)
  for (const s of signs) {
    t.pipe(c, [s * 0.177, 0.409, 0], [s * 0.236, 0.227, -0.04], 0.084, 0.063, 6)
    t.pipe(tone, [s * 0.236, 0.227, -0.04], [s * 0.206, 0.037, -0.168], 0.053, 0.036, 6)
  }
  const upper = t.bake(far)
  l.pipe(pants, [0, 0, 0], [0, -0.36, 0], 0.096, 0.073, 6)
  l.pipe(tone, [0, -0.342, 0], [0, -0.805, 0], 0.06, 0.042, 6)
  l.oval(white, [0, -0.84, -0.048], [0.077, 0.068, 0.142], undefined, 6)
  const left = l.bake(far),
    right = left.clone()
  far.add(right)
  far.visible = false
  upper.castShadow = left.castShadow = right.castShadow = false
  return { far, upper, left, right }
}
export function makeGolfer(c = 0x04a87a, index = 0) {
  const root = grp(),
    actor = grp(root),
    tone = skin[index % skin.length]
  const pants = [0x243346, 0xc5af94, 0x203440, 0x354349][index % 4]
  const { far, upper, left, right } = distantAthlete(root, c, tone, pants, index)
  const detailed = hasTour()
  const body = detailed ? grp(actor) : torso(actor, c, tone, pants),
    head = portrait(body, index, c, tone)
  const legs = signs.map((s) =>
      detailed ? { a: grp(actor), b: grp(actor), foot: grp(actor) } : leg(actor, s, c, tone, pants),
    ),
    arms = signs.map((s) =>
      detailed ? { a: grp(actor), b: grp(actor), hand: glove(actor, s, c, true) } : arm(actor, s, c, tone),
    )
  const skinPose = dress(actor, c, index, body, head, legs, arms)
  const grip = grp(actor),
    kit = grp(grip),
    carried = grp(body)
  const sack = new Part()
  bag(sack, c, [0, -0.23, 0], 0.61)
  sack.pipe(black, [0, 0.34, 0.02], [0.095, 0.457, -0.201], 0.021)
  sack.bake(carried)
  carried.position.set(0.012, 0.145, 0.202)
  carried.rotation.z = 0.36
  let step = 0,
    align = null,
    seat = null,
    reach = 0,
    old = '',
    change = 0,
    last = 1,
    ground = 0
  root.userData.pose = (state) => {
    const {
      dt = 0.016,
      time = 0,
      speed = 0,
      air = false,
      crouch = false,
      slide = false,
      drive = false,
      swing = -1,
      charge = 0,
      club = 0,
      gun = -1,
      fire = 0,
      steer = 0,
      celebrate = false,
      stun = false,
      collect = false,
      pitch = 0,
    } = state
    const putt = club === 13,
      shooting = gun >= 0 && !drive
    let want =
      +(!!(state.address || charge || swing >= 0) && !drive && !shooting && !celebrate) *
      (1 - smooth((swing - 0.71) / 0.29))
    if (charge > 0) last = charge
    const blend = 1 - Math.exp(-dt * 14)
    align = mix(align ?? want, want, blend)
    seat = mix(seat ?? +drive, +drive, blend)
    reach = mix(reach, +!!collect, blend)
    ground = mix(ground, +(!!crouch || !!slide || !!stun), blend)
    if (old !== club + '/' + gun) {
      old = club + '/' + gun
      change = 0.16
    }
    change = Math.max(0, change - dt)
    const a = phase(swing, charge, putt) * swingWeight(swing, last)
    const run = sat(Math.abs(speed) / 6),
      stride = sat(Math.abs(speed) / 2.1) * (1 - seat) * (1 - align)
    const phaseRate = 2 * pi * Math.min(1.91, Math.abs(speed) / (1.46 + 1.53 * run))
    step += phaseRate * dt
    const bob = 0.031 * stride * Math.abs(Math.sin(step)) + 0.004 * Math.sin(time * 3.2)
    const spin = half * align - a * 0.41,
      hips = half * align - a * 0.225
    actor.position.set(-0.76 * align - 0.285 * seat, 0, 0.11 * seat - 0.058 * Math.sin(a))
    const y =
      (skinPose ? 0.944 : 0.916) +
      bob -
      0.081 * align -
      0.057 * seat -
      0.286 * ground -
      0.128 * reach -
      0.033 * run * (1 - seat) +
      0.068 * celebrate * Math.abs(Math.sin(time * 6))
    far.visible = (state.distance || 0) > (far.visible ? 38 : 43)
    actor.visible = !far.visible
    if (far.visible) {
      far.position.copy(actor.position)
      far.position.y += y
      upper.rotation.set(-0.28 * align - 0.13 * stride, -spin, 0.05 * Math.cos(step) * stride, 'YXZ')
      for (let i = 0; i < 2; i++) {
        const leg = i ? right : left,
          s = signs[i]
        leg.visible = !drive
        leg.position.set(0.091 * s * (1 - align), 0, 0.124 * s * align)
        leg.rotation.set(-0.51 * stride * s * Math.cos(step), -hips, s * 0.062, 'YXZ')
        leg.scale.y = Math.min(y / 0.898, 1)
      }
      return
    }
    body.position.set(0, y, 0)
    body.rotation.set(
      -0.337 * align - 0.173 * run * (1 - seat) - 0.325 * reach - 0.37 * ground + 0.09 * seat,
      -spin + 0.089 * stride * Math.sin(step),
      -0.068 * Math.sin(a) + 0.051 * stride * Math.cos(step),
      'YXZ',
    )
    head.rotation.set(
      -0.304 * align + (shooting ? pitch * 0.66 : 0) + 0.34 * Math.max(0, a),
      0.136 * Math.sin(time * 0.83) - 0.27 * Math.min(0, a) + 0.18 * Math.max(0, a),
      0,
    )
    const wrists = []
    const hipsQ = new T.Quaternion().setFromAxisAngle(up, -hips)
    const gait =
      skinPose && stride > 0.015 && !air && !slide && !drive
        ? strideCapture((step / (2 * pi)) % 1, Math.abs(speed))
        : null
    const stroke = skinPose && align > 0.005 ? swingCapture(swing, charge, last) : null
    const follow = smooth((swing - 0.32) / 0.29)
    const weight =
      stroke && !putt
        ? (swing >= 0 ? 0.25 + 0.75 * smooth(last / 0.6) : 1) *
          align *
          (swing < 0 ? 1 : 1 - smooth((swing - 0.74) / 0.26))
        : 0
    const reaction = response(state)
    function rotation(clip, j, bend) {
      const axis = clip[7 + j].clone().sub(clip[j]).normalize()
      return new T.Quaternion().setFromEuler(
        new T.Euler(bend, -Math.atan2(axis.z, axis.x), Math.asin(axis.y), 'YZX'),
      )
    }
    if (gait) {
      body.quaternion.slerp(rotation(gait, 4, -0.16 * run), stride)
      hipsQ.slerp(rotation(gait, 0, 0), stride)
      body.position.x += (gait[0].x + gait[7].x) * 0.31 * stride
      body.position.y += ((gait[0].y + gait[7].y) * 0.5 - 0.92) * stride * 0.54
    }
    if (weight) {
      const center = stroke[0].clone().lerp(stroke[7], 0.5)
      body.position.z += center.z * 0.68 * weight
      body.position.x += center.x * 0.47 * weight
      body.position.y += weight * (0.015 + 0.036 * follow)
      body.quaternion.slerp(rotation(stroke, 4, -0.39 + 0.22 * follow), weight)
      hipsQ.slerp(rotation(stroke, 0, 0), weight)
      const gaze = new T.Quaternion().setFromEuler(
        new T.Euler(-0.62 + 0.6 * follow, -half + 1.22 * follow, 0, 'YXZ'),
      )
      head.quaternion.slerp(body.quaternion.clone().invert().multiply(gaze), weight * 0.87)
    }
    // Look down the fairway, settle the hips and waggle the club before takeaway.
    const setup = state.setupTime || 0
    const settle = align * smooth(setup / 0.5)
    if (settle) {
      const glance = settle * smooth((setup - 1.1) / 0.54) * smooth((3.1 - setup) / 0.6)
      head.rotateY(0.84 * glance)
      head.rotateX(0.32 * glance)
      body.position.z += 0.018 * settle * Math.sin(setup * 2.7)
      body.position.y += 0.016 * glance
      body.rotateY(0.075 * glance)
    }
    if (reaction) {
      // Transfer weight before solving the knees. The supporting ankle stays planted.
      body.position.add(V(reaction.push, -reaction.sink, reaction.shift))
      hipsQ.premultiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), reaction.roll * 0.54))
      body.rotateOnWorldAxis(V(1, 0, 0), reaction.roll)
      body.rotateOnWorldAxis(up, reaction.twist)
      body.rotateX(-reaction.duck)
      head.rotation.x += reaction.duck * 0.56
      head.rotation.y -= reaction.twist * 0.55
    }
    carried.visible = !drive && align < 0.35 && !slide && !shooting && stride > 0.17
    kit.visible = !drive && !celebrate && !stun
    hold(kit, gun, club)
    clubPose(grip, club, a, swing)
    if (weight) {
      const captured = stroke[6].clone().lerp(stroke[13], 0.5)
      // Retarget wrist trajectory to the shaft length, locking the sole
      // to the lie through the impact frame regardless of club selection.
      const turn = smooth(Math.abs(a) / 1.32)
      captured.x += 0.155
      captured.y += 0.11
      captured.z *= 1.18
      grip.position.lerp(captured, turn * weight * 0.91)
      grip.rotation.set(
        a * (1.15 + 0.66 * smooth((Math.abs(a) - 1.15) / 1.15)),
        -0.22 * Math.sin(a),
        Math.asin(
          (0.38 - 0.059 * (1 - smooth(swing / 0.32)) * (1 - smooth(Math.abs(a) / 0.6))) / lengthOf(club),
        ) -
          0.28 * turn,
        'XYZ',
      )
    }
    if (settle) {
      const waggle = Math.sin(setup * 6.2) * settle * (putt ? 0.026 : 0.074)
      grip.rotation.x += waggle
      grip.position.y += Math.abs(waggle) * 0.17
    }
    if (reaction) {
      grip.position.y += reaction.lift
      grip.position.z += reaction.sway
      grip.rotateOnWorldAxis(up, reaction.jerk)
      grip.rotateX(-reaction.jerk * 0.55)
    }
    if (shooting) {
      grip.position.set(0.141, y + 0.325, -0.384 + 0.066 * fire)
      grip.rotation.set(pitch + 0.148 * fire - change * 3.1, 0, 0)
    } else if (align < 1) {
      const carry = V(0.278, y - 0.021, -0.142)
      if (gait) carry.lerp(gait[13], stride * 0.75)
      grip.position.lerp(carry, 1 - align)
      grip.quaternion.slerp(
        new T.Quaternion().setFromEuler(new T.Euler(1.19 - change * 2, 0, 0.117)),
        1 - align,
      )
    }
    for (let i = 0; i < 2; i++) {
      const s = signs[i],
        L = legs[i],
        A = arms[i],
        swingLeg = Math.cos(step) * s * stride
      const hip = V((skinPose ? 0.112 : 0.087) * s, 0, 0)
        .applyQuaternion(hipsQ)
        .add(body.position)
      const foot = V(
        s * (0.118 + 0.037 * ground),
        0.088 + Math.max(0, Math.sin(step) * s) * 0.189 * stride,
        0.409 * swingLeg,
      )
      foot.lerp(V(0.018, 0.088 + 0.109 * Math.max(0, a - 0.4) * (s > 0 ? 1 : 0), s * 0.224), align)
      if (air) foot.add(V(0, 0.18 + 0.092 * s, 0.109 * s))
      if (slide) foot.z -= 0.535
      foot.lerp(V(0.121 * s, 0.396, -0.437), seat)
      if (gait) {
        const ankle = gait[i * 7 + 2].clone()
        ankle.y = Math.max(0.09, ankle.y)
        foot.lerp(ankle, stride)
      }
      if (weight) foot.lerp(stroke[i * 7 + 2], weight * 0.92)
      const struck = reaction?.side === s
      if (struck && reaction.step) {
        foot.y += 0.089 * reaction.step
        foot.z += 0.094 * s * reaction.step
        foot.x -= 0.065 * reaction.step
      }
      L.foot.position.copy(foot)
      L.foot.rotation.set(-0.39 * Math.max(0, swingLeg), -half * align - 0.08 * s, 0, 'YXZ')
      let kneePole = V(0.11 * s, 0, -1).applyAxisAngle(up, -half * align)
      if (weight) {
        const toe = stroke[i * 7 + 3].clone().sub(stroke[i * 7 + 2])
        L.foot.rotation.y = mix(-half - 0.08 * s, Math.atan2(-toe.x, -toe.z), weight)
        L.foot.rotation.x = -Math.max(0, foot.y - 0.09) * 5
        kneePole.lerp(stroke[i * 7 + 1].clone().sub(hip.clone().lerp(foot, 0.5)).normalize(), weight * 0.72)
      } else if (gait) {
        const toe = gait[i * 7 + 3].clone().sub(gait[i * 7 + 2])
        L.foot.rotation.x = T.MathUtils.clamp(Math.atan2(toe.y, -toe.z) + 0.37, -1, 0.42) * stride
      }
      if (struck && reaction.brace) {
        kneePole.z -= s * 0.85 * reaction.brace
        L.foot.rotation.y += s * 0.28 * reaction.step
      }
      solve(L, hip, foot, kneePole, skinPose ? 0.437 : 0.419, skinPose ? 0.451 : 0.428)
      const shoulder = V(s * 0.191, skinPose ? 0.47 : 0.422, -0.015)
        .applyQuaternion(body.quaternion)
        .add(body.position)
      let target = V(0, -s * 0.052, 0),
        rot = grip.quaternion.clone()
      if (shooting) target = s === 1 ? V() : V(0, 0.014, -0.184)
      target.applyQuaternion(rot).add(grip.position)
      if (!shooting) rot.multiply(new T.Quaternion().setFromAxisAngle(up, -half * align))
      if (s === -1 && !shooting) {
        target.lerp(V(-0.265, y + 0.034 + 0.111 * stride, -0.118 - 0.389 * swingLeg), 1 - align)
        if (gait) target.lerp(gait[6], stride * 0.9)
        rot.slerp(new T.Quaternion().setFromEuler(new T.Euler(0.74, 0, 0)), 1 - align)
      }
      if (seat > 0) {
        const steering = s * 0.15 * Math.sin(-steer * 1.62)
        target.lerp(
          V(0.151 * s * Math.cos(-steer * 1.62), 0.974 + 0.71 * steering, -0.409 - 0.71 * steering),
          seat,
        )
        rot.slerp(new T.Quaternion(), seat)
      }
      if (celebrate) target.set(0.385 * s, 1.895 + 0.108 * Math.sin(time * 10), -0.159)
      A.hand.position.copy(target)
      A.hand.quaternion.copy(rot)
      const wrist = V(s * 0.052, 0, 0.048)
        .applyQuaternion(rot)
        .add(target)
      const pole = V(s * 0.71, -0.69, 0.61).applyAxisAngle(up, -spin)
      if (weight)
        pole.lerp(
          stroke[7 * i + 5]
            .clone()
            .sub(stroke[7 * i + 4].clone().lerp(stroke[7 * i + 6], 0.5))
            .normalize(),
          weight * 0.82,
        )
      if (gait && !shooting)
        pole.lerp(
          gait[7 * i + 5]
            .clone()
            .sub(gait[7 * i + 4].clone().lerp(gait[7 * i + 6], 0.5))
            .normalize(),
          stride * 0.78,
        )
      if (struck && reaction.elbow) {
        pole.z += s * 1.06 * reaction.elbow
        pole.y += 0.54 * reaction.elbow
      }
      wrists.push(wrist)
      solve(A, shoulder, wrist, pole, skinPose ? 0.266 : 0.296, skinPose ? 0.279 : 0.284)
    }
    if (!state.probe) skinPose?.(hipsQ, wrists)
  }
  // Sample the same solved joints as the skinned mesh at the physics tick.
  // Only nearby bolts and aiming rivals need this. No animation clock advances here.
  root.userData.hitZones = (p, time) => {
    root.userData.pose({ ...p, time, dt: 0, distance: 0, probe: true })
    const world = (point) => point.clone().add(actor.position).applyAxisAngle(up, p.yaw).add(p)
    const zones = []
    const add = (part, side, a, b, radius, aim = false) =>
      zones.push({ part, side, a: world(a), b: world(b), radius, aim })
    const neck = head.position.clone().applyQuaternion(body.quaternion).add(body.position)
    const crown = V(0, 0.17, -0.04)
      .applyQuaternion(head.quaternion)
      .applyQuaternion(body.quaternion)
      .add(neck)
    add('body', 0, body.position, body.position.clone().lerp(neck, 0.8), 0.168, true)
    add('head', 0, neck, crown, 0.111)
    for (let i = 0; i < 2; i++) {
      const L = legs[i],
        A = arms[i],
        s = signs[i]
      add('leg', s, L.a.position, L.b.position, 0.094)
      add('leg', s, L.b.position, L.foot.position, 0.068, true)
      add(
        'leg',
        s,
        L.foot.position,
        V(0, -0.03, -0.12).applyQuaternion(L.foot.quaternion).add(L.foot.position),
        0.066,
      )
      add('arm', s, A.a.position, A.b.position, 0.071)
      add('arm', s, A.b.position, A.hand.position, 0.058, true)
    }
    return zones
  }
  root.userData.pose({ address: true })
  return root
}

// Camera-space viewmodel. Keep the head just behind the ball's projected
// centre at address, then sweep through it at 32% of the swing.
export function makeHands(c = 0x00aa86) {
  const root = grp(),
    grip = grp(root),
    kit = grp(grip)
  const arms = signs.map((s) => {
    const part = new Part()
    part.profile(
      skin[0],
      [
        [0, 0.062],
        [0.12, 0.069],
        [0.29, 0.047],
        [0.366, 0.036],
        [0.41, 0.034],
      ],
      14,
    )
    part.pipe(black, [0, 0.316, 0], [0, 0.375, 0], 0.047, 0.042)
    part.pipe(c, [0, 0.346, 0], [0, 0.353, 0], 0.047)
    part.pipe(white, [0, 0.365, 0], [0, 0.37, 0], 0.044)
    return { forearm: part.bake(root), hand: glove(root, s, c, true) }
  })
  const rest = V(0.255, -0.313, -0.739)
  let last = 1,
    switching = 0,
    current = '',
    travel = 0
  root.userData.pose = (state) => {
    let {
      time = 0,
      dt = 0.016,
      speed = 0,
      drive = false,
      swing = -1,
      charge = 0,
      club = 0,
      gun = -1,
      fire = 0,
    } = state
    const shooting = gun >= 0,
      k = shooting ? 'g' + gun : 'c' + club
    if (drive || state.stun || state.celebrate) {
      grip.visible = false
      for (let a of arms) a.hand.visible = a.forearm.visible = false
      return
    }
    if (k !== current) {
      switching = current ? 0.22 : 0
      current = k
      hold(kit, gun, club)
      kit.children[0].castShadow = false
    }
    grip.visible = true
    switching = Math.max(0, switching - dt)
    travel = mix(travel, +(state.address === false && swing < 0 && !charge), 1 - Math.exp(-dt * 13))
    const jogging = sat(Math.abs(speed) / 5),
      bounce = Math.sin(time * 13) * 0.023 * jogging
    const drop = 0.258 * smooth(switching / 0.22)
    if (charge > 0) last = charge
    const a = phase(swing, charge, club === 13) * swingWeight(swing, last)
    if (shooting) {
      grip.position.set(0.214 + 0.011 * Math.sin(time * 2), -0.259 + bounce - drop, -0.404 + fire * 0.092)
      grip.rotation.set(fire * 0.198 - switching * 1.96, 0.112, 0.01)
    } else {
      const shaft = lengthOf(club)
      grip.position.copy(rest)
      grip.position.x -= 0.114 * Math.sin(a * 0.9)
      grip.position.y += 0.153 * (1 - Math.cos(a * 0.74)) + bounce - drop
      grip.position.z += 0.111 * Math.abs(a)
      // Project the ball into the camera rig, including zoom and vertical look.
      // Leave a small address gap and close it as the downswing reaches contact.
      const d = V(-0.202 - 0.058 * smooth(swing / 0.32), -0.231, -1)
      if (root.parent?.isCamera && state.address && state.b) {
        const cam = root.parent
        const target = cam.worldToLocal(V(state.b.x, state.b.y, state.b.z))
        if (target.z < -0.35) {
          const zoom = sat((56 - cam.fov) / 14)
          grip.position.y += zoom * 0.081
          grip.position.x -= zoom * 0.03
          target.multiplyScalar(-1.75 / target.z)
          d.x = T.MathUtils.clamp(target.x - 0.201 - 0.051 * smooth(swing / 0.32) + zoom * 0.03, -0.8, 0.55)
          d.y = T.MathUtils.clamp(target.y + 0.302 - zoom * 0.081, -0.75, 0.67)
        }
      }
      d.normalize()
      grip.quaternion.setFromUnitVectors(down, d)
      const plane = new T.Quaternion().setFromEuler(
        new T.Euler(0.51 * (1 - Math.cos(a)), a * 0.87, -a * 0.34, 'YXZ'),
      )
      grip.quaternion.premultiply(plane)
      const reaction = response(state)
      if (reaction) {
        grip.position.x -= reaction.sway * 0.74
        grip.position.y += reaction.lift * 0.63
        grip.rotateY(reaction.jerk * 0.88)
      }
      grip.position.lerp(V(0.291, -0.277 + bounce - drop, -0.546), travel)
      grip.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(2.15, 0, 0.084)), travel)
      grip.scale.set(1, mix(1.068 / shaft, 1, travel), 1)
    }
    if (shooting) grip.scale.setScalar(1)
    for (let i = 0; i < 2; i++) {
      const s = signs[i],
        { hand, forearm } = arms[i]
      hand.visible = forearm.visible = s > 0 || shooting || travel < 0.58
      if (!hand.visible) continue
      const target = shooting ? (s === 1 ? V() : V(0, 0.029, -0.189)) : V(0, -s * 0.053, 0)
      target.applyQuaternion(grip.quaternion).add(grip.position)
      hand.position.copy(target)
      hand.quaternion.copy(grip.quaternion)
      const wrist = V(s * 0.052, 0.016, 0.048)
        .applyQuaternion(grip.quaternion)
        .add(target)
      segment(forearm, V(s * 0.375, -0.373 + bounce, -0.139), wrist, 0.413)
    }
  }
  root.userData.pose({ address: true })
  root.traverse((o) => (o.castShadow = false))
  return root
}
