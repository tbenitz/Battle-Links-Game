import { prepareTour } from './tour.js'
import { loadGrove } from './land-forest.js'
import * as T from 'three'
import { buildWorld } from './world.js'
import { makeGolfer, makeCart, makeHands } from './models.js'
import { dist, clamp, category, pcolors, yawTo } from './rules.js'
import { strike, stepBall, ballAt } from './physics.js'

const V = T.Vector3,
  pi = Math.PI
const basic = (opts) => new T.MeshBasicMaterial({ toneMapped: false, ...opts })
const pos = (obj, p, y = 0) => obj.position.set(p.x, p.y + y, p.z)
const set = (obj, x, y, z, yaw, pitch = 0, roll = 0) => {
  obj.position.set(x, y, z)
  obj.rotation.set(pitch, yaw, roll, 'YXZ')
}
const iconPath = [
  'M10 40 L29 9 L29 35 M29 10 L46 17 L30 23 M13 43 Q24 50 40 41',
  'M12 12 L28 26 L12 40 M29 12 L45 26 L29 40',
  'M27 8 L44 14 Q44 37 27 44 Q10 37 10 14 Z',
  'M32 6 L11 30 L25 30 L20 46 L43 22 L28 22 Z',
  'M8 29 L13 17 H40 L46 29 V37 H8 Z M16 36 L16 42 M38 36 L38 42 M14 29 H19 M34 29 H40',
]
function rewardTexture(n) {
  const s = document.createElement('canvas')
  s.width = s.height = 128
  const g = s.getContext('2d')
  g.scale(2.4, 2.4)
  g.lineJoin = 'round'
  g.lineCap = 'round'
  g.fillStyle = '#0c2232'
  g.beginPath()
  g.arc(26.66, 26.66, 25, 0, 2 * pi)
  g.fill()
  const color = '#' + pcolors[n].toString(16).padStart(6, '0')
  g.strokeStyle = color
  g.lineWidth = 3
  g.stroke()
  g.stroke(new Path2D(iconPath[n]))
  let tex = new T.CanvasTexture(s)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
function dimples() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const g = c.getContext('2d')
  g.fillStyle = 'white'
  g.fillRect(0, 0, 256, 128)
  for (let j = 0; j < 18; j++)
    for (let i = 0; i < 32; i++) {
      const x = i * 8 + (j % 2) * 4,
        y = j * 7 + 3,
        grad = g.createRadialGradient(x + 1, y + 1, 1, x, y, 3.6)
      grad.addColorStop(0, '#999')
      grad.addColorStop(1, '#fff')
      g.fillStyle = grad
      g.fillRect(x - 4, y - 4, 8, 8)
    }
  return new T.CanvasTexture(c)
}

