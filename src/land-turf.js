import * as T from 'three'
import { stream, smooth, WIDTH } from './land-course.js'

const { abs, sin, cos, max, min, round, PI, floor, sqrt } = Math
// Photogrammetric sod detail. Terrain vertex colours supply the cut,
// moisture, shadow and grass species without a separate material per tile.
function turfMaps(quality) {
  function tile(file) {
    const map = new T.TextureLoader().load(new URL('../assets/' + file + '.webp', import.meta.url).href)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = quality > 1 ? 8 : 4
    return map
  }
  return { map: tile('sod'), normal: quality ? tile('sod-normal') : null }
}

function palette(theme, snow) {
  const p = {
    tee: 0x70974a,
    green: 0x91b96a,
    fairway: 0x749f49,
    rough: 0x4b712f,
    deep: 0x486130,
    ob: 0x486931,
    path: 0xd9c39e,
    sand: 0xffe4a8,
    bridge: 0x957155,
    water: 0x197485,
    ice: 0xb6dbe6,
  }
  switch (theme) {
    case 1:
      p.rough = 0x63873f
      p.deep = 0x425a2f
      break
    case 2:
      p.rough = 0xde9a5a
      p.deep = 0xb86c46
      p.ob = 0xae5836
      p.fairway = 0x8bb733
      break
    case 3:
      p.rough = 0x67a02d
      p.sand = 0xffebc3
      p.ob = 0xf4dfab
      break
    case 4:
      p.rough = 0xb7a454
      p.deep = 0x977238
      p.ob = 0x687341
      p.fairway = 0x8fad4c
      break
    case 5:
      p.rough = 0x346325
      p.deep = 0x314c24
      p.fairway = 0x66a542
      break
    case 6:
      p.rough = 0x7b7734
      p.deep = 0x4d391f
      p.fairway = 0x929c39
      p.ob = 0x625d35
      break
    case 7:
      p.path = 0x707271
      p.deep = 0x736b4d
      p.ob = 0x817e74
      break
    case 9:
      p.path = 0x91a1ae
      p.rough = 0x437945
      p.deep = 0x294d37
      p.ob = 0x7e8a9d
      break
  }
  if (snow || theme === 8)
    Object.assign(p, {
      rough: 0xf6ffff,
      ob: 0xebf4ff,
      deep: 0xc4d3e6,
      tee: 0x8fb69d,
      fairway: 0xafc8be,
      green: 0xa1bf87,
    })
  for (const [k, v] of Object.entries(p)) p[k] = new T.Color(v)
  return p
}

