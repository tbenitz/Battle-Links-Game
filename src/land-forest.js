import * as T from 'three'
import { stream } from './land-course.js'
const { PI, cos, sin, max, sqrt } = Math

export function canvasMap(n, fn) {
  const c = document.createElement('canvas')
  c.width = c.height = n
  fn(c.getContext('2d'), n)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}

// Generate a separate, highly branched silhouette for each species. Every
// tree uses three intersecting alpha-cut canopies plus a solid tapering trunk.
function canopy(form, theme) {
  const random = stream(form + theme)
  const fall = theme === 6 || theme === 4
  return canvasMap(768, (ctx) => {
    ctx.scale(0.75, 0.75)
    const branch = (x, y, a, b, w, color) => {
      ctx.strokeStyle = color
      ctx.lineWidth = w
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(a, b)
      ctx.stroke()
    }
    branch(512, 1024, 511, 180, form === 'cactus' ? 100 : form === 'palm' ? 28 : 19, '#574133')
    if (form === 'cactus') {
      const ribs = ['#294733', '#45643e', '#78935b', '#839d57', '#9fb164']
      for (let i = 0; i < 3; i++) {
        const side = i % 2 ? -1 : 1,
          x = 512 + side * (i === 0 ? 317 : i === 1 ? 232 : 156)
        const y = [725, 558, 369][i],
          ht = [208, 330, 165][i]
        for (let j = 0; j < 5; j++) {
          ctx.strokeStyle = ribs[j]
          ctx.lineWidth = 56 - j * 9
          ctx.lineCap = 'round'
          const d = j * 8 - 14
          ctx.beginPath()
          ctx.moveTo(512, y - d)
          ctx.quadraticCurveTo(x + d, y - d, x + d, y - 136)
          ctx.lineTo(x + d, y - ht)
          ctx.stroke()
          branch(512 + d, 1024, 512 + d, 74, 92 - j * 18, ribs[j])
        }
      }
      for (let i = 0; i < 300; i++) {
        ctx.fillStyle = '#a8ae62'
        ctx.fillRect(464 + random() * 76, 58 + random() * 920, 5, 2)
      }
      return
    }
    if (form === 'palm') {
      for (let j = 0; j < 21; j++) {
        const theta = j * 2.4
        const span = 420 * cos(theta),
          curl = 110 + 140 * random(),
          droop = 105 + 130 * sin(theta)
        let lastX = 512,
          lastY = 210
        for (let k = 1; k < 60; k++) {
          const t = k / 60,
            x = 512 + span * t,
            y = 210 - curl * sin(PI * t) + t * droop
          const hue = 65 + random() * 25,
            light = 20 + random() * 22 + 9 * sin(theta)
          branch(lastX, lastY, x, y, 6, '#62602c')
          branch(
            x,
            y,
            x - 20 + random() * 70 + span * 0.15,
            y + 99 * sin(t * PI) * random() + 15,
            7,
            'hsl(' + hue + ',56%,' + light + '%)',
          )
          lastX = x
          lastY = y
        }
      }
      return
    }
    const pine = form === 'pine'
    for (let l = 0; l < (pine ? 56 : 65); l++) {
      const t = (l + 0.5) / (pine ? 56 : 65),
        depth = cos(l * 2.4)
      const b = (pine ? 885 : 700) * (1 - t) + 44
      const r = pine ? (1 - t) * 400 + 20 : 395 * sqrt(1 - (2 * t - 1) ** 2)
      const x = 512 + sin(l * 2.4) * r * (0.74 + 0.28 * random()),
        y = b * (pine ? 0.98 : 0.86) + 42
      const mid = 512 + (x - 512) * 0.53,
        midY = y + (pine ? -30 : 75) + random() * 50
      branch(512, Math.min(800, y + (pine ? -15 : 155)), mid, midY, 11 - 5 * t, '#403526')
      branch(mid, midY, x, y, 5, '#493b28')
      for (let j = 0; j < (pine ? 12 : 14); j++) {
        const a = random() * PI * 2,
          len = (pine ? 64 : 82) * random() * (pine ? 1 - t * 0.8 : 1)
        const cx = x + len * cos(a),
          cy = y + len * 0.76 * sin(a)
        branch(x, y, cx, cy, 2.4, '#43351e')
        const base = (pine ? 15 : 18) + depth * 5 + (random() - 0.5) * 12
        for (let k = 0; k < 58; k++) {
          const u = random() * PI * 2,
            rad = random() * (pine ? 43 : 53)
          const lx = cx + rad * sin(u),
            ly = cy + 0.72 * rad * cos(u)
          const L = base + t * 13 + (cy - ly) * 0.27 + random() * 13
          ctx.fillStyle =
            theme === 8 && ly < cy && k > 16
              ? 'hsl(204,18%,' + (65 + random() * 31) + '%)'
              : 'hsl(' +
                ((pine ? 110 : fall ? 38 : 83) + random() * 12) +
                ',' +
                (pine ? 25 : 48) +
                '%,' +
                max(8, L) +
                '%)'
          ctx.beginPath()
          ctx.ellipse(lx, ly, 4 + random() * 7, pine ? 6 : 4, random() * PI, 0, PI * 2)
          ctx.fill()
        }
      }
    }
  })
}

