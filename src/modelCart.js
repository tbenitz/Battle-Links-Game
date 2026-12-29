import * as T from 'three'
import panel from '../assets/model-shell.js'
import {
  Part,
  grp,
  geo,
  enamel,
  satin,
  glass,
  black,
  rubber,
  steel,
  white,
  ivory,
  gold,
  red,
  cyan,
  pi,
  half,
} from './modelMesh.js'
const shells = {}
// Creased BOB panels. Average normals on rounded corners but keep sharp panel edges.
for (const [name, [v, t]] of Object.entries(panel)) {
  const g = geo(
    v.map((x) => x * 0.0001),
    t,
  ).toNonIndexed()
  g.computeVertexNormals()
  const norm = g.getAttribute('normal'),
    ns = t.map((_, i) => new T.Vector3().fromBufferAttribute(norm, i)),
    neighbors = []
  for (let i = 0; i < t.length; i++) (neighbors[t[i]] ??= []).push(ns[i])
  for (let i = 0; i < t.length; i++) {
    const n = new T.Vector3()
    for (const u of neighbors[t[i]]) if (ns[i].dot(u) > 0.68) n.add(u)
    n.normalize()
    norm.setXYZ(i, n.x, n.y, n.z)
  }
  shells[name] = g
}
export function bag(b, c, at, S = 1) {
  const [X, Y, Z] = at,
    pt = (x, y, z) => [X + x * S, Y + y * S, Z + z * S]
  b.pipe(black, pt(0, 0, 0), pt(0, 0.88, 0), 0.105 * S, 0.114 * S, 14)
  b.pipe(c, pt(0, 0.12, 0), pt(0, 0.71, 0), 0.113 * S, 0.12 * S, 14)
  b.oval(black, pt(0, 0.39, 0.079), [0.108 * S, 0.308 * S, 0.078 * S])
  for (const y of [0.05, 0.13, 0.65, 0.7, 0.84])
    b.pipe(y === 0.65 ? white : black, pt(0, y, 0), pt(0, y + 0.025, 0), 0.125 * S, 0.125 * S, 12)
  for (let i = 0; i < 6; i++) {
    const x = Math.sin(i * 1.05),
      z = Math.cos(i * 1.05),
      h = 1.035 + i * 0.033,
      p = pt(0.109 * x, h, 0.109 * z)
    b.pipe(steel, pt(0.078 * x, 0.84, 0.078 * z), p, 0.007 * S)
    b.oval(i > 3 ? black : steel, p, [0.028 * S, 0.024 * S, 0.056 * S], [0, i * 1.05, 0], 8)
  }
}
function tyre(parent, heavy, trim) {
  const b = new Part()
  b.profile(
    0x15191d,
    [
      [-0.101, 0.132],
      [-0.097, 0.222],
      [-0.074, 0.25],
      [0.073, 0.25],
      [0.097, 0.224],
      [0.101, 0.132],
    ],
    24,
    undefined,
    [0, 0, half],
  )
  b.pipe(black, [0.097, 0, 0], [0.105, 0, 0], 0.145, 0.145, 20)
  b.loop(steel, [0.105, 0, 0], 0.133, 0.008, [0, half, 0], 24)
  b.loop(rubber, [0.1, 0, 0], 0.182, 0.005, [0, half, 0], 24)
  b.pipe(trim, [0.102, 0, 0], [0.124, 0, 0], 0.042, 0.04)
  for (let i = 0; i < 24; i++) {
    let a = (pi * i) / 12,
      y = Math.cos(a),
      z = Math.sin(a)
    b.box(
      rubber,
      [0, 0.247 * y, 0.247 * z],
      [0.159, heavy ? 0.023 : 0.009, 0.038],
      [a, 0.15 * (i % 2 ? 1 : -1), 0],
    )
    if (i % 4 === 0) {
      b.box(steel, [0.113, 0.078 * y, 0.078 * z], [0.017, 0.115, 0.021], [a + 0.13, 0, 0])
      b.oval(white, [0.125, 0.052 * y, 0.052 * z], [0.007, 0.008, 0.008], undefined, 6)
    }
  }
  return b.bake(parent, satin)
}
export function makeCart(type = 0, c = 0x26bca9) {
  const root = grp(),
    near = grp(root),
    shell = grp(near),
    b = new Part()
  const long = type === 1,
    utility = type === 4,
    battle = type === 5,
    heavy = type === 2 || battle,
    sport = type === 3,
    ev = type === 6,
    luxe = type === 7
  const seat = luxe ? 0x9d5837 : ev || heavy || sport ? 0x26333e : ivory
  const trim = luxe ? gold : ev ? cyan : sport ? red : heavy ? 0xffb037 : steel
  const paint = luxe ? 0x141822 : c
  const roof = ev || luxe || heavy || sport ? black : white
  const rise = heavy ? 0.067 : 0
  b.add(paint, shells.nose).add(paint, shells.stern)
  b.add(roof, shells.roof, long ? [0, 0, 0.2] : undefined, long ? [1, 1, 1.22] : undefined)
  b.add(seat, shells.seat).add(seat, shells.back)
  b.add(black, shells.chin).add(black, shells.bumper)
  b.box(rubber, [0, 0.253, 0], [1.144, 0.083, 0.929])
  b.box(black, [0, 0.211, 0], [0.58, 0.082, 2.032])
  b.box(black, [0, 0.713, -0.523], [1.105, 0.201, 0.134], [-0.22, 0, 0])
  // Instrument panel, footwell ribs, parking brake, steering column.
  b.box(rubber, [0, 0.765, -0.429], [0.214, 0.128, 0.026])
  b.box(cyan, [0, 0.771, -0.408], [0.172, 0.076, 0.01])
  for (let i = -7; i <= 7; i++) b.box(0x454b4d, [i * 0.071, 0.296, -0.218], [0.022, 0.009, 0.44])
  for (let i = 0; i < 2; i++)
    b.box(steel, [-0.212 - 0.144 * i, 0.342, -0.391], [0.084, 0.127, 0.03], [-0.38, 0, 0])
  b.pipe(black, [-0.285, 0.717, -0.519], [-0.285, 0.973, -0.299], 0.038, 0.023)
  const steering = grp(shell, -0.285, 0.974, -0.299),
    wheel = new Part()
  steering.rotation.x = -0.79
  wheel.loop(rubber, [0, 0, 0], 0.16, 0.015)
  wheel.pipe(trim, [0, 0, -0.022], [0, 0, 0.022], 0.044)
  for (let j = 0; j < 3; j++)
    wheel.pipe(
      black,
      [0, 0, 0],
      [0.16 * Math.cos(j * 2.094 + 0.52), 0.16 * Math.sin(j * 2.094 + 0.52), 0],
      0.016,
      0.011,
    )
  const tiller = wheel.bake(steering, satin)
  b.box(black, [0, 0.537, -1.143], [0.487, 0.118, 0.021], [-0.17, 0, 0])
  for (let i = 0; i < 4; i++) b.box(trim, [0, 0.493 + i * 0.027, -1.16 + i * 0.004], [0.461, 0.006, 0.006])
  b.oval(trim, [0, 0.651, -1.098], [0.064, 0.031, 0.016])
  for (let s of [-1, 1]) {
    const xf = s * 0.546
    b.pipe(black, [xf, 0.695, -0.658], [xf, 1.753, -0.45], 0.025)
    b.pipe(black, [xf, 0.672, 0.552], [xf, 1.762, 0.552], 0.029)
    b.pipe(trim, [s * 0.559, 0.287, 0.082], [s * 0.559, 0.287, -0.443], 0.018)
    b.pipe(black, [xf, 0.678, 0.272], [xf, 0.885, 0.263], 0.02)
    b.pipe(black, [xf, 0.885, 0.263], [xf, 0.877, -0.046], 0.02)
    b.pipe(black, [xf, 0.877, -0.046], [xf, 0.668, -0.021], 0.02)
    b.box(rubber, [xf, 0.895, 0.111], [0.072, 0.04, 0.346])
    b.box(black, [s * 0.62, 1.289, -0.545], [0.18, 0.103, 0.06], [0, -s * 0.36, 0])
    b.box(steel, [s * 0.62, 1.289, -0.545], [0.158, 0.08, 0.073], [0, -s * 0.36, 0])
    b.oval(black, [s * 0.411, 0.581, -1.105], [0.148, 0.067, 0.029], [0, -s * 0.13, -s * 0.09])
    b.oval(ev ? cyan : 0xfff9db, [s * 0.409, 0.59, -1.124], [0.121, 0.038, 0.024], [0, -s * 0.13, -s * 0.09])
    b.oval(red, [s * 0.439, 0.558, 1.089], [0.094, 0.061, 0.03])
    for (let i = 0; i < 4; i++)
      b.box(black, [s * 0.596, 0.547, 0.119 + i * 0.042], [0.018, 0.096, 0.017], [0.21, 0, 0])
    for (let j = 1; j < 6; j++) {
      b.pipe(luxe ? gold : seat, [s * j * 0.086, 0.78, -0.2], [s * j * 0.086, 0.78, 0.022], 0.004)
      b.pipe(luxe ? gold : seat, [s * j * 0.086, 0.846, 0.3], [s * j * 0.086, 1.139, 0.347], 0.004)
    }
    if (heavy) {
      b.pipe(black, [s * 0.29, 0.329, -1.22], [s * 0.29, 0.607, -1.216], 0.028)
      b.pipe(black, [s * 0.46, 0.292, -0.49], [s * 0.46, 0.27, 0.49], 0.048)
      b.box(trim, [s * 0.575, 0.283, -0.037], [0.107, 0.047, 0.862])
    }
    if (sport || ev)
      for (let i = 0; i < 3; i++)
        b.box(trim, [s * 0.598, 0.58, 0.394 + 0.062 * i], [0.01, 0.134, 0.03], [0.31, 0, 0])
  }
  if (long) {
    b.add(seat, shells.seat, [0, 0, 0.996]).add(seat, shells.back, [0, 0, 0.913])
    b.box(black, [0, 0.247, 1.274], [1.136, 0.094, 0.506])
    for (const x of [-0.534, 0.534]) b.pipe(black, [x, 0.685, 0.975], [x, 1.743, 1.07], 0.024)
  } else if (utility || battle) {
    b.box(black, [0, 0.742, 0.882], [1.197, 0.086, 0.767])
    for (let i = 0; i < 3; i++)
      b.box(i === 2 ? trim : rubber, [0, 0.811 + i * 0.079, 1.234], [1.193, 0.073, 0.047])
    for (let s of [-1, 1]) b.box(black, [s * 0.565, 0.898, 0.853], [0.078, 0.273, 0.759])
  } else {
    b.box(black, [0, 0.53, 1.234], [0.92, 0.068, 0.312])
    bag(b, c, [-0.255, 0.56, 1.244], 0.91)
    bag(b, white, [0.225, 0.56, 1.244], 0.91)
    b.pipe(steel, [-0.45, 0.89, 1.136], [0.45, 0.89, 1.136], 0.021)
    for (const x of [-0.45, 0.45]) b.pipe(steel, [x, 0.486, 0.959], [x, 0.89, 1.136], 0.025)
  }
  if (heavy) {
    b.pipe(black, [-0.55, 0.568, -1.204], [0.55, 0.568, -1.204], 0.023)
    b.box(black, [0, 1.837, -0.721], [0.865, 0.079, 0.123])
    for (let i = -4; i <= 4; i++)
      b.box(battle && i % 2 ? red : 0xfff8d1, [i * 0.09, 1.837, -0.788], [0.071, 0.052, 0.021])
  }
  if (battle)
    for (const s of [-1, 1]) {
      b.pipe(black, [s * 0.406, 1.152, 0.927], [s * 0.406, 1.152, 0.301], 0.103, 0.072)
      b.pipe(trim, [s * 0.406, 1.152, 0.417], [s * 0.406, 1.152, 0.283], 0.089, 0.092)
      b.pipe(cyan, [s * 0.406, 1.152, 0.304], [s * 0.406, 1.152, 0.263], 0.054)
    }
  b.bake(shell, enamel)
  const windshield = new T.Mesh(new T.PlaneGeometry(1.057, 0.883), glass)
  shell.add(windshield)
  windshield.rotation.x = 0.194
  windshield.position.set(0, 1.227, -0.554)
  const wheels = []
  for (let x of [-1, 1])
    for (let z of [-0.74, 0.77]) {
      const hub = grp(near, x * 0.505, 0.255, z)
      const mesh = wheels.length ? wheels[0].mesh.clone() : tyre(hub, heavy, trim)
      hub.add(mesh)
      wheels.push({ hub, mesh, x, z })
    }
  shell.position.y = rise
  // At distance keep the original BOB silhouette and combine trim, panels
  // and tyres into one draw, omitting hidden cabin detail and moving parts.
  const farBody = new Part()
  farBody.add(paint, shells.nose).add(paint, shells.stern)
  farBody.add(roof, shells.roof, long ? [0, 0, 0.2] : undefined, long ? [1, 1, 1.22] : undefined)
  farBody.box(seat, [0, 0.9, 0.336], [1.134, 0.46, 0.156]).box(black, [0, 0.252, 0], [1.15, 0.104, 1.097])
  for (let s of [-1, 1]) {
    farBody.pipe(black, [s * 0.546, 0.71, -0.68], [s * 0.546, 1.743, -0.45], 0.033, 0.033, 5)
    farBody.pipe(black, [s * 0.546, 0.68, 0.556], [s * 0.546, 1.743, 0.556], 0.035, 0.035, 5)
    for (let z of [-0.74, 0.77]) {
      farBody.pipe(black, [s * 0.392, 0.255, z], [s * 0.611, 0.255, z], 0.255, 0.255, 8)
      farBody.pipe(steel, [s * 0.61, 0.255, z], [s * 0.625, 0.255, z], 0.139, 0.139, 8)
    }
    if (!long) farBody.pipe(black, [s * 0.271, 0.461, 1.183], [s * 0.271, 1.414, 1.183], 0.127, 0.131, 6)
    farBody.box(white, [s * 0.4, 0.592, -1.117], [0.217, 0.072, 0.045])
  }
  const far = farBody.bake(root, enamel)
  far.castShadow = far.visible = false
  let angle = 0
  root.userData.pose = ({ dt = 0, time = 0, speed = 0, steer = 0, distance = 0 }) => {
    far.visible = distance > (far.visible ? 37 : 42)
    near.visible = !far.visible
    if (far.visible) return
    angle = (angle - (speed * dt) / 0.255) % (2 * pi)
    for (const { mesh, hub, x, z } of wheels) {
      hub.rotation.y = (x === -1 ? pi : 0) + (z < 0 ? -steer * 0.39 : 0)
      mesh.rotation.x = angle * x
    }
    tiller.rotation.z = -steer * 1.62
    const moving = Math.min(Math.abs(speed) / 14, 1)
    shell.position.y = rise + Math.sin(time * 17) * 0.009 * moving
    shell.rotation.z = steer * 0.056 * moving
    shell.rotation.x = Math.cos(time * 14) * 0.006 * moving
  }
  return root
}
