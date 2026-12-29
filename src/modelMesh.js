// A single indexed, vertex-tinted mesh per moving part. Reuse standard materials
// across all athletes and carts to keep shader compilation and draw calls down.
import * as T from 'three'
export const V = (...v) => new T.Vector3(...v),
  pi = Math.PI,
  half = pi / 2
export const black = 0x18222b,
  rubber = 0x22272b,
  leather = 0x392d30,
  steel = 0x96a5b1,
  white = 0xf6f7ee,
  ivory = 0xefdfba,
  gold = 0xebad56,
  red = 0xff4534,
  cyan = 0x27eefb
export const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
  enamel = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.29, metalness: 0.18 }),
  satin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.24 }),
  glass = new T.MeshStandardMaterial({
    color: 0xb4d4e6,
    transparent: true,
    opacity: 0.19,
    roughness: 0.12,
    depthWrite: false,
    side: T.DoubleSide,
  })
const cache = new Map()
function shared(k, builder) {
  if (!cache.has(k)) cache.set(k, builder())
  return cache.get(k)
}
const up = V(0, 1, 0),
  unit = V(1, 1, 1),
  p = V(),
  n = V()
export function grp(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent?.add(g)
  g.position.set(x, y, z)
  return g
}
export function geo(pos, idx) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
// Closed stacked elliptical cross sections [height, radius X, radius Z, center Z, center X].
function rings(rows, N) {
  let pos = [],
    idx = []
  for (let i = 0; i < rows.length; i++) {
    let [y, xr, zr = xr, z = 0, x = 0] = rows[i]
    for (let j = 0; j < N; j++) {
      const a = (j * pi * 2) / N,
        k = i * N + j,
        l = i * N + ((j + 1) % N)
      pos.push(x + xr * Math.sin(a), y, z + zr * Math.cos(a))
      if (i) idx.push(k - N, l - N, k, k, l - N, l)
    }
  }
  const e = (rows.length - 1) * N
  for (let i = 1; i < N - 1; i++) idx.push(0, i + 1, i, e, e + i, e + i + 1)
  return geo(pos, idx)
}
export class Part {
  constructor() {
    this.pos = []
    this.nor = []
    this.rgb = []
    this.idx = []
  }
  add(c, g, at = [0, 0, 0], size = [1, 1, 1], rot = [0, 0, 0]) {
    const q = rot.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(...rot))
    const m = new T.Matrix4().compose(V(...at), q, V(...size)),
      norm = new T.Matrix3().getNormalMatrix(m)
    const base = this.pos.length / 3,
      tint = new T.Color(c)
    const A = g.attributes
    for (let i = 0; i < A.position.count; i++) {
      p.fromBufferAttribute(A.position, i).applyMatrix4(m)
      n.fromBufferAttribute(A.normal, i).applyNormalMatrix(norm)
      this.pos.push(p.x, p.y, p.z)
      this.nor.push(n.x, n.y, n.z)
      const value = 1 - 0.21 * Math.max(0, -n.y)
      this.rgb.push(tint.r * value, tint.g * value, tint.b * value)
    }
    if (g.index) {
      for (const i of g.index.array) this.idx.push(base + i)
    } else for (let i = 0; i < A.position.count; i++) this.idx.push(base + i)
    return this
  }
  box(c, at, size, rot) {
    return this.add(
      c,
      shared('b', () => new T.BoxGeometry()),
      at,
      size,
      rot,
    )
  }
  oval(c, at, size, rot, N = 10) {
    return this.add(
      c,
      shared('o' + N, () => new T.SphereGeometry(1, N, Math.max(4, (N * 0.6) | 0))),
      at,
      size,
      rot,
    )
  }
  loop(c, at, r, t, rot, N = 20) {
    return this.add(
      c,
      shared('l' + [r, t, N], () => new T.TorusGeometry(r, t, 6, N)),
      at,
      undefined,
      rot,
    )
  }
  pipe(c, a, b, r, s = r, N = 10) {
    const A = V(...a),
      B = V(...b),
      v = B.clone().sub(A),
      len = v.length()
    const q = new T.Quaternion().setFromUnitVectors(up, v.normalize())
    return this.add(
      c,
      shared('p' + [r, s, N], () => new T.CylinderGeometry(s, r, 1, N)),
      A.lerp(B, 0.5).toArray(),
      [1, len, 1],
      q,
    )
  }
  profile(c, rows, N = 12, at, rot) {
    return this.add(c, rings(rows, N), at, undefined, rot)
  }
  bake(parent, material = cloth) {
    const g = new T.BufferGeometry()
    for (const [name, values] of [
      ['position', this.pos],
      ['normal', this.nor],
      ['color', this.rgb],
    ]) {
      g.setAttribute(name, new T.Float32BufferAttribute(values, 3))
    }
    g.setIndex(this.idx)
    const o = new T.Mesh(g, material)
    o.castShadow = o.receiveShadow = true
    parent?.add(o)
    return o
  }
}
