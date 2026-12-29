import * as T from 'three'
import { stream } from './land-course.js'
import { forest, architecture, canvasMap } from './land-forest.js'
import { turf } from './land-turf.js'
import { regions } from './land-regions.js'
export { course } from './land-course.js'

const { PI, sin, cos, abs, max, min } = Math

function range(root, c, night) {
  const { theme } = c
  const rocky = theme === 1 || theme === 8,
    desert = theme === 2
  const random = stream(c.seed + ' horizon')
  const n = 384,
    g = new T.PlaneGeometry(1, 1, n, 18)
  const p = g.attributes.position,
    colors = []
  const a = new T.Color(
    night ? 0x273659 : desert ? 0xb86744 : theme === 8 ? 0x60757a : theme === 1 ? 0x4b5459 : 0x2b4a41,
  )
  for (let i = 0; i < p.count; i++) {
    const t = ((i % (n + 1)) / n) * PI * 2,
      l = Math.floor(i / (n + 1)) / 18
    const scale = rocky ? 211 : desert ? 112 : theme === 3 ? 48 : theme === 4 ? 55 : 77
    const height =
      (0.61 +
        0.19 * sin(t * 8) +
        0.11 * sin(t * 19) +
        0.085 * cos(t * 44) +
        0.048 * cos(t * 61) +
        0.036 * cos(t * 153)) *
      scale
    const r = 402 + 130 * l + 48 * sin(t * 8) + 23 * cos(t * 29)
    const y = -20 + height * Math.pow(l, 0.69) + random() * l * 6
    p.setXYZ(i, r * cos(t), y, r * sin(t))
    const col = a
      .clone()
      .multiplyScalar(0.73 + random() * 0.37 + cos(t * 91) * 0.17 + (desert ? 0.16 * sin(l * 108) : 0))
    if (rocky && y > (theme === 1 ? 127 : 98) + random() * 21 + 13 * sin(t * 53)) col.set(0xf8fbff)
    colors.push(col.r, col.g, col.b)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  root.add(mesh)
  return mesh
}

function pins(group, c) {
  const flags = []
  for (const h of c.holes) {
    const { x, z } = h.pin,
      y = h.pinY
    const cup = new T.Group()
    cup.position.set(x, y, z)
    group.add(cup)
    function mesh(geometry, color, height, flat = false) {
      const mat = flat
        ? new T.MeshBasicMaterial({ color, side: T.DoubleSide })
        : new T.MeshStandardMaterial({ color, side: T.DoubleSide })
      const m = new T.Mesh(geometry, mat)
      m.position.y = height
      cup.add(m)
      return m
    }
    const rim = mesh(new T.RingGeometry(0.053, 0.059, 40), 0xe5dfd1, 0.0016)
    rim.rotation.x = -PI / 2
    const basin = mesh(new T.CircleGeometry(0.054, 40), 0x110d0e, 0.001, true)
    basin.rotation.x = -PI / 2
    mesh(new T.CylinderGeometry(0.054, 0.054, 0.11, 32, 1, true), 0xe2ded2, -0.055)
    mesh(new T.CylinderGeometry(0.012, 0.014, 2.28, 12), 0xfff6ef, 1.14).castShadow = true
    for (let i = 0; i < 4; i++)
      mesh(new T.CylinderGeometry(0.015, 0.015, 0.18, 12), 0x171e21, 0.18 + i * 0.51)
    mesh(new T.SphereGeometry(0.027, 12, 8), 0xd4b580, 2.29)
    const flag = mesh(new T.PlaneGeometry(0.62, 0.4, 16, 4), 0xff3427, 2.06)
    flag.geometry.translate(0.31, 0, 0)
    flag.material.map = canvasMap(128, (ctx) => {
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, 128, 128)
      ctx.fillStyle = '#413125'
      ctx.font = 'bold 87px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(h.index + 1, 64, 95)
    })
    flags.push({ cup, flag })
  }
  return (t, cam) =>
    flags.forEach(({ cup, flag }) => {
      const d = cup.position.distanceTo(cam.position)
      cup.visible = d < 460
      if (!cup.visible) return
      const a = flag.geometry.attributes.position
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i)
        a.setZ(i, x * (0.15 * sin(t * 5 - x * 12) + 0.055 * sin(t * 9 - x * 24 + a.getY(i) * 7)))
      }
      a.needsUpdate = true
      if (d < 55) flag.geometry.computeVertexNormals()
      flag.scale.setScalar(1 + min(1.5, d * 0.004))
      flag.rotation.y = cam.position.z < cup.position.z ? PI : 0
    })
}

