import { themes, hex, dist, clamp, category, pcolors } from './rules.js'
import { WIDTH, course } from './land-course.js'

const TAU = Math.PI * 2,
  ink = '#091622',
  lime = '#c4ff34',
  ice = '#eff9ff',
  cyan = '#53dbff'
const ground = {
  rough: [35, 83, 78],
  deep: [23, 65, 65],
  fairway: [81, 151, 96],
  tee: [145, 197, 97],
  green: [166, 207, 92],
  sand: [229, 190, 125],
  water: [18, 108, 153],
  ice: [129, 185, 199],
  path: [132, 151, 143],
  bridge: [187, 156, 124],
  ob: [13, 34, 47],
}
function line(g, x, y, u, v, color, w = 1) {
  g.beginPath()
  g.moveTo(x, y)
  g.lineTo(u, v)
  g.strokeStyle = color
  g.lineWidth = w
  g.stroke()
}
function disc(g, x, y, r, fill, stroke, width = 2) {
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = width
    g.stroke()
  }
}
function label(g, text, x, y, size, color = ice, align = 'left', weight = 700) {
  g.textAlign = align
  g.textBaseline = 'middle'
  g.font = weight + ' ' + size + 'px Barlow, sans-serif'
  g.fillStyle = color
  g.fillText(text, x, y)
}
function shape(g, verts, color, border, w = 2) {
  g.beginPath()
  for (const [x, y] of verts) g.lineTo(x, y)
  g.closePath()
  g.fillStyle = color
  g.fill()
  if (border) {
    g.lineWidth = w
    g.strokeStyle = border
    g.stroke()
  }
}

// Cache only the visible lane and the active hole. The terrain sample, pin,
// bridge and obstacle coordinates are shared with the physics engine.
const cache = new Map(),
  canvasRegion = new WeakMap()
const workerSide = typeof document === 'undefined' && typeof self !== 'undefined'
const makeCanvas = () => (workerSide ? new OffscreenCanvas(1, 1) : document.createElement('canvas'))
function bake(c, h) {
  const x0 = h.tee.x - WIDTH / 2,
    z0 = Math.min(h.pin.z, h.tee.z) - 55
  const width = WIDTH,
    height = h.length + 110,
    coarse = makeCanvas()
  coarse.width = Math.round(width * 2)
  coarse.height = Math.round(height * 2)
  const ctx = coarse.getContext('2d'),
    im = ctx.createImageData(coarse.width, coarse.height)
  let i = 0
  for (let j = 0; j < coarse.height; j++) {
    const z = z0 + (j * height) / coarse.height
    for (let k = 0; k < coarse.width; k++) {
      const x = x0 + (k * width) / coarse.width,
        { s, y } = c.sample(x, z)
      const color = ground[s] || ground.rough
      const stripe = s === 'fairway' && Math.sin((x * 0.47 + z) * 0.64) > 0 ? 0.09 : 0
      const contour = s !== 'water' && Math.abs(y - Math.round(y)) < 0.034 ? -0.081 : 0
      const shade = 1 + clamp(y * 0.028, -0.16, 0.16) + stripe + contour
      const edge =
        clamp((53 - Math.abs(x - h.tee.x)) * 0.14, 0, 1) *
        clamp(Math.min(z - z0 - 2, z0 + height - z - 2) * 0.036, 0, 1)
      im.data[i++] = color[0] * shade
      im.data[i++] = color[1] * shade
      im.data[i++] = color[2] * shade
      im.data[i++] = edge * 255
    }
  }
  ctx.putImageData(im, 0, 0)
  const img = makeCanvas(),
    resolution = 3
  img.width = width * resolution
  img.height = height * resolution
  const g = img.getContext('2d')
  g.scale(resolution, resolution)
  g.drawImage(coarse, 0, 0, width, height)
  for (const o of c.obstacles) {
    const x = o.x - x0,
      z = o.z - z0
    if (x < 0 || x > width || z < 0 || z > height) continue
    g.globalAlpha = clamp(Math.min(x, width - x, z, height - z) * 0.12, 0, 1)
    if (o.type === 'tree') {
      const r = o.crown * 0.87
      disc(g, x + r * 0.34, z + r * 0.42, r, '#07191e59')
      disc(g, x, z, r, '#104339', '#568a60', 0.25)
      disc(g, x - r * 0.22, z - r * 0.26, r * 0.63, '#285f44')
      disc(g, x - r * 0.38, z - r * 0.52, r * 0.27, '#447b50')
    } else if (o.type === 'building') {
      g.fillStyle = '#182733'
      g.fillRect(x - 8, z - 12, 16, 24)
      g.fillStyle = '#adb7b3'
      g.fillRect(x - 7, z - 11, 14, 22)
      g.fillStyle = '#546c72'
      g.fillRect(x, z - 11, 7, 22)
      g.fillStyle = '#e0d0a4'
      g.fillRect(x - 8, z - 3, 16, 6)
    } else disc(g, x, z, o.r, '#5c7471', '#98a19a', 0.32)
  }
  return { img, x0, z0, width, height }
}

