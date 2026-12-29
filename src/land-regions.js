// Regional silhouettes, shorelines and moving scenery. Keep the playing
// corridor unobstructed, with large landmarks beyond the legal landing area.
import * as T from 'three'
import { stream } from './land-course.js'
import { canvasMap, batch } from './land-forest.js'
const { PI, cos, sin, abs, min, max, floor } = Math

function glassGrid(random, night, aged) {
  return canvasMap(512, (ctx, n) => {
    ctx.fillStyle = aged ? '#817360' : '#373e4b'
    ctx.fillRect(0, 0, n, n)
    for (let y = 0; y < n; y += 16) {
      ctx.fillStyle = aged ? '#b1a084' : '#9bacc1'
      ctx.fillRect(0, y, n, 2)
      for (let x = 0; x < n; x += 24) {
        const light = random()
        if (aged) ctx.fillStyle = light < 0.3 ? '#191d1f' : '#434749'
        else if (night) ctx.fillStyle = light < 0.23 ? '#ffe0a9' : '#233348'
        else ctx.fillStyle = 'hsl(201,28%,' + (31 + random() * 31 + 15 * (1 - y / n)) + '%)'
        ctx.fillRect(x + 2, y + 3, 20, 11)
        ctx.fillStyle = '#fefef580'
        ctx.fillRect(x + 3, y + 3, 1, 11)
        if (aged && random() < 0.42) {
          ctx.strokeStyle = '#998a76'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(x + 3, y + 5)
          ctx.lineTo(x + 20, y + 12)
          ctx.stroke()
        }
      }
    }
  })
}

// Broken sedimentary shelves, using the same mesh for large canyon spires
// and damp outcrops under the island waterfall.
function shelfGeometry(random) {
  const geo = new T.CylinderGeometry(0.42, 0.55, 1, 15, 12)
  const a = geo.attributes.position,
    tones = []
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      z = a.getZ(i),
      t = a.getY(i) + 0.5,
      theta = Math.atan2(z, x)
    const k =
      1 + 0.1 * cos(theta * 5) + 0.07 * cos(theta * 11) + 0.047 * sin(theta * 3 + t * 7) + 0.03 * sin(t * 37)
    a.setXYZ(i, x * k, t - 0.5 + (0.018 * cos(theta * 5) + 0.017 * sin(theta * 3)) * t, z * k)
    const b = 0.68 + 0.13 * sin(62 * t) + 0.08 * cos(37 * t) + random() * 0.15
    tones.push(b, b * (0.92 + 0.07 * sin(52 * t)), b * 0.92)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  geo.computeVertexNormals()
  return geo
}

function coastline(group, c, random, animate) {
  const tropical = c.theme === 3,
    seaY = tropical ? -2.1 : -4.8
  const ripples = new Uint8Array(128 * 128 * 4)
  for (let i = 0; i < ripples.length; i += 4) {
    const x = (((i / 4) % 128) / 128) * PI * 2,
      z = (floor(i / 512) / 128) * PI * 2
    ripples.set(
      [
        128 + 45 * sin(11 * x + sin(z * 5) * 2) + random() * 21,
        128 + 37 * sin(z * 36 + sin(x * 14) * 2) + random() * 18,
        251,
        255,
      ],
      i,
    )
  }
  const normal = new T.DataTexture(ripples, 128, 128)
  normal.wrapS = normal.wrapT = T.RepeatWrapping
  normal.repeat.set(41, 92)
  normal.needsUpdate = true
  normal.minFilter = normal.magFilter = T.LinearFilter
  const material = new T.MeshStandardMaterial({
    color: tropical ? 0x009ca4 : 0x265266,
    normalMap: normal,
    roughness: 0.23,
    metalness: 0.35,
  })
  const foam = canvasMap(256, (ctx, n) => {
    for (let i = 0; i < 7200; i++) {
      const x = random() * n,
        y = n * 0.46 + sin((x / n) * PI * 4) * 30 + random() * 47
      ctx.fillStyle = 'rgba(240,255,255,' + random() * 0.73 + ')'
      ctx.fillRect(x, y, random() * 10, random() * 4)
    }
  })
  foam.wrapS = T.RepeatWrapping
  foam.repeat.x = 60
  const breakers = []
  for (const dir of [-1, 1]) {
    const shore = dir < 0 ? c.xmin : c.xmax
    const mesh = new T.Mesh(new T.PlaneGeometry(790, 2600), material)
    mesh.rotation.x = -PI / 2
    mesh.position.set(shore + dir * 396, seaY, -120)
    group.add(mesh)
    const m = new T.Mesh(
      new T.PlaneGeometry(2400, 8),
      new T.MeshBasicMaterial({ map: foam, transparent: true, depthWrite: false }),
    )
    m.rotation.order = 'YXZ'
    m.rotation.y = (dir * PI) / 2
    m.rotation.x = -PI / 2
    m.position.set(shore + dir * 10, seaY + 0.09, -120)
    group.add(m)
    breakers.push({ m, dir, shore })
  }
  animate.push((t) => {
    normal.offset.set(t * 0.026, t * 0.053)
    foam.offset.x = t * 0.034
    breakers.forEach(({ m, dir, shore }) => {
      m.position.x = shore + dir * (9 + 1.7 * sin(t * 1.24))
    })
  })
}