function ponds(group, c) {
  const n = 256,
    pix = new Uint8Array(n * n * 4),
    random = stream(c.seed + ' pond')
  for (let i = 0; i < pix.length; i += 4) {
    const x = (((i / 4) % n) / n) * PI,
      z = (Math.floor(i / 4 / n) / n) * PI
    pix.set(
      [
        128 + 15 * sin(x * 28 + 4 * sin(z * 28)) + random() * 15,
        128 + 35 * sin(z * 88 + 4 * sin(x * 6)) + random() * 31,
        250,
        255,
      ],
      i,
    )
  }
  const normal = new T.DataTexture(pix, n, n)
  normal.magFilter = T.LinearFilter
  normal.minFilter = T.LinearMipMapLinearFilter
  normal.generateMipmaps = true
  normal.wrapS = normal.wrapT = T.RepeatWrapping
  normal.repeat.set(4, 6)
  normal.needsUpdate = true
  const ice = c.theme === 8
  const material = new T.MeshStandardMaterial({
    color: ice ? 0x8dc7de : c.theme === 3 ? 0x2cbfc4 : 0x325a61,
    roughness: ice ? 0.24 : 0.14,
    metalness: 0.48,
    normalMap: normal,
    normalScale: new T.Vector2(0.45, 0.45),
    envMapIntensity: 0.85,
  })
  const drops = new T.BufferGeometry(),
    xyz = [],
    emitters = []
  for (const h of c.holes) {
    const p = h.pond
    const lake = new T.Mesh(new T.CircleGeometry(1, 80), material)
    lake.rotation.x = -PI / 2
    lake.scale.set(p.rx * 1.07, p.rz * 1.07, 1)
    lake.position.set(p.x, p.y, p.z)
    group.add(lake)
    if (ice || h.index % 3 !== 0 || [1, 2, 3, 4, 5, 6, 7].includes(c.theme)) continue
    emitters.push({ ...p, x: p.x - h.sign * 9 })
    for (let j = 0; j < 320; j++) xyz.push(p.x, p.y, p.z)
  }
  drops.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  const spray = new T.Points(
    drops,
    new T.PointsMaterial({
      size: 0.094,
      color: 0xd6f8ff,
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
    }),
  )
  spray.frustumCulled = false
  group.add(spray)
  return (t) => {
    normal.offset.set(t * 0.032, t * 0.058)
    const pos = drops.attributes.position
    emitters.forEach((p, i) => {
      for (let j = 0; j < 320; j++) {
        const u = (j * 0.3421 + t * 0.7) % 1,
          r = u * 2.15,
          angle = j * 2.4
        pos.setXYZ(
          i * 320 + j,
          p.x + sin(angle) * r,
          p.y + u * (1 - u) * (15 + 3 * sin(angle * 9)),
          p.z + cos(angle) * r,
        )
      }
    })
    pos.needsUpdate = true
  }
}