// Keep the main thread free during the more expensive elevation sampling.
// The worker regenerates only deterministic hole data, never the 3D scene.
if (workerSide)
  self.onmessage = ({ data: { seed, count, theme, index } }) => {
    const c = course(seed, count, theme)
    const result = bake(c, c.holes[index])
    result.img = result.img.transferToImageBitmap()
    self.postMessage(result, [result.img])
  }
function terrain(c, h, canvas, m, big) {
  canvasRegion.set(canvas, h)
  if (cache.has(h)) {
    const entry = cache.get(h)
    if (!entry.result) entry.pending.set(canvas, { m, big })
    return entry.result
  }
  if (cache.size >= 2) {
    const [key, old] = cache.entries().next().value
    old.worker?.terminate()
    old.result?.img.close?.()
    cache.delete(key)
  }
  const entry = { pending: new Map([[canvas, { m, big }]]) }
  cache.set(h, entry)
  if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') {
    try {
      const worker = (entry.worker = new Worker(new URL('./map.js', import.meta.url), { type: 'module' }))
      const ready = ({ data }) => {
        worker.terminate()
        entry.worker = null
        entry.result = data
        for (const [target, { m, big }] of entry.pending) {
          if (
            canvasRegion.get(target) === h &&
            m.c === c &&
            (big ? m.hole === h : Math.round(m.me.x / WIDTH) === h.index)
          )
            drawMap(target, m, big)
        }
        entry.pending.clear()
      }
      worker.onmessage = ready
      worker.onerror = (e) => {
        e.preventDefault()
        ready({ data: bake(c, h) })
      }
      worker.postMessage({ seed: c.seed, count: c.holes.length, theme: c.theme, index: h.index })
      return null
    } catch {
      entry.worker?.terminate()
    }
  }
  entry.pending.clear()
  return (entry.result = bake(c, h))
}

function pinLabel(g, name, x, y) {
  g.fillStyle = '#0a1729bb'
  g.fillRect(x - 22, y - 12, 44, 24)
  label(g, name, x, y, 15, ice, 'center')
}

function preview(g, h) {
  const edges = [[], []]
  for (let d = 0; d <= h.length; d += 4) {
    const z = h.tee.z + d * h.dir,
      x = h.center(z)
    edges[0].push([x - h.width(z), z])
    edges[1].push([x + h.width(z), z])
  }
  shape(g, edges[0].concat(edges[1].reverse()), '#3d7659')
  disc(g, h.pin.x, h.pin.z, 12, '#99c75e')
  g.fillStyle = '#14639d'
  g.beginPath()
  const p = h.pond
  g.ellipse(p.x, p.z, p.rx, p.rz, 0, 0, TAU)
  g.fill()
}