const m4 = new T.Matrix4(),
  q = new T.Quaternion(),
  pos = new T.Vector3(),
  sc = new T.Vector3(),
  rot = new T.Euler()
export function batch(group, geo, mat, items, shadow = false) {
  if (!items.length) {
    geo.dispose()
    mat.dispose()
    return
  }
  const mesh = new T.InstancedMesh(geo, mat, items.length)
  items.forEach(([x, y, z, sx, sy, sz, angle, color, rx = 0, rz = 0], i) => {
    m4.compose(pos.set(x, y, z), q.setFromEuler(rot.set(rx, angle, rz, 'YXZ')), sc.set(sx, sy, sz))
    mesh.setMatrixAt(i, m4)
    if (color !== undefined) mesh.setColorAt(i, new T.Color(color))
  })
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}

// Trunks keep the original branch forks. Foliage is projected from the same
// source mesh in three depth bands on two axes, with the trunk excluded.
const trunks = new Map()
export async function loadGrove(theme) {
  const speciesList = theme === 2 || theme === 3 ? ['stone'] : ['stone', 'elm', 'ash', 'fir']
  await Promise.all(
    speciesList.map(async (species) => {
      if (trunks.has(species)) return
      try {
        const file = await fetch(new URL('../assets/' + species + '.bin', import.meta.url))
        if (!file.ok) throw Error(file.status)
        const a = await file.arrayBuffer(),
          [n, m] = new Uint32Array(a, 0, 2)
        if (a.byteLength !== 8 + n * (species === 'stone' ? 24 : 12) + m * 6)
          throw Error('Invalid trunk data')
        trunks.set(species, a)
      } catch (err) {
        console.warn('Using reserve tree', err)
      }
    }),
  )
}
function treeGeometry(name) {
  const data = trunks.get(name),
    [n, m] = new Uint32Array(data, 0, 2)
  const trunk = new T.BufferGeometry(),
    crown = new T.BufferGeometry()
  trunk.setAttribute('position', new T.BufferAttribute(new Float32Array(data, 8, n * 3), 3))
  trunk.setIndex(new T.BufferAttribute(new Uint16Array(data, 8 + n * 12, m * 3), 1))
  trunk.computeVertexNormals()
  const pos = [],
    uv = [],
    idx = []
  for (let axis = 0; axis < 2; axis++)
    for (let j = 0; j < 3; j++) {
      const z = (j - 1) * 0.495,
        i = pos.length / 3
      for (let y = 0; y < 2; y++)
        for (let x = 0; x < 2; x++) {
          pos.push(...(axis ? [z, y, 1 - 2 * x] : [2 * x - 1, y, z]))
          uv.push((x + j) / 3, (y + 1 - axis) / 2)
        }
      idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
    }
  crown.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  crown.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  crown.setIndex(idx)
  crown.computeVertexNormals()
  const map = new T.TextureLoader().load(new URL('../assets/' + name + '.webp', import.meta.url).href)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 2
  return {
    trunk,
    crown,
    wood: new T.MeshLambertMaterial({ color: 0x655040, side: T.DoubleSide }),
    foliage: new T.MeshLambertMaterial({
      side: T.DoubleSide,
      map,
      alphaTest: 0.29,
      emissive: 0x1f270e,
      emissiveMap: map,
    }),
  }
}

