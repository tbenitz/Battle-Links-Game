// MakeHuman HM08, fitted shirt, trousers and shoes. See assets/land-credits.md.
// The same indexed mesh and clip buffers serve the entire field.
import * as T from 'three'
import { V } from './modelMesh.js'
const src = (name) => new URL('../assets/' + name, import.meta.url)
let meshData, motion, loading
export async function prepareTour() {
  if (!loading)
    loading = Promise.all(
      ['tour.bin', 'tour-motion.bin'].map(async (name) => {
        const r = await fetch(src(name))
        if (!r.ok) throw Error(name + ' ' + r.status)
        return r.arrayBuffer()
      }),
    )
      .then(([a, b]) => {
        const data = new DataView(a),
          n = data.getUint32(0, true),
          count = data.getUint32(4, true)
        if (a.byteLength !== 8 + n * 14 + count * 2 || b.byteLength !== 174 * 42 * 2)
          throw Error('Invalid player data')
        const geometry = new T.BufferGeometry(),
          xyz = [],
          uv = [],
          joints = [],
          weights = [],
          parts = []
        for (let i = 0; i < n; i++) {
          let j = 8 + 14 * i
          for (let k = 0; k < 6; k += 2) xyz.push(data.getInt16(j + k, true) / 15000)
          uv.push(data.getUint16(j + 6, true) / 65535, data.getUint16(j + 8, true) / 65535)
          joints.push(data.getUint8(j + 10), data.getUint8(j + 11), 0, 0)
          const t = data.getUint8(j + 12) / 255
          weights.push(1 - t, t, 0, 0)
          parts.push(data.getUint8(j + 13))
        }
        geometry.setIndex(new T.BufferAttribute(new Uint16Array(a, 8 + n * 14, count), 1))
        geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
        geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
        geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
        geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
        geometry.computeVertexNormals()
        const maps = ['light', 'dark'].map((t) => {
          const map = new T.TextureLoader().load(src('tour-' + t + '.webp').href)
          map.flipY = false
          map.colorSpace = T.SRGBColorSpace
          map.anisotropy = 4
          return new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.84, side: T.DoubleSide })
        })
        meshData = { geometry, parts, maps }
        motion = new Int16Array(b)
      })
      .catch((err) => {
        loading = null
        console.warn('Using reserve golfers', err)
      })
  return loading
}
// CMU 63_01, 35_01 and 35_17. Positions relative to address or the stride
// center, in mm. Contact at original frame 327 maps to swing phase .32.
function sample(offset, frames, u) {
  const f = T.MathUtils.clamp(u, 0, 1) * (frames - 1),
    i = Math.floor(f)
  const a = (offset + i) * 42,
    b = (offset + Math.min(frames - 1, i + 1)) * 42
  const coord = (j) => T.MathUtils.lerp(motion[a + j], motion[b + j], f - i) * 0.001
  return Array.from({ length: 14 }, (_, k) => V(coord(3 * k), coord(3 * k + 1), coord(3 * k + 2)))
}
export function swingCapture(swing, charge, last) {
  if (!motion) return null
  const at = 132 + 120 * Math.min(1, charge)
  const frame =
    swing < 0
      ? at
      : swing < 0.32
        ? T.MathUtils.lerp(132 + 120 * last, 327, swing / 0.32)
        : 327 + 93 * Math.min(1, (swing - 0.32) / 0.46)
  return sample(0, 97, (frame - 132) / 288)
}
export function strideCapture(u, speed) {
  if (!motion) return null
  const a = sample(97, 46, u),
    b = sample(143, 31, u)
  const t = T.MathUtils.clamp((speed - 1.85) / 2, 0, 1)
  return a.map((v, i) => v.lerp(b[i], t))
}
export function dress(actor, c, index, body, head, legs, arms) {
  if (!meshData) return null
  const { geometry, parts, maps } = meshData
  const g = new T.BufferGeometry()
  for (const [k, a] of Object.entries(geometry.attributes)) g.setAttribute(k, a)
  g.setIndex(geometry.index)
  const dark = [1, 3, 5].includes(index % 7)
  const tints = [
    new T.Color([0xffffff, 0xffe9d2, 0xffe0c3, 0xdbb8a0][index % 4]),
    new T.Color(c).multiplyScalar(1.23),
    new T.Color([0x4a5869, 0xddd5c2, 0x323c52, 0xb1b8bc][index % 4]).multiplyScalar(1.9),
    new T.Color(0xffffff),
  ]
  const colors = new Float32Array(parts.length * 3)
  parts.forEach((k, i) => tints[k].toArray(colors, i * 3))
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  const mesh = new T.SkinnedMesh(g, maps[+dark])
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  const bones = Array.from({ length: 13 }, () => new T.Bone())
  actor.add(mesh, ...bones)
  mesh.bind(new T.Skeleton(bones), new T.Matrix4())
  // Transform each weighted region from model space to an independently
  // solved joint. A parent rotation keeps the elbow seam on the inside.
  function bind(i, origin, target, rot) {
    const bone = bones[i]
    bone.quaternion.copy(rot)
    bone.position.copy(target).sub(origin.clone().applyQuaternion(rot))
  }
  function link(i, origin, rest, start, end, parent) {
    const axis = rest.clone().sub(origin).normalize().applyQuaternion(parent)
    const q = new T.Quaternion().setFromUnitVectors(axis, end.clone().sub(start).normalize()).multiply(parent)
    bind(i, origin, start, q)
    return q
  }
  return (hips, targets) => {
    const waist = body.position
    bind(0, V(0, 0.978, -0.006), waist, hips)
    bind(1, V(0, 0.978, -0.006), waist, body.quaternion)
    bind(
      2,
      V(0, 1.558, -0.014),
      head.position.clone().applyQuaternion(body.quaternion).add(waist),
      body.quaternion.clone().multiply(head.quaternion),
    )
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        j = 3 + 5 * i,
        L = legs[i],
        A = arms[i]
      const knee = V(0.157 * s, 0.541, -0.03),
        ankle = V(0.204 * s, 0.091, -0.018),
        elbow = V(0.365 * s, 1.254, -0.018)
      const thigh = link(j, V(0.113 * s, 0.973, 0.005), knee, L.a.position, L.b.position, hips)
      link(j + 1, knee, ankle, L.b.position, L.foot.position, thigh)
      bind(j + 2, ankle, L.foot.position, L.foot.quaternion)
      const arm = link(j + 3, V(s * 0.193, 1.45, -0.021), elbow, A.a.position, A.b.position, body.quaternion)
      link(j + 4, elbow, V(s * 0.503, 1.122, -0.215), A.b.position, targets[i], arm)
    }
  }
}
export const hasTour = () => !!meshData