function cart(g, x, y) {
  g.save()
  g.translate(x, y)
  disc(g, 0, 0, 15, ink, cyan, 2.5)
  line(g, -7, -7, 5, -7, cyan, 2.6)
  line(g, -5, -7, -4, 2, cyan, 2)
  line(g, 4, -7, 7, 2, cyan, 2)
  line(g, -8, 2, 8, 2, cyan, 3)
  disc(g, -5, 6, 2.4, cyan)
  disc(g, 5, 6, 2.4, cyan)
  g.restore()
}
function flag(g, x, y, small = false) {
  g.save()
  g.translate(x, y)
  if (small) g.scale(0.75, 0.75)
  line(g, 0, 1, 0, -28, ink, 6)
  line(g, 0, 1, 0, -28, ice, 3)
  shape(
    g,
    [
      [0, -30],
      [23, -23],
      [0, -15],
    ],
    '#ff5d43',
    ink,
  )
  disc(g, 0, 0, 4, ice, ink)
  g.restore()
}
function pickup(g, x, y, col, r) {
  shape(
    g,
    [
      [x, y - r],
      [x + r, y],
      [x, y + r],
      [x - r, y],
    ],
    col,
    ink,
    2,
  )
}
function player(g, x, y, a, size = 1) {
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.scale(size, size)
  shape(
    g,
    [
      [0, -16],
      [12, 12],
      [0, 7],
      [-12, 12],
    ],
    lime,
    ink,
    3,
  )
  g.restore()
}
function golfball(g, x, y) {
  disc(g, x, y, 10, ink, ice, 2)
  disc(g, x, y, 6.25, ice)
  disc(g, x + 2, y + 2, 2, '#bed5e1')
}
function key(g, m, angle) {
  const h = m.hole,
    me = m.me,
    b = me.b
  g.fillStyle = ink
  g.fillRect(0, 0, 1200, 86)
  g.fillRect(0, 576, 1200, 84)
  line(g, 0, 86, 1200, 86, '#27444e')
  line(g, 0, 576, 1200, 576, '#27444e')
  label(g, String(h.index + 1).padStart(2, '0'), 32, 42, 42, lime)
  label(g, themes[m.o.theme].toUpperCase(), 101, 29, 22)
  label(
    g,
    'PAR ' +
      h.par +
      '     /     ' +
      h.length +
      ' m     /     ' +
      (h.pinY >= h.teeY ? '+' : '') +
      (h.pinY - h.teeY).toFixed(1) +
      ' m elevation',
    101,
    59,
    18,
    '#a4bbca',
    'left',
    500,
  )
  const w = m.wind
  const dir = angle + Math.atan2(w.z, w.x) + Math.PI / 2
  g.save()
  g.translate(977, 43)
  g.rotate(dir)
  disc(g, 0, 0, 22, '#132d3c', '#36545c')
  line(g, 0, -12, 0, 12, ice, 3)
  line(g, 0, -12, -7, -4, ice, 3)
  line(g, 0, -12, 7, -4, ice, 3)
  g.restore()
  label(g, 'WIND', 1016, 30, 15, '#a4bbca')
  label(g, Math.hypot(w.x, w.z).toFixed(1) + ' m/s', 1016, 56, 23)
  label(g, 'TO PIN', 808, 30, 15, '#a4bbca')
  label(g, dist(b, h.pin).toFixed(1) + ' m', 808, 56, 23, lime)
  player(g, 44, 618, 0, 0.91)
  label(g, 'You', 68, 618, 20)
  golfball(g, 172, 618)
  label(g, 'Ball   ' + Math.round(dist(me, b)) + ' m', 196, 618, 20)
  cart(g, 383, 618)
  label(g, 'Cart   ' + Math.round(dist(me, me.cart)) + ' m', 410, 618, 20)
  pickup(g, 609, 618, lime, 9)
  label(g, 'Pickup', 632, 618, 20)
  disc(g, 779, 618, 8, '#ff9064', ink)
  label(g, 'Rival', 800, 618, 20)
  g.fillStyle = '#e5be7d'
  g.fillRect(920, 610, 16, 16)
  label(g, 'Sand', 949, 618, 20)
  g.fillStyle = m.o.theme === 8 ? '#81b9c7' : '#126c99'
  g.fillRect(1061, 610, 16, 16)
  label(g, m.o.theme === 8 ? 'Ice' : 'Water', 1090, 618, 20)
}