function cataract(group, c, random, animate, rocks) {
  const spray = canvasMap(256, (ctx, n) => {
    ctx.fillStyle = '#83e5e9'
    ctx.fillRect(0, 0, n, n)
    for (let i = 0; i < 1300; i++) {
      const x = random() * n,
        y = random() * n
      ctx.fillStyle = 'rgba(250,255,255,' + random() * 0.83 + ')'
      ctx.fillRect(x, y, 1 + random() * 5, random() * 60)
    }
  })
  spray.wrapT = T.RepeatWrapping
  const material = new T.MeshBasicMaterial({ map: spray, transparent: true, opacity: 0.89, side: T.DoubleSide })
  const points = []
  for (const h of c.holes.filter((h) => h.index === 0 || h.index === c.holes.length - 1)) {
    const p = h.pond,
      dir = h.index === 0 ? -1 : 1
    if (dir !== h.sign) continue
    const px = h.tee.x + dir * 47,
      pz = p.z + h.dir * 14
    for (let j = 0; j < 15; j++) {
      const x = px + dir * (7 + random() * 3),
        z = pz + (j - 7) * 2.15,
        y = 18 + random() * 7 - abs(j - 7)
      rocks.push([x, y * 0.5 - 4, z, 11, y, 10, random() * PI, j % 2 ? 0x88817e : 0x738364])
    }
    // Three overlapping sheets launch over the lip on a parabola, each
    // sampled with a different phase in the scrolling foam texture.
    for (let j = 0; j < 3; j++) {
      const sheet = new T.PlaneGeometry(1, 1, 7, 15),
        a = sheet.attributes.position
      for (let i = 0; i < a.count; i++) {
        const u = a.getX(i),
          v = 0.5 - a.getY(i)
        a.setXYZ(
          i,
          px + dir * (1.3 - 6 * v + (j - 1) * 1.7 + u * 2.4) + 0.21 * sin(u * 36),
          p.y + (20 - j) * (1 - v * v) - 0.12,
          pz + (j - 1) * 4 + u * (5.2 + v) + 0.35 * sin(u * 7),
        )
        sheet.attributes.uv.setXY(i, u + 0.5, 1 - v + j * 0.24)
      }
      group.add(new T.Mesh(sheet, material))
    }
    for (let i = 0; i < 220; i++)
      points.push(px - dir * (4 + random() * 3), p.y + random() * 2.3, pz + 15 * (random() - 0.5))
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const mist = new T.Points(
    geo,
    new T.PointsMaterial({ color: 0xecffff, transparent: true, opacity: 0.72, size: 0.55, depthWrite: false }),
  )
  group.add(mist)
  animate.push((t) => {
    spray.offset.y = t * 0.81
    mist.position.y = 0.28 + 0.26 * sin(t * 3.7)
    mist.position.x = sin(t * 2.6) * 0.49
  })
}

export function regions(group, c, o) {
  const random = stream(c.seed + ' destinations'),
    theme = c.theme,
    night = o.time === 4
  const animate = [],
    edges = [],
    pillars = [],
    stone = [],
    windows = [],
    lit = [],
    vines = [],
    roofs = []
  const box = (x, y, z, w, h, d, col, angle = 0, rx = 0, rz = 0) =>
    edges.push([x, y, z, w, h, d, angle, col, rx, rz])
  const column = (x, y, z, width, h, color) => pillars.push([x, y, z, width, h, width, 0, color])
  const glass = (x, y, z, w, h, d, col) => windows.push([x, y, z, w, h, d, 0, col])
  const lamp = (x, y, z, w, h, d, col) => lit.push([x, y, z, w, h, d, 0, col])
  if (theme === 3 || theme === 4) coastline(group, c, random, animate)
  if (theme === 3) cataract(group, c, random, animate, stone)

  // A loop of gondolas passes over the mountain valley. The two return
  // cables remain outside the boundary and clear the tops of the pines.
  if (theme === 1 || theme === 8) {
    const cars = [],
      steel = 0x42525b
    const route = c.holes[0].pin.z - 77
    for (const off of [-4, 4]) {
      box(0, 38, route + off, 870, 0.13, 0.13, steel)
      for (let i = 0; i < 5; i++) {
        const x = -260 + i * 108
        for (const item of [
          [0, 36.8, 0, 0.23, 2.6, 0.26, steel],
          [0, 32.4, 0, 3.7, 2.2, 3.1, theme === 8 ? 0xcf2d26 : 0xe68d1c],
          [0, 34.1, 0, 3.5, 1.5, 2.9, 0x183b4c],
          [0, 35, 0, 3.9, 0.33, 3.5, 0xf3f6ef],
        ]) {
          const [dx, y, dz, w, h, d, color] = item
          cars.push({ x: x + dx, y, z: route + off + dz, w, h, d, color, dir: Math.sign(off) })
        }
      }
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 112
      box(x, 12, route, 2.2, 51, 1.75, steel)
      box(x, 37.4, route, 3.4, 1.6, 12, steel)
      box(x, 38.7, route, 1.7, 0.7, 11, 0xe4e7e7)
    }
    const line = batch(
      group,
      new T.BoxGeometry(),
      new T.MeshLambertMaterial(),
      cars.map((v) => [v.x, v.y, v.z, v.w, v.h, v.d, 0, v.color]),
    )
    line.frustumCulled = false
    const m = new T.Matrix4()
    animate.push((t) => {
      cars.forEach((a, i) =>
        line.setMatrixAt(
          i,
          m.makeScale(a.w, a.h, a.d).setPosition(((a.x + 810 + ((a.dir * t * 6) % 540)) % 540) - 270, a.y, a.z),
        ),
      )
      line.instanceMatrix.needsUpdate = true
    })
  }

  if (theme === 7) {
    // A former goods yard. Steel trusses, raised freight tracks, stacks
    // of shipping containers and service sheds frame the opening hole.
    const x = c.xmin - 13
    for (let i = 0; i < 24; i++) {
      const z = -14 - i * 13
      box(x, 2, z, 6, 21, 1.64, 0x64665f)
      box(x, 13, z, 8.1, 1.05, 13.4, 0x4b4943)
      for (const s of [-1, 1]) box(x + s * 2, 13.7, z, 0.18, 0.2, 13.35, 0x786450)
      if (i > 2 && i < 17) {
        const col = [0xbb5624, 0x366475, 0x923728, 0xb68e43, 0x6a722e][i % 5]
        box(x, 14.2, z, 4.65, 0.79, 12.71, 0x362f29)
        box(x, 16.45, z, 4.36, 3.84, 12.14, col)
        for (let j = 0; j < 9; j++) box(x + 2.23, 16.45, z - 5.5 + j * 1.34, 0.12, 3.75, 0.12, col)
      }
      if (i % 6 === 2) {
        const h = 31 + random() * 21
        glass(x - 24, h / 2 - 6, z, 26, h, 48, 0x998e86)
        box(x - 24, h - 5, z, 28, 2.1, 50, 0x9e4a32)
        column(x - 29, h + 6, z, 4, 24, 0xab673e)
        for (let j = 0; j < 4; j++) column(x - 29, h + 3 + j * 4, z, 4.2, 1.8, 0xe9e0c9)
      }
    }
  }
  if (theme === 9) {
    // Suspended transit line and moving shuttle on the outer parapet.
    const x = c.xmin - 9
    for (let i = 0; i < 16; i++) {
      const z = 39 - i * 34
      column(x, 3, z, 1.2, 39, 0x90a5ae)
      box(x, 22, z, 4.6, 0.63, 34.1, 0x536477)
      lamp(x + 2.42, 22, z, 0.11, 0.22, 34, 0x60e1ef)
    }
    const cars = []
    for (let i = 0; i < 4; i++) {
      const z = i * 16
      cars.push(
        [x, 23.8, z, 3.9, 2.84, 15.45, 0, 0xecf4ea],
        [x, 24, z, 3.98, 1.14, 14.72, 0, 0x20465e],
        [x, 23.26, z, 4.02, 0.25, 15.47, 0, 0x03c9c3],
      )
    }
    const train = batch(group, new T.BoxGeometry(), new T.MeshLambertMaterial(), cars)
    animate.push((t) => {
      train.position.z = -476 + ((t * 18 + 322) % 530)
    })
  }
  for (const h of c.holes) {
    const { x, z } = h.tee,
      dir = h.dir,
      back = h.pin.z + dir * 75
    if (theme === 0) {
      // Green-side tournament seating and a hospitality awning.
      const p = h.pin,
        y = c.height(x, p.z + dir * 32)
      for (let row = 0; row < 5; row++) {
        box(x, y + row * 0.29 - 0.9, p.z + dir * (32 + row), 19, 2 + row * 0.32, 1.08, 0x193e3c)
        for (let j = 0; j < 16; j++) {
          const sx = x + (j - 7.5) * 1.1
          box(
            sx,
            y + 0.64 + row * 0.45,
            p.z + dir * (32 + row + 0.36),
            0.79,
            0.86,
            0.17,
            j % 4 ? 0x328385 : 0xf3e1bb,
          )
        }
      }
      for (const s of [-1, 1]) box(x + s * 9.22, y + 2.9, p.z + dir * 34, 0.17, 7, 0.17, 0xe7d3ac)
      box(x, y + 6.2, p.z + dir * 34, 21, 0.28, 8, 0xfff5dc, 0, -dir * 0.09)
      box(x, y + 6.02, p.z + dir * 30, 21, 0.58, 0.24, 0x005249)
    }
    if (theme === 2) {
      // Flat caps and talus slopes of the canyon rim.
      for (let i = 0; i < 9; i++) {
        const w = 23 + random() * 32,
          height = 35 + random() * 78
        const px = x + (i - 4) * 22,
          pz = back + dir * (40 + random() * 52)
        if (px < x - 41 && h.index > 0) continue
        stone.push([px, height * 0.48 - 7, pz, w, height, w * 0.94, random() * PI, 0xe18954])
        stone.push([px, height * 0.98 - 8, pz, w * 0.9, 6, w * 0.88, random(), 0xf5bb77])
        stone.push([px, height * 0.16 - 7, pz, w * 1.7, height * 0.48, w * 1.65, random(), 0xb55437])
      }
      if (!h.index)
        for (let i = 0; i < 9; i++) {
          const px = c.xmin - 38 - random() * 14,
            pz = z + dir * i * 36,
            y = 30 + random() * 60
          stone.push([px, y * 0.5 - 10, pz, 44, y, 53, random(), 0xd8734e])
        }
    }
    if (theme === 3 || theme === 4) {
      // Offshore dinghies at the two ends of the loop.
      if (!h.index)
        for (let j = 0; j < 6; j++) {
          const sx = c.xmin - 84 - random() * 74,
            sz = z + dir * (13 + random() * h.length),
            y = theme === 3 ? -2.1 : -4.8
          box(sx, y + 0.4, sz, 2.7, 1.1, 11, 0xd8ecf3)
          column(sx, y + 6, sz, 0.18, 12, 0x6d756f)
          for (let k = 0; k < 10; k++)
            box(sx, y + 1.7 + k, sz + 2 - k * 0.2, 0.16, 1.01, 4 - k * 0.4, j % 2 ? 0xffffff : 0xf5804c)
        }
    }
    if (theme === 4) {
      const bx = x - 16,
        bz = back
      box(bx, 8, bz, 30, 26, 17, 0x827663)
      for (let k = 0; k < 7; k++) {
        box(bx + 4.44 * k - 13.3, 22, bz - dir * 8.3, 2.28, 2, 1.4, 0x837762)
        for (let row = 0; row < 3; row++)
          box(bx + 4.44 * k - 13.3, 6 + row * 5, bz - dir * 8.62, 1.16, 3, 0.4, 0x342c24)
      }
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const tx = bx + 15 * a,
            tz = bz + 8 * b
          column(tx, 11, tz, 9, 34, 0x958371)
          column(tx, 27.3, tz, 10, 2.1, 0x766755)
          roofs.push([tx, 32.3, tz, 4.8, 8, 4.8, 0, 0x3e414c])
        }
      const sx = x + 31
      column(sx, 9, bz, 6.3, 29, 0xeeebe2)
      column(sx, 15, bz, 6.5, 3.3, 0xd03e2b)
      column(sx, 23, bz, 7, 1.5, 0x293943)
      lamp(sx, 25, bz, 3.6, 2.9, 3.6, 0xffe9a1)
      roofs.push([sx, 28, bz, 3.2, 3.5, 3.2, 0, 0xc93c2c])
    }
    if (theme === 5) {
      // Covered timber footway above the far bend on the lake bridge.
      const p = h.pond
      for (let j = 0; j < 9; j++) {
        const z1 = p.z + dir * 1.5 * (j - 4),
          a = h.path(z1)
        for (const side of [-1, 1]) {
          if (j % 2 === 0) box(a + side * 2.11, 1.6, z1, 0.23, 3.26, 0.28, 0x642e21)
          box(a + side * 1.14, 3.86, z1, 3.18, 0.24, 1.86, 0x633f29, 0, 0, -side * 0.48)
          box(a + side * 2.11, 3.04, z1, 0.31, 0.37, 2.11, 0x93402e)
        }
      }
      // Fire lookout on the ridge.
      const tx = x + 8
      for (const a of [-1, 1])
        for (const b of [-1, 1]) box(tx + a * 3, 14, back + b * 3, 0.67, 44, 0.67, 0x654634)
      for (let j = 0; j < 5; j++) {
        box(tx, 5 + 6 * j, back - 3, 0.3, 8.5, 0.33, 0x684634, 0, 0, PI / 4)
        box(tx, 5 + 6 * j, back - 3, 0.3, 8.5, 0.33, 0x684634, 0, 0, -PI / 4)
      }
      box(tx, 35, back, 11, 1, 11, 0x773d22)
      box(tx, 37.3, back, 8, 3.9, 8, 0x254856)
      box(tx, 39.5, back, 11, 0.49, 11, 0xca6141)
    }
    if (theme === 6) {
      if (!h.index) {
        const x1 = c.xmin - 23
        for (let i = 0; i < 5; i++) {
          const z1 = -50 - i * 19,
            y = 20 + random() * 18
          glass(x1, y * 0.5 - 6, z1, 21, y, 18, 0xbfad84)
          for (let j = 0; j < 3; j++) box(x1, y * 0.21 * j + 4, z1, 22, 0.54, 19, 0x93755a)
          for (let k = 0; k < 20; k++)
            vines.push([
              x1 + 10.3,
              random() * y * 0.87,
              z1 + random() * 18 - 9,
              1.42,
              random() * 5 + 1,
              0.83,
              random(),
              0x566729,
            ])
          for (let k = 0; k < 4; k++)
            box(
              x1 + random() * 18 - 9,
              y - 5,
              z1 + random() * 12 - 6,
              0.23,
              random() * 7,
              0.23,
              0x5d412c,
              0.1 * random(),
              0.3 * random(),
            )
        }
      }
      const tx = x + 11,
        tz = back
      for (let i = 0; i < 5; i++) {
        const px = tx + (i - 2) * 13,
          ht = 26 + random() * 16
        glass(px, ht / 2 - 4, tz, 12.9, ht, 17, 0xbfad88)
        for (let j = 1; j < 6; j++) box(px, (j * ht) / 6 - 4, tz, 13.18, 0.53, 17.65, 0x8a765d)
        for (let j = 0; j < 12; j++) {
          const bx = px + random() * 13 - 6.5
          vines.push([
            bx,
            ht - 4 - random() * 7,
            tz - dir * 8.64,
            1.25,
            3 + random() * 7,
            1.12,
            random(),
            0x5b6424,
          ])
        }
      }
      for (let i = 0; i < 18; i++) {
        const z1 = z + dir * (11 + i * 5),
          x1 = h.path(z1) + h.sign * 2.4,
          y = c.height(x1, z1)
        if (c.surface(x1, z1) === 'water') continue
        box(x1, y + 0.67, z1, 0.2, 1.74, 0.2, 0x78543e, 0, random() * 0.4 - 0.2, random() * 0.5 - 0.25)
        if (random() > 0.35)
          box(x1, y + 0.92, z1 + dir * 2.2, 0.11, 0.23, 4.5, 0x7a5835, 0, random() * 0.34 - 0.17)
      }
    }
    if (theme === 7) {
      const sx = x + 31,
        bz = back
      for (let j = 0; j < 4; j++) {
        const xx = sx - j * 12
        column(xx, 12, bz, 11, 38, 0x929c9f)
        column(xx, 31, bz, 12, 0.8, 0xc8dada)
        for (let k = 0; k < 4; k++) column(xx, 5 + k * 7, bz, 11.3, 0.45, 0x585f66)
        roofs.push([xx, 33, bz, 5.8, 4, 5.8, 0, 0xb7b5ad])
      }
      for (let j = 0; j < 3; j++) {
        const xx = x - 30 - j * 6
        column(xx, 24, bz, 5, 63, 0xaf5434)
        for (let k = 0; k < 3; k++) column(xx, 39 + k * 6, bz, 5.08, 2.2, 0xe6d4b2)
        lamp(xx, 55.5, bz, 1.2, 1.5, 1.2, 0xff3b16)
      }
      // Lattice crane and suspended trolley.
      const cx = x + 37,
        cz = h.pin.z + dir * 42,
        amber = 0xe59920
      for (const a of [-1, 1])
        for (const b of [-1, 1]) box(cx + a * 1.66, 21, cz + b * 1.66, 0.45, 52, 0.45, amber)
      for (let j = 0; j < 12; j++)
        box(cx, j * 4, cz - dir * 1.65, 0.31, 5.4, 0.3, amber, 0, 0, j % 2 ? 0.72 : -0.72)
      for (const y of [46, 48]) box(cx - 12, y, cz, 62, 0.54, 3.9, amber)
      for (let j = 0; j < 20; j++)
        box(cx - 41 + j * 3, 47, cz - dir * 1.88, 0.26, 3.51, 0.26, amber, 0, 0, j % 2 ? 0.89 : -0.89)
      box(cx - 2, 44, cz, 5.1, 3.7, 4.6, 0x303f48)
      box(cx + 15, 44, cz, 6, 5, 4.1, 0x6f7575)
      box(cx - 31, 35, cz, 0.137, 23, 0.137, 0x2c3237)
      box(cx - 31, 23, cz, 3.4, 1.7, 1.6, amber)
    }
    if (theme === 9) {
      // The outer fairways sit on the roofs of tall blocks. Taller glass
      // towers stand outside the playable border, below as well as above it.
      const tower = (x1, z1, w, d, y) => {
        const col = [0x9ac4cc, 0xe3efff, 0x6b849f, 0xd3bcaa][floor(random() * 4)]
        glass(x1, (y - 78) / 2, z1, w, y + 78, d, col)
        box(x1, y + 0.52, z1, w + 0.98, 1.15, d + 0.98, 0xc7d8dc)
        box(x1, y + 2.65, z1, w * 0.53, 4.1, d * 0.37, 0x657481)
        if (random() < 0.46) {
          column(x1, y + 8.9, z1, 0.42, 17, 0xe8ebee)
          lamp(x1, y + 17.4, z1, 0.53, 0.6, 0.53, 0xff352c)
        }
        for (const s of [-1, 1]) {
          box(x1 + s * (w * 0.5), (y - 76) / 2, z1, 0.74, y + 78, d + 0.55, 0x5f7789)
          for (let j = -2; j <= 2; j++)
            box(x1 + s * (w * 0.5 + 0.45), (y - 76) / 2, z1 + j * d * 0.17, 0.86, y + 77, 0.64, 0x365465)
        }
        for (let k = -8; k < y; k += 14) box(x1, k, z1, w + 1.8, 0.62, d + 0.93, 0x617481)
      }
      for (let j = 0; j < 6; j++)
        tower(
          x + ((j % 3) - 1) * 34,
          back + dir * (26 + floor(j / 3) * 62),
          27 + random() * 6,
          34,
          45 + 130 * random(),
        )
      if (h.index === 0 || h.index === c.holes.length - 1) {
        const side = h.index === 0 ? -1 : 1,
          px = x + side * 54
        for (let j = 0; j < 19; j++) {
          const zz = z + dir * (j * 35 - 105)
          tower(px + side * (32 + random() * 16), zz, 26, 31, -38 + random() * 46)
          tower(px + side * (90 + random() * 31), zz - 14, 36, 31, 27 + random() * 104)
        }
        glass(px - side * 11, -41, z + (dir * h.length) / 2, 23, 78, h.length + 90, 0x92aec6)
        box(px, -0.38, z + (dir * h.length) / 2, 2.4, 2.5, h.length + 90, 0x526675)
        for (let i = -6; i < h.length / 5 + 6; i++) {
          const zz = z + dir * i * 5
          box(px, c.height(px - side * 2, zz) + 0.56, zz, 0.22, 2.1, 0.23, 0xcbdbe4)
          lamp(px, c.height(px - side * 2, zz) + 1.62, zz, 0.34, 0.13, 0.34, 0x8bfcee)
        }
      }
    }
  }
  if (edges.length) batch(group, new T.BoxGeometry(), new T.MeshStandardMaterial(), edges, true)
  if (pillars.length)
    batch(group, new T.CylinderGeometry(0.49, 0.5, 1, 16), new T.MeshLambertMaterial(), pillars, true)
  if (roofs.length) batch(group, new T.ConeGeometry(1, 1, 12), new T.MeshLambertMaterial(), roofs)
  if (stone.length)
    batch(group, shelfGeometry(random), new T.MeshLambertMaterial({ vertexColors: true }), stone)
  if (vines.length) batch(group, new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial(), vines)
  if (lit.length) batch(group, new T.BoxGeometry(), new T.MeshBasicMaterial({ toneMapped: false }), lit)
  if (windows.length) {
    const facade = glassGrid(random, night, theme === 6)
    batch(
      group,
      new T.BoxGeometry(),
      new T.MeshStandardMaterial({
        map: facade,
        metalness: theme === 6 ? 0.03 : 0.19,
        roughness: theme === 6 ? 0.9 : 0.45,
        emissiveMap: facade,
        emissive: night ? 0xffe4c0 : 0x140f01,
      }),
      windows,
    )
  }
  return (t) => {
    for (const fn of animate) fn(t)
  }
}