function precipitation(root, c, o) {
  const snow = o.weather === 6
  if (!snow && o.weather !== 3 && o.weather !== 4) return () => {}
  const random = stream(c.seed + ' weather')
  const pts = new T.BufferGeometry(),
    xyz = Float32Array.from({ length: 3 * (o.quality ? 1000 : 400) }, () => random() * 40 - 20)
  pts.setAttribute('position', new T.BufferAttribute(xyz, 3))
  const drops = new T.Points(
    pts,
    new T.PointsMaterial({
      size: snow ? 0.083 : 0.056,
      transparent: true,
      opacity: snow ? 0.86 : 0.41,
      depthWrite: false,
    }),
  )
  root.add(drops)
  return (cam, dt) => {
    drops.position.copy(cam.position)
    for (let i = 0; i < xyz.length; i += 3) {
      xyz[i + 1] -= dt * (snow ? 1.6 : 24)
      xyz[i] += dt * 2.74
      if (xyz[i + 1] < -15) xyz[i + 1] += 30
      if (xyz[i] > 20) xyz[i] -= 40
    }
    pts.attributes.position.needsUpdate = true
  }
}

export function buildWorld(scene, c, o, renderer) {
  const { quality, weather, time } = o
  const root = new T.Group()
  scene.add(root)
  const dusk = time !== 1,
    night = time === 4,
    cloudy = weather >= 2 && weather < 7
  const air = [
    0xc1e3f9, 0x94b8d1, 0xffd7a6, 0xa4e9ef, 0xb3c4c6, 0xaeccbe, 0xe8cda9, 0xc5beb0, 0xcde2ff, 0xbfd3e9,
  ][c.theme]
  const haze = night ? 0x1a2b49 : cloudy ? 0xc4d2db : dusk ? 0xffd9b5 : air
  scene.background = new T.Color(haze)
  scene.fog = new T.FogExp2(
    haze,
    weather === 5
      ? 0.016
      : cloudy
        ? 0.0042
        : [0.00204, 0.00165, 0.0024, 0.0021, 0.00275, 0.00226, 0.00267, 0.0021, 0.0021, 0.00191][c.theme],
  )
  const skyTex = new T.TextureLoader().load(
    new URL(
      dusk ? '../assets/land-dusk.webp' : c.theme === 0 ? '../assets/resort.webp' : '../assets/land-sky.webp',
      import.meta.url,
    ).href,
  )
  skyTex.colorSpace = T.SRGBColorSpace
  const skyMat = new T.MeshBasicMaterial({
    map: skyTex,
    toneMapped: false,
    fog: false,
    side: T.BackSide,
    color: night ? 0x283e6a : cloudy ? 0xbcc6d2 : time === 3 ? 0xffaa83 : 0xffffff,
  })
  const sky = new T.Mesh(new T.SphereGeometry(1, 60, 40), skyMat)
  sky.visible = false
  sky.renderOrder = 1000
  sky.scale.x = -1
  root.add(sky)
  if (!dusk && !cloudy) {
    skyMat.color.setHex(
      [0xffffff, 0xe0efff, 0xffe2b9, 0xbcf2ff, 0xc3cdd4, 0xe1f5ef, 0xf3d7a9, 0xd8cfbe, 0xe4f4ff, 0xe1edff][
        c.theme
      ],
    )
  }
  let stars
  if (night && !cloudy) {
    const rng = stream(c.seed + ' star field'),
      pts = []
    for (let i = 0; i < 1450; i++) {
      const az = rng() * 2 * PI,
        alt = rng() * PI * 0.45 + 0.12,
        dist = 460 + rng() * 135
      pts.push(dist * cos(alt) * sin(az), dist * sin(alt), dist * cos(alt) * cos(az))
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    stars = new T.Points(
      geo,
      new T.PointsMaterial({
        size: 1.24,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0.85,
        fog: false,
        depthWrite: false,
        color: 0xd8e4ff,
      }),
    )
    root.add(stars)
  }
  let probe,
    disposed = false
  // The probe stores linear RGBA16F radiance, reduced from 1024x512
  // with 4x4 area filtering, independently of the tonemapped sky dome.
  if (quality > 0)
    fetch(new URL(dusk ? '../assets/land-dusk.bin' : '../assets/land-sky.bin', import.meta.url))
      .then((r) => r.arrayBuffer())
      .then((buf) => {
        if (disposed || buf.byteLength !== 256 * 128 * 8) return
        probe = new T.DataTexture(new Uint16Array(buf), 256, 128, T.RGBAFormat, T.HalfFloatType)
        probe.mapping = T.EquirectangularReflectionMapping
        probe.colorSpace = T.LinearSRGBColorSpace
        probe.magFilter = probe.minFilter = T.LinearFilter
        probe.needsUpdate = true
        scene.environment = probe
        scene.environmentIntensity = night ? 0.14 : cloudy ? 0.28 : 0.39
      })
      .catch(() => {}) // Preserve analytic daylight if the probe fails to download.
  const hills = range(root, c, night)
  if (c.theme === 0 && !dusk) hills.visible = false
  const sunDelta = new T.Vector3(32, dusk ? 19 : 35, 18)
  const light = new T.DirectionalLight(
    night ? 0xa8c8ff : dusk ? 0xffc188 : 0xfff2d8,
    night ? 0.94 : cloudy ? 1.12 : dusk ? 2.9 : 2.48,
  )
  light.castShadow = quality > 0
  light.shadow.mapSize.setScalar([512, 1024, 1536, 2048, 2048][quality])
  const radius = quality > 1 ? 25 : 16
  Object.assign(light.shadow.camera, {
    left: -radius,
    right: radius,
    top: radius,
    bottom: -radius,
    near: 0.1,
    far: 125,
  })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.normalBias = 0.012
  light.shadow.bias = -0.00015
  const fill = new T.HemisphereLight(
    night ? 0x91b6ff : 0xe0efff,
    0x9e9364,
    night ? 0.91 : cloudy ? 2.18 : 1.63,
  )
  root.add(light, light.target, fill)
  const ground = turf(root, c, o)
  const lake = ponds(root, c)
  const wave = pins(root, c)
  forest(root, c, quality)
  architecture(root, c, quality)
  const regionalMotion = regions(root, c, o)
  const rain = precipitation(root, c, o)
  return {
    update(dt, t, cam, activeHole, player) {
      if (stars) stars.position.copy(cam.position)
      sky.visible = Boolean(skyTex.image?.width)
      sky.position.copy(cam.position)
      sky.scale.set(-cam.far * 0.63, cam.far * 0.68, cam.far * 0.63)
      sky.rotation.y = c.theme === 0 && !dusk ? 0.92 : 0.9 + 0.002 * t
      sky.position.y -= cam.far * (dusk ? 0.052 : c.theme === 0 ? -0.004 : 0.013)
      hills.position.set(cam.position.x, min(cam.position.y, 10) - 5, cam.position.z)
      const center = cam.position.y - c.height(cam.position.x, cam.position.z) > 10 ? player : cam.position
      light.target.position.set(roundTenth(center.x), c.height(center.x, center.z), roundTenth(center.z))
      light.position.copy(light.target.position).add(sunDelta)
      if (weather === 4) fill.intensity = sin(t * 2.89) + sin(t * 3.7) > 1.94 ? 5.6 : 1.52
      ground.update(t, cam)
      lake(t)
      wave(t, cam)
      rain(cam, dt)
      regionalMotion(t)
    },
    dispose() {
      disposed = true
      root.removeFromParent()
      const trash = new Set([probe, skyTex])
      root.traverse((m) => {
        if (m.geometry) trash.add(m.geometry)
        if (m.isInstancedMesh) trash.add(m)
        if (m.material) {
          trash.add(m.material)
          for (const t of Object.values(m.material)) if (t?.isTexture) trash.add(t)
        }
      })
      if (scene.environment === probe) scene.environment = null
      ground.dispose()
      light.shadow.dispose()
      for (const t of trash) t?.dispose()
    },
  }
}
const roundTenth = (n) => Math.round(n * 10) * 0.1