export function drawMap(canvas, m, big = false) {
  const g = canvas.getContext('2d'),
    h = m.hole,
    me = m.me,
    b = me.b
  const w = big ? 1200 : 300,
    H = big ? 660 : 300,
    cx = w * 0.5,
    cy = H * 0.5
  const x = big ? h.tee.x : me.x,
    z = big ? (h.tee.z + h.pin.z) * 0.5 : me.z
  const angle = big ? -h.dir * Math.PI * 0.5 : me.yaw
  const scale = big ? Math.min(3.82, 1020 / h.length) : me.drive ? 2.45 : dist(me, h.pin) < 16 ? 6.8 : 3.75
  const C = Math.cos(angle) * scale,
    S = Math.sin(angle) * scale
  function pos(p, max = Infinity) {
    const u = (p.x - x) * C - (p.z - z) * S,
      v = (p.x - x) * S + (p.z - z) * C
    const t = Math.min(1, max / (Math.hypot(u, v) || 1))
    return [cx + u * t, cy + v * t]
  }
  g.save()
  g.setTransform(canvas.width / w, 0, 0, canvas.height / H, 0, 0)
  g.lineJoin = 'round'
  g.lineCap = 'round'
  g.fillStyle = '#0c2130'
  g.fillRect(0, 0, w, H)
  if (big) {
    for (let i = 0; i < w; i += 48) line(g, i, 86, i, 576, '#25404a66')
    for (let i = 90; i < 576; i += 48) line(g, 0, i, w, i, '#25404a66')
  }
  const lane = big ? h : m.c.holes[clamp(Math.round(me.x / WIDTH), 0, m.c.holes.length - 1)]
  const land = terrain(m.c, lane, canvas, m, big)
  g.save()
  g.translate(cx, cy)
  g.rotate(angle)
  g.scale(scale, scale)
  if (land) g.drawImage(land.img, land.x0 - x, land.z0 - z, land.width, land.height)
  else {
    g.translate(-x, -z)
    preview(g, lane)
  }
  g.restore()
  const [px, py] = pos(h.pin),
    [tx, ty] = pos(h.tee),
    [bx, by] = pos(b)
  if (m.o.mode === 3) {
    disc(g, px, py, m.ring * scale, null, '#ff805f', 4)
    g.beginPath()
    g.rect(0, 0, w, H)
    g.arc(px, py, m.ring * scale, 0, TAU)
    g.fillStyle = '#d840353a'
    g.fill('evenodd')
  }
  if (big) {
    const step = h.length > 220 ? 50 : 25
    for (let n = step; n < h.length - 12; n += step) {
      const a = px - n * scale
      line(g, a, 498, a, 512, '#76959f', 2)
      label(g, n + ' m', a, 533, 16, '#bbd1db', 'center')
    }
    pinLabel(g, 'TEE', tx, ty + 74)
    pinLabel(g, 'PIN', px, py + 74)
  }
  g.setLineDash([6, 8])
  line(g, bx, by, px, py, '#ffffffa3', 2.5)
  if (dist(me, b) > 4) line(g, ...pos(me), bx, by, lime, 2)
  g.setLineDash([])
  for (const item of m.lootList)
    if (item.active) {
      const [u, v] = pos(item)
      if (u >= 0 && u < w && v >= 0 && v < H) pickup(g, u, v, hex(pcolors[category(item.id)]), big ? 6 : 8)
    }
  const labels = []
  for (const p of m.players)
    if (p.id && !p.done && !p.out) {
      const [u, v] = pos(p)
      disc(g, u, v, big ? 7 : 8, hex(p.color), m.o.mode === 2 && p.id % 2 === 0 ? lime : ink, 2)
      if (big && dist(p, me) > 10 && !labels.some(([a, b]) => Math.abs(a - u) < 77 && Math.abs(b - v) < 26)) {
        labels.push([u, v])
        g.lineWidth = 3
        g.strokeStyle = ink
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.font = 'bold 16px Barlow, sans-serif'
        g.strokeText(p.name, u, v - 20)
        g.fillStyle = ice
        g.fillText(p.name, u, v - 20)
      }
    }
  if (!me.drive && (big || dist(me, me.cart) * scale < 136)) {
    const [a, b] = pos(me),
      [u, v] = pos(me.cart)
    const d = Math.hypot(u - a, v - b)
    if (d < 35 && d > 0) {
      const dx = (u - a) / d,
        dy = (v - b) / d
      line(g, u, v, a + dx * 39, b + dy * 39, cyan, 2)
      cart(g, a + dx * 39, b + dy * 39)
    } else cart(g, u, v)
  }
  if (big) {
    flag(g, px, py)
    if (dist(me, b) > 2) golfball(g, bx, by)
  } else {
    const vignette = g.createRadialGradient(cx, cy, 83, cx, cy, 151)
    vignette.addColorStop(0, '#09162200')
    vignette.addColorStop(1, '#091622a8')
    g.fillStyle = vignette
    g.fillRect(0, 0, w, H)
    flag(g, ...pos(h.pin, 116), true)
    if (dist(me, b) > 1.5) golfball(g, ...pos(b, 135))
    disc(g, cx, cy, 146, null, '#f0fffe63', 2)
    for (let i = 0; i < 36; i++) {
      const a = (i * TAU) / 36 + angle
      const r = i % 9 === 0 ? 132 : 140
      line(
        g,
        cx + Math.cos(a) * r,
        cy + Math.sin(a) * r,
        cx + Math.cos(a) * 146,
        cy + Math.sin(a) * 146,
        i % 9 === 0 ? ice : '#dce8e677',
        2,
      )
    }
  }
  const [u, v] = pos(me)
  if (!big) {
    g.fillStyle = '#eeffb222'
    g.beginPath()
    g.moveTo(cx, cy)
    g.arc(cx, cy, 78, -2.14, -1.0)
    g.fill()
  }
  player(g, u, v, angle - me.yaw, big ? 1 : 1.25)
  if (big) key(g, m, angle)
  g.restore()
}