// Bake soft canopy occlusion into the receiving slope. It remains visible
// outside the local shadow-map frustum and on the Low quality setting.
function canopyShade(c) {
  const bins = new Map(),
    key = (x, z) => floor(x / 8) * 8192 + floor(z / 8)
  function oval(x, z, rx, rz, amount) {
    const blob = { x, z, ax: 1 / (rx * rx), az: 1 / (rz * rz), amount }
    for (let i = floor((x - rx) / 8); i <= floor((x + rx) / 8); i++)
      for (let j = floor((z - rz) / 8); j <= floor((z + rz) / 8); j++) {
        const k = i * 8192 + j
        if (!bins.has(k)) bins.set(k, [])
        bins.get(k).push(blob)
      }
  }
  for (const o of c.obstacles) {
    const r = o.crown || o.r
    oval(o.x, o.z, r * 1.25, r * 1.2, 0.41)
    oval(o.x - o.h * 0.42, o.z - o.h * 0.31, r * 1.38, r * 1.18, 0.42)
  }
  return (x, z) => {
    const blobs = bins.get(key(x, z))
    if (!blobs) return 1
    let shade = 1
    for (const b of blobs) {
      const f = 1 - (x - b.x) ** 2 * b.ax - (z - b.z) ** 2 * b.az
      if (f > 0) shade *= 1 - b.amount * smooth(f)
    }
    return max(0.34, shade)
  }
}
function tileGeo(c, p, tx, tz, n, shade) {
  const g = new T.PlaneGeometry(56, 56, n, n)
  g.rotateX(-PI / 2)
  const attrs = g.attributes,
    vert = attrs.position
  const colors = new Float32Array(vert.count * 3)
  for (let i = 0; i < vert.count; i++) {
    const x = tx * 56 + vert.getX(i),
      z = tz * 56 + vert.getZ(i)
    const { y, s } = c.sample(x, z)
    const water = s === 'water' || s === 'ice' || s === 'bridge'
    let y0 = water ? y - (s === 'bridge' ? 0.4 : 0.32) : y
    // Match the lower resolution edge at adjoining tiles.
    if (n > 14 && (i <= n || i >= vert.count - n - 1 || i % (n + 1) === 0 || i % (n + 1) === n)) {
      const horizontal = i <= n || i >= vert.count - n - 1,
        f = ((horizontal ? x : z) + 2800) % 4
      if (f > 0.0001) {
        const ax = horizontal ? x - f : x,
          az = horizontal ? z : z - f
        y0 =
          c.height(ax, az) * (1 - f / 4) +
          (c.height(ax + (horizontal ? 4 : 0), az + (horizontal ? 0 : 4)) * f) / 4
      }
    }
    const off = max(c.xmin - x, x - c.xmax)
    if (off > 0 && (c.theme === 3 || c.theme === 4)) y0 -= smooth(off / 15) * (y0 + 8)
    if (off > 0 && c.theme === 9) y0 -= smooth(off / 4) * (y0 + 84)
    vert.setY(i, y0)
    attrs.uv.setXY(i, x * 0.4, z * 0.4)
    const mow = s === 'fairway' || s === 'green' || s === 'tee'
    let gain =
      1 +
      (mow ? 0.09 : 0.15) * sin(x * 0.68 + sin(z * 0.5)) * sin(z * 0.63 + x * 0.25) +
      0.047 * sin(z * 0.21 - x * 0.34)
    if (mow) {
      const scale = s === 'tee' ? 0.97 : s === 'green' ? 0.74 : 0.4
      gain *=
        1 +
        0.13 * Math.tanh(8 * sin(scale * (z + 0.53 * x))) +
        0.071 * Math.tanh(6 * cos(scale * (x - 0.53 * z)))
    }
    gain *= shade(x, z) * (mow ? 1.12 : 1.05)
    let tone = p[s] || p.rough
    // Use the analytic fairway edge at each vertex so the first cut follows
    // the dogleg instead of visibly stepping from row to row.
    if (s === 'fairway' || s === 'rough') {
      const hole = c.holes[max(0, min(c.holes.length - 1, round(x / WIDTH)))]
      const t = (z - hole.tee.z) * hole.dir
      if (t > 10 && t < hole.length - 38) {
        const edge = hole.width(z) * (0.7 + 0.3 * smooth((t - 9) / 40)) - abs(x - hole.center(z))
        if (abs(edge) < 2.6) tone = p.rough.clone().lerp(p.fairway, smooth(0.5 + edge / 3.5))
      }
    }
    if (c.theme === 3 && off > 0) tone = p.sand
    if (c.theme === 9 && off > 0) tone = p.path
    colors[i * 3] = tone.r * gain
    colors[i * 3 + 1] = tone.g * gain
    colors[i * 3 + 2] = tone.b * gain
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}

export function turf(root, c, o) {
  const { quality, weather } = o
  const wet = weather === 1 || weather === 3 || weather === 4
  const p = palette(c.theme, weather === 6),
    shade = canopyShade(c)
  const { map, normal } = turfMaps(quality)
  const mat = quality
    ? new T.MeshStandardMaterial({
        vertexColors: true,
        map,
        normalMap: normal,

        roughness: wet ? 0.68 : 1,
        normalScale: new T.Vector2(0.32, 0.32),
      })
    : new T.MeshLambertMaterial({ vertexColors: true, map })

  const tiles = [],
    seen = new Set()
  function add(i, j) {
    const key = i + '/' + j
    if (seen.has(key)) return
    seen.add(key)
    const m = new T.Mesh(tileGeo(c, p, i, j, 14, shade), mat)
    m.position.set(i * 56, 0, j * 56)
    m.receiveShadow = true
    root.add(m)
    tiles.push({ x: i, z: j, m, low: m.geometry, high: false })
  }
  for (const h of c.holes) {
    for (let i = h.index * 2 - 2; i <= h.index * 2 + 2; i++) {
      for (let j = floor(min(h.tee.z, h.pin.z) / 56) - 2; j <= Math.ceil(max(h.tee.z, h.pin.z) / 56) + 2; j++)
        add(i, j)
    }
  }
  const maxRes = [42, 56, 84, 98, 112][quality]
  function streamTiles(pos, n) {
    const ix = pos.x / 56,
      iz = pos.z / 56
    const jobs = []
    for (const t of tiles) {
      const d = (ix - t.x) ** 2 + (iz - t.z) ** 2
      if (d < (quality < 2 ? 4.6 : 8) && !t.high) {
        t.d = d
        jobs.push(t)
      }
      if (d > 11 && t.high) {
        t.m.geometry.dispose()
        t.m.geometry = t.low
        t.high = false
      }
      t.m.visible = d < 65
    }
    jobs.sort((a, b) => a.d - b.d)
    for (const t of jobs.slice(0, n)) {
      t.m.geometry = tileGeo(c, p, t.x, t.z, maxRes, shade)
      t.high = true
    }
  }
  streamTiles(c.holes[0].tee, 5)
  // Low rolling contours fill the gaps between adjacent lanes.
  const base = new T.Mesh(new T.PlaneGeometry(4200, 2800), new T.MeshLambertMaterial({ color: p.ob }))
  base.rotation.x = -PI / 2
  base.position.set(c.xmax * 0.5, c.theme === 9 ? -82 : -9, -180)
  base.receiveShadow = true
  root.add(base)
  const grass = blades(root, c, p, quality, wet, o.time, shade, weather)
  return {
    update(time, camera) {
      streamTiles(camera.position, 1)
      grass(time, camera)
    },
    dispose() {
      for (const t of tiles) if (t.high) t.low.dispose()
    },
  }
}

// Small square blade patches follow the viewer. Recycle one edge at a time
// so the near grass stays rooted in world coordinates as the camera moves.
function blades(group, c, p, quality, wet, time, shade, weather) {
  const count = [330, 850, 1400, 2050, 3000][quality],
    tiles = new Map(),
    free = []
  const blade = new T.BufferGeometry()
  blade.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-0.48, 0, 0, 0.48, 0, 0, -0.33, 0.59, 0.1, 0.33, 0.59, 0.1, 0.06, 1, 0.31],
      3,
    ),
  )
  blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4])
  blade.computeVertexNormals()
  blade.setAttribute(
    'color',
    new T.Float32BufferAttribute([0.54, 0.59, 0.43, 0.54, 0.59, 0.43, 1, 1, 1, 1, 1, 1, 1.65, 1.6, 1.35], 3),
  )
  // Bilaterally illuminated leaf tips. The short cut is translucent enough
  // that reversing the normal must not turn a blade into a black speck.
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  material.color.setScalar(time === 4 ? 0.33 : time === 1 ? 1.32 : 1.02)
  const clock = { value: 0 }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.landTime = clock
    shader.vertexShader =
      'uniform float landTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 transformed = position;
      float gust=sin(landTime*2.3+instanceMatrix[3].x*.62+instanceMatrix[3].z*1.25);
      transformed.z+=gust*position.y*position.y*.24;
      transformed.y*=1.-smoothstep(4.,7.,distance(cameraPosition.xz,instanceMatrix[3].xz));
      vColor.rgb*=1.+.12*position.y*max(0.,-gust);
    `,
      )
  }
  const m = new T.Matrix4(),
    q = new T.Quaternion(),
    pt = new T.Vector3(),
    sz = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0),
    col = new T.Color()
  function fill(x, z) {
    const random = stream('sod' + x + '/' + z)
    const bladeBatch = free.pop() || new T.InstancedMesh(blade, material, count)
    bladeBatch.frustumCulled = false
    bladeBatch.receiveShadow = true
    let n = 0
    for (let i = 0; i < count; i++) {
      const a = x * 2 + random() * 2,
        b = z * 2 + random() * 2
      const { y, s } = c.sample(a, b)
      if (s !== 'green' && s !== 'fairway' && s !== 'tee' && s !== 'rough' && s !== 'deep') continue
      if ((c.theme === 2 || c.theme === 8) && (s === 'deep' || s === 'rough')) continue
      const height =
        (s === 'green' ? 0.011 : s === 'tee' ? 0.02 : s === 'fairway' ? 0.031 : s === 'deep' ? 0.34 : 0.132) *
        (0.56 + 0.84 * random())
      pt.set(a, y - 0.004, b)
      sz.set(min(0.026, 0.005 + height * 0.11), height, height)
      q.setFromAxisAngle(axis, random() * PI * 2)
      bladeBatch.setMatrixAt(n, m.compose(pt, q, sz))
      col.copy(p[s]).multiplyScalar((0.57 + 0.72 * random()) * shade(a, b))
      if (wet && random() < 0.037) col.lerp(new T.Color(0xc1f8ff), 0.35)
      bladeBatch.setColorAt(n++, col)
    }
    bladeBatch.count = n
    bladeBatch.instanceMatrix.needsUpdate = true
    if (bladeBatch.instanceColor) bladeBatch.instanceColor.needsUpdate = true
    if (!bladeBatch.parent) group.add(bladeBatch)
    bladeBatch.visible = n > 0
    tiles.set(x + '/' + z, { x, z, bladeBatch })
  }
  return (t, camera) => {
    clock.value = t
    // Deform the shared five-vertex mesh once, independent of blade count.
    // WebGPU sees this update too, without needing a GLSL callback.
    const stem = blade.attributes.position,
      gust = (sin(t * 2.37) + 0.4 * sin(t * 5.4)) * (weather === 7 ? 0.38 : 0.16)
    stem.setZ(2, 0.1 + 0.31 * gust)
    stem.setZ(3, 0.1 + 0.31 * gust)
    stem.setXYZ(4, 0.06 + 0.16 * sin(t * 2.7), 1 - 0.12 * abs(gust), 0.31 + gust)
    stem.needsUpdate = true
    const pos = camera.position,
      near = pos.y < c.height(pos.x, pos.z) + 8
    const i = floor(pos.x / 2),
      j = floor(pos.z / 2)
    const radius = quality === 0 ? 1 : 2
    for (const [k, tile] of tiles)
      if (!near || abs(i - tile.x) > radius || abs(j - tile.z) > radius) {
        tile.bladeBatch.visible = false
        free.push(tile.bladeBatch)
        tiles.delete(k)
      }
    if (!near) return
    for (let d = 0; d <= radius; d++)
      for (let x = i - d; x <= i + d; x++)
        for (let z = j - d; z <= j + d; z++) if (!tiles.has(x + '/' + z)) fill(x, z)
  }
}