export function forest(group, c, quality) {
  const random = stream(c.seed + ' forest'),
    theme = c.theme
  const speciesAssets = {},
    silhouettes = {},
    trees = new Map()
  function treeAt(x, z, h, r, form, solid = false) {
    // Group geometry geographically, so a view along one fairway doesn't
    // issue draws for trees on the opposite end of the course.
    const key = Math.floor(x / 225) + ',' + Math.floor(z / 220)
    if (!trees.has(key)) trees.set(key, { trunks: [], layered: {}, crowns: {}, rocks: [], shade: [] })
    const tile = trees.get(key)
    const y = c.height(x, z),
      a = random() * 3.14
    if (form === 'cactus' && !solid) h *= 0.44
    if (form === 'rock') {
      tile.rocks.push([
        x,
        y + 0.27 * h,
        z,
        r,
        h * 0.78,
        r * 0.85,
        a,
        theme === 2 ? 0xffaf81 : 0xfff7ed,
        0.12 * random(),
        0.22 * random(),
      ])

      return
    }
    const palm = form === 'palm',
      trunk = (palm ? 0.012 : 0.019) * h
    const hue = random()
    const color = new T.Color().setHSL(0.12 + hue * 0.13, 0.12 + random() * 0.1, 0.58 + random() * 0.28)
    if ((form === 'oak' || form === 'pine') && trunks.size) {
      const species = form === 'pine' ? 'fir' : hue > 0.74 ? 'ash' : 'elm'
      if (trunks.has(species)) {
        const tint = new T.Color().setHSL(0.17 + 0.1 * hue, 0.18 + 0.15 * hue, 0.81 + hue * 0.15)
        tint.multiplyScalar(species === 'elm' ? 1.97 : species === 'ash' ? 0.86 : 1.62)
        if (theme === 6 || theme === 4) tint.multiply(new T.Color(hue > 0.5 ? 0xffb674 : 0xff8455))
        if (theme === 8) tint.multiplyScalar(1.42)
        const list = (tile.layered[species] ??= { bark: [], leaves: [], fringe: [] })
        const width = r * (species === 'elm' ? 1.39 : species === 'ash' ? 1.42 : 1.14)
        const base = [x, y - 0.3, z, width, h + 0.32, width, a]
        if (solid) list.bark.push(base)
        else list.fringe.push([x, y + 0.29 * h - 0.35, z, h * 0.031, h * 0.63 + 0.65, h * 0.031, a])
        list.leaves.push([...base, tint])
        return
      }
    }
    if (solid) {
      tile.trunks.push([x, y + h * 0.35 - 0.23, z, trunk * 2.5, h * 0.7 + 0.65, trunk * 2.5, a, 0x625342])
    }
    tile.crowns[form] ||= []
    if (!silhouettes[form]) silhouettes[form] = canopy(form, theme)
    for (let i = 0; i < (solid && quality > 1 ? 3 : 2); i++) {
      const theta = a + (i * PI) / (solid && quality > 1 ? 3 : 2)
      tile.crowns[form].push([x, y + h * 0.5 - 0.42, z, 2.12 * r, h + 0.9, 1, theta, color])
    }
  }
  for (const ob of c.obstacles)
    if (ob.type !== 'building')
      treeAt(ob.x, ob.z, ob.h, ob.crown || ob.r, ob.form && ob.type === 'tree' ? ob.form : 'rock', true)
  for (const h of c.holes) {
    const f = theme === 2 ? 'cactus' : theme === 3 ? 'palm' : theme === 0 || theme === 5 ? 'oak' : 'pine'
    for (let i = 0; i < ([3, 4, 7, 9].includes(theme) ? 10 : 50); i++) {
      const z = (i % 2 ? h.tee.z - h.dir * 45 : h.pin.z + h.dir * 47) + random() * 23 - 12
      const x = h.tee.x + random() * 112 - 56,
        hgt = 9 + random() * 13
      treeAt(x, z, hgt, hgt * (f === 'oak' ? 0.42 : 0.25), f)
    }
    if (h.index === 0 || h.index === c.holes.length - 1) {
      for (let i = 0; i < 115; i++) {
        const x = h.tee.x + (h.index === 0 ? -1 : 1) * (62 + random() * 37),
          z = h.tee.z + h.dir * (random() * (h.length + 100) - 50)
        const ht = 10 + 18 * random()
        if (![3, 4, 7, 9].includes(theme)) treeAt(x, z, ht, ht * 0.32, f)
      }
    }
  }
  for (const tile of trees.values()) {
    batch(group, new T.CylinderGeometry(0.21, 0.5, 1, 7), new T.MeshStandardMaterial(), tile.trunks, true)
    if (tile.rocks.length) {
      const stone = trunks.get('stone')
      if (stone) {
        const [n, m] = new Uint32Array(stone, 0, 2),
          g = new T.BufferGeometry()
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(stone, 8, n * 3), 3))
        g.setIndex(new T.BufferAttribute(new Uint16Array(stone, 8 + 12 * n, m * 3), 1))
        g.setAttribute('color', new T.BufferAttribute(new Float32Array(stone.slice(8 + 12 * n + 6 * m)), 3))
        g.computeVertexNormals()
        batch(group, g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }), tile.rocks, true)
      } else batch(group, new T.DodecahedronGeometry(1, 0), new T.MeshStandardMaterial(), tile.rocks, true)
    }
    for (const [name, list] of Object.entries(tile.layered)) {
      const asset = (speciesAssets[name] ??= treeGeometry(name))
      if (list.bark.length) batch(group, asset.trunk, asset.wood, list.bark, true)
      if (list.fringe.length) batch(group, new T.CylinderGeometry(0.18, 0.53, 1, 6), asset.wood, list.fringe)
      batch(group, asset.crown, asset.foliage, list.leaves, quality > 0)
    }
    for (const [form, list] of Object.entries(tile.crowns)) {
      batch(
        group,
        new T.PlaneGeometry(),
        new T.MeshLambertMaterial({ side: T.DoubleSide, map: silhouettes[form], alphaTest: 0.35 }),
        list,
        true,
      )
    }
  }
}