export async function createView(match, canvas, forceGL = false) {
  // Do not expose an untextured fairway between the loader and the first frame.
  T.Cache.enabled = true
  const { theme, time, quality } = match.o
  const maps = [
    'sod',
    'tour-light',
    'tour-dark',
    time !== 1 ? 'land-dusk' : theme === 0 ? 'resort' : 'land-sky',
  ]
  if (quality) maps.push('sod-normal')
  if (theme !== 2 && theme !== 3) maps.push('ash', 'elm', 'fir')
  const assets = Promise.all([
    prepareTour(),
    loadGrove(theme),
    ...maps.map(async (name) => {
      const url = new URL('../assets/' + name + '.webp', import.meta.url).href
      try {
        await new T.ImageLoader().loadAsync(url)
      } catch (e) {
        console.warn('Texture unavailable', name)
      }
    }),
  ])
  let r
  const options = {
    canvas,
    antialias: match.o.quality > 1,
    powerPreference: 'high-performance',
    alpha: false,
  }
  if (!forceGL && match.o.engine !== 1 && navigator.gpu) {
    try {
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })
      if (adapter && !adapter.isFallbackAdapter && !adapter.info?.isFallbackAdapter) {
        const { WebGPURenderer } = await import('../vendor/three.webgpu.min.js')
        r = new WebGPURenderer(options)
        await r.init()
      }
    } catch (e) {
      console.warn('WebGPU initialization', e)
      r = null
    }
  }
  if (!r) r = new T.WebGLRenderer(options)
  // A software rasterizer benefits from cheaper materials and fewer pixels.
  if (r.isWebGLRenderer) {
    const gl = r.getContext(),
      ext = gl.getExtension('WEBGL_debug_renderer_info')
    if (
      ext &&
      /swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) &&
      match.o.quality < 2
    ) {
      match.software = true
    }
  }
  r.shadowMap.enabled = match.o.quality > 0 && !match.software
  r.shadowMap.type = T.PCFShadowMap
  r.toneMapping = T.ACESFilmicToneMapping
  r.toneMappingExposure = 1
  await assets
  const view = new View(match, r)
  // Three posts cached image callbacks on the following task.
  await new Promise((resolve) => setTimeout(resolve, 0))
  return view
}
class View {
  constructor(match, r) {
    const g = (this.g = match)
    this.r = r
    this.scene = new T.Scene()
    this.rigCamera = new T.PerspectiveCamera()
    this.camera = new T.PerspectiveCamera(56, 1, 0.045, 1400)
    this.scene.add(this.camera)
    this.world = buildWorld(this.scene, g.c, g.software ? { ...g.o, quality: 0 } : g.o, r)
    this.camera.add((this.hands = makeHands(g.me.color)))
    this.reset = true
    this.elapsed = 0
    this.mode = 1
    this.beforeGun = 1
    this.zoom = false
    this.replay = -1
    this.photo = null
    this.cinematic = g.o.flight === 1
    this.res = g.software ? 0.6 : [0.7, 0.94, 1, 1.2, 1.55][g.o.quality]
    this.resMax = this.res
    this.resize()
    const ballGeo = new T.SphereGeometry(0.02135, 24, 16),
      bump = dimples()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d'),
      shade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    shade.addColorStop(0, '#11160efa')
    shade.addColorStop(0.48, '#10170d9a')
    shade.addColorStop(1, '#12180900')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, 64, 64)
    const contactMap = new T.CanvasTexture(canvas)
    const diskGeo = new T.CircleGeometry(1, 22),
      haloGeo = new T.SphereGeometry(1, 16, 10)
    this.actors = g.players.map((p) => {
      const model = makeGolfer(p.color, p.id),
        cart = makeCart(p.cart.type, p.color)
      const ball = new T.Mesh(
        ballGeo,
        new T.MeshStandardMaterial({
          color: p.id ? p.color : 0xffffff,
          bumpMap: bump,
          bumpScale: 0.00032,
          roughness: 0.36,
          emissive: p.id ? 0x090909 : 0x555555,
        }),
      )
      ball.castShadow = true
      const shadow = new T.Mesh(
        diskGeo,
        basic({ transparent: true, opacity: 0.5, color: 0x111f1d, depthWrite: false }),
      )
      shadow.rotation.x = -pi / 2
      const contact = new T.Group()
      const patch = new T.Mesh(
        new T.PlaneGeometry(1.55, 0.93),
        basic({ map: contactMap, transparent: true, opacity: 0.62, depthWrite: false }),
      )
      patch.rotation.x = -pi / 2
      contact.add(patch)
      if (!r.shadowMap.enabled) {
        // Soft directional ground shadows on low-end devices.
        const length = new T.Mesh(
          new T.PlaneGeometry(2.6, 0.75),
          basic({ map: contactMap, transparent: true, opacity: 0.5, depthWrite: false }),
        )
        length.rotation.x = -pi / 2
        const sun = new T.Group()
        sun.add(length)
        length.position.x = -0.65
        contact.add(sun)
      }
      model.add(contact)
      const aura = new T.Mesh(
        haloGeo,
        basic({ transparent: true, opacity: 0.2, depthWrite: false, color: 0x64e7ff, wireframe: true }),
      )
      this.scene.add(model, cart, ball, shadow, aura)
      return { model, cart, ball, shadow, aura, contact }
    })
    g.golferZones = (p) => this.actors[p.id].model.userData.hitZones(p, g.time)
    this.rewardMats = pcolors.map(
      (col, i) => new T.SpriteMaterial({ map: rewardTexture(i), toneMapped: false }),
    )
    this.rewardGroup = new T.Group()
    this.scene.add(this.rewardGroup)
    this.effects = new T.Group()
    this.scene.add(this.effects)
    this.echoes = new T.Group()
    this.scene.add(this.echoes)
    const trailMaterial = new T.LineBasicMaterial({
      color: 0xfcffac,
      transparent: true,
      opacity: 0.82,
      toneMapped: false,
    })
    const curve = new T.BufferGeometry()
    curve.setAttribute('position', new T.BufferAttribute(new Float32Array(3 * 260), 3))
    this.trail = new T.Line(curve, trailMaterial)
    this.scene.add(this.trail)
    this.trail.frustumCulled = false
    this.preview = new T.InstancedMesh(
      new T.SphereGeometry(1, 6, 5),
      basic({ color: 0xecff83, transparent: true, opacity: 0.83 }),
      40,
    )
    this.preview.frustumCulled = false
    this.scene.add(this.preview)
    this.since = 0
    this.frames = 0
  }
  resize() {
    this.r.setPixelRatio(Math.min(this.res, devicePixelRatio, 2160 / innerWidth))
    this.r.setSize(innerWidth, innerHeight, false)
    this.camera.aspect = innerWidth / innerHeight
    this.camera.updateProjectionMatrix()
  }
  togglePhoto() {
    const cam = this.camera
    if (this.photo) this.photo = null
    else {
      const e = new T.Euler().setFromQuaternion(cam.quaternion, 'YXZ')
      this.photo = { position: cam.position.clone(), yaw: e.y, pitch: e.x }
    }
  }
  cycle() {
    const p = this.g.me
    if (this.g.follow || this.replay >= 0) this.cinematic = !this.cinematic
    else this.mode = (this.mode + 1) % (p.drive ? 2 : 3)
  }
  fly(dt, k) {
    const h = this.photo,
      speed = dt * (k.sprint ? 50 : 11)
    h.position.addScaledVector(this.camera.getWorldDirection(new V()), (k.forward - k.back) * speed)
    h.position.addScaledVector(new V(Math.cos(h.yaw), 0, -Math.sin(h.yaw)), (k.right - k.left) * speed)
    h.position.y = clamp(
      h.position.y + (k.jump - k.crouch) * speed,
      this.g.c.height(h.position.x, h.position.z) + 0.25,
      250,
    )
  }
  rig(dt) {
    if (this.wasDriving && !this.g.me.drive) this.mode = this.walkMode || 0
    if (!this.g.me.drive && this.g.me.gun >= 0 && !this.gunView) {
      this.beforeGun = this.mode
      this.mode = 0
      this.gunView = true
    } else if (this.gunView && (this.g.me.drive || this.g.me.gun < 0)) {
      this.mode = this.g.me.drive ? 1 : this.beforeGun
      this.gunView = false
    }
    this.wasDriving = this.g.me.drive
    const g = this.g,
      p = g.me,
      c = this.camera,
      cam = this.rigCamera,
      v = p.cart
    let yaw = p.yaw,
      pitch = p.pitch,
      fov = 56,
      shot = this.replay >= 0 || g.follow > 0
    this.finishPose = this.replay < 0 && shot && this.mode === 1 && p.swing >= 0.32 && p.swing < 0.77
    if (this.finishPose) shot = false
    let b = p.b
    if (this.replay >= 0) {
      b = g.lastPath[Math.min(g.lastPath.length - 1, Math.floor(this.replay))]
      this.replay += dt * 55
      if (this.replay >= g.lastPath.length) this.replay = -1
    }
    this.focus = b
    let third = this.mode === 1,
      top = this.mode === 2
    if (this.photo) {
      const q = this.photo
      cam.position.copy(q.position)
      cam.rotation.set(q.pitch, q.yaw, 0, 'YXZ')
    } else if (shot) {
      const y = g.flightYaw ?? yaw,
        putt = p.lastClub === 13
      let h = b.y - g.c.height(b.x, b.z),
        back = putt ? 2.2 : clamp(3.6 + h * 0.25, 3.6, 10)
      const lateral = this.cinematic ? back * 0.86 : 0
      let x = b.x + Math.sin(y) * back + Math.cos(y) * lateral,
        z = b.z + Math.cos(y) * back - Math.sin(y) * lateral
      const above = putt ? 1.22 : 2.0 + Math.max(0, h) * 0.15
      cam.position.set(x, Math.max(b.y + above, g.c.height(x, z) + 1.4), z)
      cam.lookAt(b.x - Math.sin(y) * back * 0.27, b.y + 0.2, b.z - Math.cos(y) * back * 0.27)
      fov = this.cinematic ? 43 : 60
    } else if (p.drive) {
      if (third) {
        const x = v.x + 5.8 * Math.sin(yaw),
          z = v.z + 5.8 * Math.cos(yaw)
        set(cam, x, Math.max(v.y + 3.05, g.c.height(x, z) + 1), z, yaw, -0.28 + v.pitch * 0.4)
      } else {
        const offset = new V(-0.285, 1.4, -0.025).applyEuler(new T.Euler(v.pitch, yaw, v.roll, 'YXZ'))
        set(
          cam,
          v.x + offset.x,
          v.y + offset.y,
          v.z + offset.z,
          yaw + (this.look || 0),
          pitch + v.pitch * 0.67,
          v.roll * 0.45,
        )
      }
      fov = 73
    } else {
      let back = 0,
        up = p.slide ? 0.87 : p.crouch ? 1.08 : 1.62,
        side = 0
      if (top) {
        back = 2
        up = dist(p.b, g.hole.pin) < 6 ? 5 : 11
        pitch = -1.15
      } else if (third) {
        back = p.address ? 3.35 : 3.9
        up = p.crouch ? 1.8 : p.address ? 1.61 : 2.28
        side = p.address ? 0.12 : 0.38
        pitch = p.address ? -0.213 + (this.finishPose ? (0.1 * (p.swing - 0.32)) / 0.45 : 0) : pitch - 0.17
      } else if (p.address || p.swing >= 0) {
        back = 2.55
        up = 1.45
      } else {
        up += Math.sin(this.elapsed * 13) * Math.min(0.027, p.speed * 0.004)
        fov = 68
      }
      let x = p.x + back * Math.sin(yaw) + side * Math.cos(yaw),
        z = p.z + back * Math.cos(yaw) - side * Math.sin(yaw)
      set(cam, x, Math.max(g.c.height(x, z) + 0.55, p.y + up), z, yaw, pitch)
      if (this.zoom && !top) {
        fov = p.address ? 42 : 36
        if (p.address) cam.rotation.x -= 0.077
      }
    }
    // Lock the chase rig to the moving ball. Filtering the whole position
    // would leave the ball behind the camera during steep descents.
    const alpha = this.photo || this.reset || shot ? 1 : 1 - Math.exp(-dt * (p.address || p.drive ? 16 : 26))
    if (c.position.distanceTo(cam.position) > 19 || this.reset) c.position.copy(cam.position)
    else c.position.lerp(cam.position, alpha)
    c.quaternion.slerp(cam.quaternion, this.reset || this.photo || shot ? 1 : 1 - Math.exp(-dt * 35))
    c.fov += (fov - c.fov) * alpha
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    this.reset = false
    this.hands.visible = !this.photo && !shot && !p.done && !p.drive && !third && !top
    this.actors[0].model.visible = !!(this.photo || third || top || shot || p.done)
  }
  aim() {
    const g = this.g,
      p = g.me,
      b = p.b
    this.preview.visible = !!(
      p.address &&
      !p.done &&
      !this.photo &&
      this.replay < 0 &&
      !g.follow &&
      p.swing < 0 &&
      (g.o.assist || this.zoom)
    )
    if (!this.preview.visible || this.elapsed < this.nextPreview) return
    this.nextPreview = this.elapsed + 0.075
    const clone = ballAt(g.c, b.x, b.z),
      power = p.charging || p.timing ? p.charge : g.target
    strike(
      g.c,
      clone,
      g.adjustedShot(p, {
        yaw: p.yaw,
        power,
        club: p.club,
        spin: p.spin,
        curve: p.curve,
        calm: !!p.fx[2],
        boost: p.club === 13 ? 1 : (p.fx[0] ? 1.25 : 1) * (g.chaos ? 1.14 : 1),
      }),
    )
    let n = 0,
      mat = new T.Matrix4()
    for (let i = 0; i < 200 && clone.moving && n < 40; i++) {
      stepBall(g.c, clone, null, g.wind, 1 / 60)
      if (i % (p.club === 13 ? 4 : 3)) continue
      const s = dist(clone, b)
      if (s < 0.15) continue
      const size = clamp(0.007 + 0.002 * s, 0.008, 0.14)
      mat.makeScale(size, size, size).setPosition(clone.x, clone.y + 0.018, clone.z)
      this.preview.setMatrixAt(n++, mat)
    }
    this.preview.count = n
    this.preview.instanceMatrix.needsUpdate = true
  }
  actorsFrame(dt) {
    const g = this.g,
      t = this.elapsed,
      c = this.camera
    const focus = g.follow || this.replay >= 0 ? this.focus : g.me
    const dx = focus.x - c.position.x,
      dz = focus.z - c.position.z
    // Cull only objects crossing the camera-to-ball segment. In particular,
    // a cart left behind a wedge shot must not fill the whole screen.
    function obstructs(item, r) {
      const ax = item.x - c.position.x,
        az = item.z - c.position.z
      const f = clamp((ax * dx + az * dz) / (dx * dx + dz * dz || 1), 0, 1)
      return (ax - f * dx) ** 2 + (az - f * dz) ** 2 < r * r
    }
    for (const p of g.players) {
      const { model, cart, ball, shadow, aura, contact } = this.actors[p.id],
        v = p.cart,
        b = p.id ? p.b : this.focus
      const distance = dist(c.position, p)
      if (p.id)
        model.visible =
          !p.out && distance < 195 && (!p.done || g.time - p.end < 2.4) && (!p.fx[16] || distance < 5)
      if (p.id && dist(c.position, g.torso(p)) < 0.66 && !this.photo) model.visible = false
      cart.visible = !p.out && dist(c.position, v) < 200
      if (!this.photo && (p.id || !g.me.drive) && obstructs(v, 1.67)) {
        cart.visible = false
        if (p.drive) model.visible = false
      }
      if (!this.photo && p.id && (g.me.address || g.follow) && obstructs(p, 1.15)) model.visible = false
      if (!this.photo && !p.id && g.follow && !this.finishPose && obstructs(p, 0.5)) model.visible = false
      contact.visible = !p.drive && !p.air && distance < 38
      contact.position.set(p.address ? -0.81 : -0.075, 0.016, -0.05)
      contact.rotation.y = p.address ? pi / 2 : 0
      if (contact.children[1]) contact.children[1].rotation.y = -0.51 - p.yaw - contact.rotation.y
      pos(model, p)
      model.rotation.set(p.drive ? v.pitch : 0, p.yaw, p.drive ? v.roll : 0, 'YXZ')
      const state = {
        ...p,
        time: t,
        setupTime: p.id && p.address && p.gun < 0 ? Math.max(0, p.delay - g.windupTime(p)) : 0,
        dt,
        distance,
        steer: v.steer,
        celebrate: p.done,
        stun: p.down > 0,
        collect: p.collect > 0,
      }
      if (g.windingUp(p) || (model.visible && (distance < 32 || this.frames % 3 === 0)))
        model.userData.pose(state)
      if (!p.id && this.hands.visible) this.hands.userData.pose(state)
      set(cart, v.x, v.y, v.z, v.yaw, v.pitch, v.roll)
      if (cart.visible)
        cart.userData.pose({ time: t, dt, distance: dist(c.position, v), speed: v.speed, steer: v.steer })
      ball.visible = !p.out && (!p.b.holed || (!p.id && this.replay >= 0))
      pos(ball, b)
      const gap = c.position.distanceTo(ball.position)
      const scale = p.id ? clamp(gap / 11, 1, 4) : clamp(gap * 0.56, 1.2, 7)
      ball.scale.setScalar(scale)
      if (!p.id && !p.b.moving) ball.position.y += 0.006
      const floor = g.c.height(b.x, b.z)
      shadow.position.set(b.x, floor + 0.011, b.z)
      shadow.scale.setScalar(0.038 * scale)
      shadow.visible = ball.visible
      aura.visible = !!p.fx[15] && (!p.id || model.visible)
      pos(aura, p, 1)
      aura.scale.setScalar(p.drive ? 1.86 : 1.22)
    }
    const path = g.lastPath,
      line = this.trail
    line.visible = !!(g.follow || this.replay >= 0)
    if (line.visible) {
      let end = this.replay >= 0 ? Math.floor(this.replay) : path.length,
        count = Math.min(260, end)
      for (let i = 0; i < count; i++) {
        const a = path[end - count + i]
        line.geometry.attributes.position.setXYZ(i, a.x, a.y, a.z)
      }
      line.geometry.attributes.position.needsUpdate = true
      line.geometry.setDrawRange(0, count)
    }
  }
  effectsFrame() {
    const g = this.g,
      children = this.rewardGroup.children
    for (let i = 0; i < Math.max(children.length, g.lootList.length); i++) {
      const item = g.lootList[i]
      if (!children[i]) this.rewardGroup.add(new T.Sprite(this.rewardMats[0]))
      const a = children[i]
      a.visible = item?.active && dist(g.me, item) < 105
      if (!a.visible) continue
      a.material = this.rewardMats[category(item.id)]
      a.scale.setScalar(0.84 + 0.035 * Math.sin(this.elapsed * 3 + i))
      pos(a, item, 0.12 * Math.sin(this.elapsed * 2.3 + i))
    }
    let i = 0
    for (let list of [g.shots, g.flashes])
      for (const s of list) {
        let a = this.effects.children[i++]
        if (!a) {
          a = new T.Mesh(new T.IcosahedronGeometry(1, 1), basic({ transparent: true, depthWrite: false }))
          this.effects.add(a)
        }
        pos(a, s)
        a.visible = true
        a.material.color.setHex(s.color)
        a.material.wireframe = !!s.size
        a.material.opacity = s.size ? s.life * 2 : 1
        a.scale.setScalar(s.size ? s.size * (1 - s.life * 2) : 0.065)
      }
    for (; i < this.effects.children.length; i++) this.effects.children[i].visible = false
    for (i = 0; i < g.decoys.length; i++) {
      let a = this.echoes.children[i]
      if (!a) {
        a = makeGolfer(0x3bffdf)
        this.echoes.add(a)
        const mat = basic({ color: 0x28fff0, transparent: true, opacity: 0.36, wireframe: true })
        a.traverse((x) => {
          if (x.isMesh) x.material = mat
        })
      }
      a.visible = true
      pos(a, g.decoys[i])
      a.rotation.y = this.elapsed
    }
    for (; i < this.echoes.children.length; i++) this.echoes.children[i].visible = false
  }
  project(p, dy) {
    const v = new V(p.x, p.y + dy, p.z).project(this.camera)
    return { x: ((1 + v.x) * innerWidth) / 2, y: ((1 - v.y) * innerHeight) / 2, behind: v.z > 1 || v.z < -1 }
  }
  draw(dt) {
    this.frames++
    this.elapsed += dt
    this.since += dt
    if (this.since > 2.5) {
      const fps = this.frames / this.since
      if (this.g.o.quality < 4 && this.elapsed > 4) {
        const res = clamp(this.res + (fps < 26 ? -0.08 : fps > 48 ? 0.04 : 0), 0.6, this.resMax)
        if (res !== this.res) {
          this.res = res
          this.resize()
        }
      }
      this.frames = this.since = 0
    }
    this.rig(dt)
    this.actorsFrame(dt)
    this.effectsFrame()
    this.aim()
    this.world.update(dt, this.elapsed, this.camera, this.g.index, this.g.me)
    this.r.render(this.scene, this.camera)
  }
  dispose() {
    if (this.r.isWebGPURenderer) this.r.onDeviceLost = () => {}
    this.world.dispose()
    const trash = new Set(this.rewardMats)
    this.scene.traverse((o) => {
      if (o.geometry) trash.add(o.geometry)
      if (o.skeleton) trash.add(o.skeleton)
      if (o.material) trash.add(o.material)
      if (o.isInstancedMesh) trash.add(o)
    })
    for (const m of trash) {
      m.map?.dispose()
      m.bumpMap?.dispose()
      m.dispose()
    }
    this.r.dispose()
  }
}