export function architecture(group, c, quality) {
  const random = stream(c.seed + ' buildings'),
    theme = c.theme
  const boxes = [],
    poles = [],
    shrubs = [],
    buds = []
  const cream = theme === 6 ? 0x938665 : theme === 7 ? 0x988f7f : 0xfff3d7,
    trim = 0x49372d,
    glass = 0x264b59,
    tile = theme === 2 || theme === 3 ? 0xaf5034 : theme === 4 ? 0x646769 : 0x253842
  function box(x, y, z, w, h, d, color, yaw = 0, rx = 0, rz = 0) {
    boxes.push([x, y, z, w, h, d, yaw, color, rx, rz])
  }
  function wing(x, y, z, w, height, d) {
    box(x, y + height * 0.5 - 1, z, w, height + 2, d, cream)
    box(x, y + height - 0.1, z, w + 0.5, 0.32, d + 0.8, trim)
    box(x, y + height * 0.5, z, w + 0.4, 0.22, d + 0.5, trim)
    for (const sign of [-1, 1]) {
      const az = z + sign * (d * 0.5 + 0.08)
      for (let a = 0; a < 2; a++) {
        const level = y + height * (0.25 + 0.49 * a)
        for (let i = 0; i < Math.floor(w / 2); i++) {
          const ax = x - w * 0.5 + 1.1 + i * 2
          box(ax, level, az, 1.5, height * 0.36, 0.17, glass)
          box(ax, level, az + sign * 0.11, 0.08, height * 0.36, 0.05, cream)
          box(ax, level + 0.55, az + sign * 0.11, 1.6, 0.08, 0.05, cream)
        }
        box(x + sign * (w * 0.5 + 0.06), level, z, 0.13, height * 0.35, d - 0.65, glass)
      }
      for (let j = 0; j < d / 2; j++)
        box(x + sign * (w * 0.5 + 0.17), y + height * 0.5, z - d / 2 + j * 2, 0.25, height, 0.19, cream)
      box(
        x,
        y + height + d * 0.096,
        z + sign * (d * 0.25 + 0.19),
        w + 1.65,
        0.34,
        d * 0.56 + 1,
        tile,
        0,
        sign * 0.355,
      )
      box(x, y + height - 1.76, z + sign * (d * 0.5 + 0.97), w + 0.7, 0.094, 2.49, trim)
      for (let i = 0; i <= w / 3; i++) {
        const px = x - w * 0.5 + 3 * i
        poles.push([
          px,
          y + height * 0.5 - 0.8,
          z + sign * (d * 0.5 + 1.8),
          0.26,
          height - 1.6,
          0.26,
          0,
          cream,
        ])
      }
      box(x, y - 0.21, z + sign * (d * 0.5 + 1), w + 0.34, 0.4, 2.48, cream)
    }
    box(x, y + height + 1.12, z, w + 0.8, 0.29, 0.3, trim)
  }
  for (const o of c.obstacles)
    if (o.type === 'building') {
      const { x, z } = o,
        y = c.height(x, z)
      wing(x, y, z, 13, 7.5, 10)
      for (const sign of [-1, 1]) {
        wing(x + sign * 10, y, z, 7.2, 5.9, 8)
        box(x + sign * 5, y + 8.3, z, 1, 2.5, 1, cream)
        box(x + sign * 5, y + 9.53, z, 1.29, 0.32, 1.29, tile)
      }
    }
  for (const h of c.holes) {
    const { x, z } = h.tee
    // Tee markers, yardage board and slatted course bench.
    for (const side of [-1, 1]) {
      box(x + side * 4.4, h.teeY + 0.085, z, 0.38, 0.17, 0.28, 0x0c3d59)
      box(x + side * 4.4, h.teeY + 0.175, z, 0.35, 0.016, 0.27, 0xffffff)
      box(x + side * 4.4, h.teeY + 0.185, z, 0.14, 0.012, 0.16, 0xfe4644)
    }
    const sx = x + h.sign * 9.9,
      sz = z + h.dir * 3.7,
      sy = c.height(sx, sz)
    for (const side of [-1, 1]) box(sx + 0.7 * side, sy + 0.7, sz, 0.12, 1.73, 0.12, trim)
    box(sx, sy + 1.1, sz, 1.8, 1.08, 0.15, trim)
    const map = canvasMap(256, (ctx, n) => {
      ctx.fillStyle = '#123732'
      ctx.fillRect(0, 0, n, n)
      ctx.strokeStyle = '#ddc48c'
      ctx.lineWidth = 5
      ctx.strokeRect(6, 6, n - 12, n - 12)
      ctx.fillStyle = 'white'
      ctx.textAlign = 'center'
      ctx.font = 'bold 100px sans-serif'
      ctx.fillText(String(h.index + 1).padStart(2, '0'), 128, 125)
      ctx.fillStyle = '#d6e19c'
      ctx.font = 'bold 37px sans-serif'
      ctx.fillText('PAR ' + h.par, 128, 176)
      ctx.font = '30px sans-serif'
      ctx.fillText(h.length + ' m', 128, 219)
    })
    const board = new T.Mesh(new T.PlaneGeometry(1.72, 0.98), new T.MeshBasicMaterial({ map }))
    board.position.set(sx, sy + 1.1, sz - h.dir * 0.081)
    board.rotation.y = h.dir === 1 ? PI : 0
    group.add(board)
    const bx = x + 13 * h.sign,
      bz = z - h.dir * 4.9,
      by = c.height(bx, bz)
    for (let i = 0; i < 5; i++) {
      box(bx, by + 0.53, bz - 0.24 + i * 0.125, 2.6, 0.075, 0.1, 0xad6942)
      box(bx, by + 0.66 + i * 0.11, bz + h.dir * 0.29, 2.6, 0.087, 0.07, 0x935332)
    }
    for (const side of [-1, 1]) box(bx + side * 1.05, by + 0.2, bz, 0.11, 0.65, 0.5, trim)
    const p = h.pond
    for (let i = 0; i < 28; i++) {
      const a = p.z - p.rz * 1.082 + (p.rz * 2.164 * i) / 28,
        b = a + (p.rz * 2.164) / 28,
        mid = (a + b) / 2
      const px = h.path(mid),
        py = p.y + 1.12 - 0.54 * ((mid - p.z) / p.rz) ** 2
      const yaw = Math.atan((h.path(b) - h.path(a)) / (b - a)),
        len = (b - a) / cos(yaw)
      box(px, py - 0.112, mid, 4.51, 0.28, len + 0.15, i % 2 ? 0xc6986e : 0xb98d67, yaw)
      for (const sign of [-1, 1]) {
        for (const v of [0.22, 0.89]) box(px + 2.13 * sign, py + v, mid, 0.11, 0.15, len + 0.13, trim, yaw)
        if (i % 2 === 0) box(px + 2.13 * sign, py + 0.31, mid, 0.17, 1.43, 0.17, trim)
      }
    }
    for (let i = 0; i < (theme === 2 || theme === 8 ? 4 : 27); i++) {
      const x1 = x - h.sign * (11 + random() * 8),
        z1 = z + h.dir * (8 + random() * 11)
      const size = 0.3 + random() * 0.8,
        y = c.height(x1, z1)
      shrubs.push([x1, y, z1, size, 0.78 * size, size, random() * 3, i % 2 ? 0x417123 : 0x628326])
      if (theme === 0 || theme === 3)
        for (let j = 0; j < 5; j++)
          buds.push([
            x1 + random() * 0.7 - 0.35,
            y + 0.67 * size,
            z1 + random() * 0.7 - 0.35,
            0.088,
            0.076,
            0.085,
            random() * 3,
            [0xff617a, 0xffeed5, 0xf78955][i % 3],
          ])
    }
    if (theme === 4)
      for (let i = 0; i < 65; i++) {
        const x1 = x + 42,
          z1 = z + h.dir * 2 * i
        box(x1, c.height(x1, z1) + 0.35, z1, 0.68, 1 + random() * 0.18, 2.2, 0x807969)
      }
  }
  const siding = canvasMap(256, (ctx, n) => {
    ctx.fillStyle = '#f1f2ec'
    ctx.fillRect(0, 0, n, n)
    for (let i = 0; i < 32; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#d0d0d0'
      ctx.fillRect(0, i * 8, n, 1)
    }
    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = random() > 0.5 ? '#fff3' : '#0001'
      ctx.fillRect(random() * n, random() * n, random() * 5, 1)
    }
  })
  batch(group, new T.BoxGeometry(), new T.MeshStandardMaterial({ map: siding }), boxes, true)
  batch(group, new T.CylinderGeometry(0.45, 0.5, 1, 8), new T.MeshStandardMaterial(), poles, true)
  const scrub = new T.IcosahedronGeometry(1, 2)
  const v = scrub.attributes.position,
    colors = []
  for (let j = 0; j < v.count; j++) {
    const r = 0.94 + 0.09 * sin(32 * v.getY(j) + 74 * v.getX(j) + 94 * v.getZ(j))
    v.setXYZ(j, v.getX(j) * r, v.getY(j) * r, v.getZ(j) * r)
    const b = 0.5 + random() * 0.58
    colors.push(b, b, b)
  }
  scrub.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  batch(group, scrub, new T.MeshLambertMaterial({ vertexColors: true }), shrubs, true)
  batch(group, new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial(), buds)
}
