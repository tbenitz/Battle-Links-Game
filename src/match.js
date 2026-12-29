import { weapons, dist, clamp, yawTo, wrap, colors, names, term, styles } from './rules.js'
import { ballAt, plan, stepBall, strike, newCart, stepCart } from './physics.js'
import { stream } from './land-course.js'
import { Arena } from './battle.js'

const timers = [
  'slow',
  'paint',
  'frozen',
  'grace',
  'hit',
  'collect',
  'cd',
  'slide',
  'flinch',
  'think',
  'delay',
  'battleWait',
  'jumpDelay',
]
export class Match extends Arena {
  constructor(c, o, audio) {
    super(c, o, audio)
    this.players = Array.from({ length: 1 + o.rivals }, (_, id) => ({
      id,
      name: names[id],
      color: colors[id || o.color],
      style: (id + 6) % 7,
      out: false,
      results: [],
      stats: {
        longest: 0,
        drives: 0,
        fairways: 0,
        putts: 0,
        puttsIn: 0,
        water: 0,
        ob: 0,
        tags: 0,
        recoveries: 0,
        pickups: 0,
        travel: 0,
      },
    }))
    this.me = this.players[0]
    this.begin(0)
  }
  begin(index) {
    this.index = index
    this.hole = this.c.holes[index]
    this.time = 0
    this.started = false
    this.fast = false
    this.threat = null
    this.nextCounter = 0
    this.complete = false
    this.rand = stream(this.c.seed + 'match' + index)
    this.until = 0
    this.lastPath = []
    this.follow = 0
    this.finishers = 0
    this.ring = this.hole.length + 50
    const angle = this.rand() * Math.PI * 2,
      speed = ([2, 1, 3, 5, 8, 1, 3, 10][this.o.weather] + this.rand() * 1.3) * (this.o.theme === 4 ? 1.5 : 1)
    this.wind = { x: Math.sin(angle) * speed, z: Math.cos(angle) * speed }
    const { tee, dir } = this.hole,
      yaw = dir === -1 ? 0 : Math.PI
    this.blocks = this.c.obstacles.filter((o) => Math.abs(o.x - tee.x) < 100)
    this.populate()
    for (const p of this.players) {
      const i = p.id,
        side = i % 2 ? 1 : -1,
        x = tee.x + (i ? side * ((side > 0 ? 2.24 : 1.5) + Math.floor(((i - 1) % 6) / 2) * 2.8) : 0),
        z = tee.z + (i > 6 ? -4.5 : i ? 0.98 : 0) * dir
      const carX = tee.x + (i ? side * (5.2 + Math.floor(((i - 1) % 6) / 2) * 3.3) : 3.9)
      Object.assign(p, {
        b: ballAt(this.c, x, z),
        x,
        y: this.c.height(x, z),
        z,
        yaw,
        pitch: -0.282,
        vx: 0,
        vy: 0,
        vz: 0,
        speed: 0,
        cart: newCart(
          this.c,
          carX,
          tee.z + (i ? (i > 6 ? -10 : -6) : 0.4) * dir,
          yaw,
          i ? i % 8 : this.o.cart,
        ),
        air: false,
        crouch: false,
        auto: false,
        drive: false,
        address: !p.out,
        swim: false,
        done: p.out,
        strokes: 0,
        end: 0,
        place: 0,
        bag: [],
        fx: {},
        hitBy: {},
        gun: -1,
        weapon: i ? (i - 1) % 12 : this.o.gun,
        health: 100,
        energy: 100,
        down: 0,
        fire: 0,
        reload: 0,
        deflects: 0,
        guard: 0,
        slide: 0,
        stuck: 0,
        pending: null,
        mishit: null,
        tagAfter: null,
        reaction: null,
        last: null,
        charging: false,
        timing: false,
        charge: 0,
        swing: -1,
        club: 0,
        spin: 0,
        curve: 0,
        shot: null,
        lastMove: 0,
        abandonCart: false,
        approach: false,
        detour: null,
        missed: false,
        finishWait: 0,
      })
      for (const k of timers) p[k] = 0
      p.delay = i ? (4.8 + i * 1.45 + this.rand() * 0.85) * this.pace : 0
      p.battleWait = 6 + this.rand() * 6
    }
    this.cars = this.players.filter((p) => !p.out).map((p) => p.cart)
    this.recommend()
  }
  recommend(club) {
    const p = this.me
    this.guide = plan(this.c, p.b, this.hole, this.wind, 1, club)
    p.club = this.guide.club
    p.spin = p.curve = 0
    if (p.address) this.center()
  }
  center() {
    const p = this.me
    p.yaw = this.o.assist ? this.guide.yaw : yawTo(p.b, this.hole.pin)
    p.pitch = -0.282
  }
  address(p) {
    p.address = true
    p.mishit = null
    p.auto = false
    p.vx = p.vz = p.speed = 0
    p.x = p.b.x
    p.y = p.b.y - 0.02135
    p.z = p.b.z
    p.gun = -1
    if (!p.id) this.center()
    else {
      p.shot = null
      p.delay = (3.6 + this.rand() * 1.4) * this.pace
    }
  }
  get target() {
    return this.me.club === 13
      ? this.guide.power
      : this.guide.power / (this.me.fx[0] ? 1.25 : 1) / (this.chaos ? 1.14 : 1)
  }
  press() {
    const p = this.me
    if (p.done || p.down || p.drive || p.pending || p.frozen || p.swing >= 0 || (p.b.moving && p.gun < 0))
      return
    this.started = true
    if (p.gun >= 0) {
      this.shoot(p)
      return
    }
    if (!p.address) {
      if (dist(p, p.b) < 2 && !p.b.moving) this.address(p)
      else this.toast('Reach your ball to swing')
      return
    }
    if (p.timing) {
      this.queue(this.o.swing === 1 ? p.timingValue : p.timingValue * 1.25)
      return
    }
    if (p.charging) return
    p.mishit = null
    p.charging = true
    this.planCounter()
    p.charge = 0
  }
  release() {
    const p = this.me
    if (!p.charging || !p.address) return
    p.charging = false
    if (p.charge < 0.015) {
      p.mishit = null
      p.charge = 0
      return
    }
    if (this.o.swing) {
      p.timing = true
      p.timingValue = -1
      p.clock = 0
    } else this.queue(0)
  }
  queue(err) {
    const p = this.me
    p.timing = false
    const putt = p.club === 13,
      assist = this.o.assist && this.o.swing === 0
    let power = p.charge,
      yaw = p.yaw
    if (p.fx[1] || (putt && p.fx[9])) err *= 0.15
    if ((assist || p.fx[1] || (putt && p.fx[9])) && Math.abs(power - this.target) < (putt ? 0.045 : 0.024))
      power = this.target
    if (putt && (assist || p.fx[9]) && Math.abs(wrap(yaw - this.guide.yaw)) < 0.009) yaw = this.guide.yaw
    this.animateShot(p, { yaw, power, club: p.club, spin: p.spin, curve: p.curve, error: err })
  }
  animateShot(p, shot) {
    p.pending = shot
    p.swing = 0
    p.charge = shot.power
    p.yaw = shot.yaw
    p.club = shot.club
    if (!p.id) this.emit('swing', p)
  }
  launch(p) {
    const hit = p.mishit,
      s = this.adjustedShot(p, p.pending),
      b = p.b,
      f = p.fx
    p.last = { x: b.x, z: b.z, strokes: p.strokes, stats: { ...p.stats } }
    if (s.club !== 13) s.boost = (f[0] ? 1.25 : 1) * (this.chaos ? 1.14 : 1)
    if (f[6]) {
      s.spin *= 2
      s.curve *= 2
    }
    Object.assign(s, { calm: !!f[2], magnet: !!f[3], ghost: !!f[4], skip: !!f[5] })
    for (let n of [0, 1, 2, 3, 4, 5, 6, 9]) delete f[n]
    strike(this.c, b, s)
    p.strokes++
    p.mishit = null
    p.pending = null
    p.charge = 0
    p.lastClub = s.club
    p.approach = false
    if (s.club === 13) p.stats.putts++
    this.emit(s.club === 13 ? 'putt' : s.club < 3 ? 'drive' : 'iron', p)
    if (!p.id) {
      this.lastPath = [{ x: b.x, y: b.y, z: b.z }]
      this.follow = 1
      if (!hit) this.until = 0
      this.flightYaw = s.yaw
      this.shotDistance = 0
    }
    const tagged = p.tagAfter != null
    if (tagged) this.tag(this.players[p.tagAfter], p)
    if (hit && (!p.id || hit.by === this.me.id)) {
      const who = p.id ? p.name : this.players[hit.by].name
      this.toast((tagged ? 'Tagged · ' : '') + who + ' · ' + hit.text, 2.5)
    }
  }
  settle(p) {
    const b = p.b,
      stats = p.stats,
      lie = this.c.surface(b.x, b.z),
      length = dist({ x: b.fromX, z: b.fromZ }, b)
    if (b.penalty) {
      const free = p.fx[8]
      if (!free) {
        p.strokes++
        stats[b.penalty]++
      }
      delete p.fx[8]
      if (!p.id)
        this.toast(
          (b.penalty === 'ob' ? 'Out of bounds' : 'Water hazard') +
            (free ? ' · Penalty saved' : ' · +1 stroke') +
            ' · Replay from last lie',
          4,
        )
    } else if (p.last && p.last.strokes === 0 && p.strokes === 1) {
      stats.longest = Math.max(stats.longest, length)
      if (this.hole.par > 3) {
        stats.drives++
        if (lie === 'fairway' || lie === 'green') stats.fairways++
      }
    }
    if (b.holed) {
      if (p.lastClub === 13) stats.puttsIn++
      this.finish(p)
      return
    }
    p.address = false
    p.shot = null
    p.delay = 0.32
    p.pitch = -0.09
    p.abandonCart = false
    p.stuck = 0
    p.detour = null
    if (!p.id) {
      this.follow = this.follow ? 0.92 : 0
      this.recommend()
      if (!b.penalty)
        this.toast(
          length.toFixed(1) +
            ' m  ·  ' +
            lie.toUpperCase() +
            '  ·  ' +
            dist(b, this.hole.pin).toFixed(1) +
            ' m to pin',
          3,
        )
    }
  }
  finish(p, dnf = false) {
    if (p.done) return
    p.done = true
    if (this.threat?.actor === p) this.threat = null
    p.swing = -1
    p.mishit = p.tagAfter = null
    p.pending = null
    p.end = this.time
    p.place = dnf ? 0 : ++this.finishers
    p.missed = dnf
    p.address = false
    p.drive = false
    p.results.push({ strokes: p.strokes, par: this.hole.par, time: p.end, place: p.place, dnf })
    if (!p.id) {
      this.follow = dnf ? 0 : 1
      this.finishTime = this.time
      this.emit('finish')
      this.toast(dnf ? 'Outside the ring' : term(p.strokes, this.hole.par), 3)
    }
  }
  score(p) {
    return p.results.reduce(
      (s, r) => s + (r.dnf ? 1e4 : this.o.mode === 1 ? r.time + 10 * r.strokes : r.strokes - r.par),
      0,
    )
  }
  ranking() {
    return this.players
      .slice()
      .sort(
        (a, b) =>
          (a.out || a.missed ? 1 : 0) - (b.out || b.missed ? 1 : 0) ||
          this.score(a) - this.score(b) ||
          (this.o.mode === 3 ? a.end - b.end : this.classic ? 0 : b.stats.tags - a.stats.tags),
      )
  }
  teams() {
    return [0, 1].map((k) => {
      const a = this.players.filter((p) => p.id % 2 === k)
      return a.reduce((s, p) => s + this.score(p), 0) / a.length
    })
  }
  conclude() {
    if (this.complete) return
    this.complete = true
    if (this.o.mode === 3) {
      const left = this.ranking().filter((p) => !p.out)
      for (const p of left) if (p.missed) p.out = true
      if (!left.some((p) => p.missed) && left.length > 1) left.at(-1).out = true
    }
    this.final =
      this.index === this.c.holes.length - 1 ||
      this.me.out ||
      (this.o.mode === 3 && this.players.filter((p) => !p.out).length < 2)
  }
  record() {
    const p = this.me,
      rank = this.ranking(),
      s = this.score(p),
      teams = this.teams(),
      r = p.results
    const won =
      this.o.mode === 3
        ? !p.out && rank[0] === p
        : !p.out &&
          (this.o.mode === 2
            ? teams[0] <= teams[1]
            : s === this.score(rank[0]) && (this.classic || p.stats.tags >= rank[0].stats.tags))
    return {
      ...p.stats,
      won,
      holes: r,
      score: s,
      strokes: r.reduce((n, v) => n + v.strokes, 0),
      relative: r.reduce((n, v) => n + v.strokes - v.par, 0),
      elapsed: r.reduce((n, v) => n + v.time, 0),
      aces: r.filter((v) => v.strokes === 1 && !v.dnf).length,
      pars: r.filter((v) => v.strokes === v.par && !v.dnf).length,
      birdies: r.filter((v) => v.strokes === v.par - 1 && !v.dnf).length,
      eagles: r.filter((v) => v.strokes === v.par - 2 && !v.dnf).length,
      date: Date.now(),
      config: { ...this.o },
      normal: this.classic && !this.o.assist,
    }
  }
  valid(x, z) {
    return (
      !['water', 'ob'].includes(this.c.surface(x, z)) &&
      !this.blocks.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.32)
    )
  }
  enter(p) {
    if (p.done || p.down || p.pending || p.charging || p.timing || p.swing >= 0) return
    const v = p.cart
    if (p.drive) {
      for (let a of [-1, 1, 2, -2, 0, 3]) {
        const x = v.x + Math.sin(v.yaw + a) * 1.85,
          z = v.z + Math.cos(v.yaw + a) * 1.85
        if (this.valid(x, z)) {
          p.x = x
          p.z = z
          break
        }
      }
      p.y = this.c.height(p.x, p.z)
      p.drive = false
      p.auto = false
      p.vx = p.vy = p.vz = 0
      p.speed = 0
      v.speed = 0
      p.pitch = -0.065
    } else if (dist(p, v) < 5.6) {
      p.x = v.x
      p.y = v.y
      p.z = v.z
      p.vx = p.vy = p.vz = 0
      p.speed = 0
      p.drive = true
      p.address = false
      p.gun = -1
      p.yaw = v.yaw
      p.pitch = -0.1
      p.auto = false
      p.air = false
    } else if (!p.id) this.toast('Your cart is ' + Math.round(dist(p, v)) + ' m away')
    if (!p.id) this.emit('cart')
  }
  toggle() {
    const p = this.me
    if (p.drive || p.pending || p.swing >= 0 || p.done || p.down) return
    if (!this.intensity) {
      this.toast('Combat is off')
      return
    }
    if (!this.started) this.started = true
    p.gun = p.gun < 0 ? p.weapon : -1
    p.charging = p.timing = false
    p.charge = 0
    p.mishit = null
    p.address = false
    p.pitch = -0.04
  }
  steer(p, k, dt) {
    const v = p.cart,
      d = dist(v, p.b)
    let gas = k.forward - k.back,
      turn = k.left - k.right,
      brake = k.jump
    if (p.auto) {
      const diff = wrap(yawTo(v, p.b) - v.yaw)
      turn = clamp(diff * 2.3, -1, 1)
      gas = Math.abs(diff) > 0.45 ? 0.45 : 1
      brake = d < 3 + (v.speed * v.speed) / 43
      if ((d < 5 && Math.abs(v.speed) < 6) || p.stuck > 2.2) {
        this.enter(p)
        p.abandonCart = true
        p.auto = true
        return
      }
      p.stuck = Math.abs(v.speed) < 1 ? p.stuck + dt : 0
    }
    const event = stepCart(
      this.c,
      v,
      {
        gas: p.frozen ? 0 : p.id ? (gas * 0.72) / this.pace ** 0.75 : gas,
        turn,
        brake: brake || p.frozen,
        turbo: p.fx[11] || (this.chaos && k.sprint),
        traction: p.fx[27],
        jump: k.sprint && k.jump && (this.chaos || p.fx[28]),
        clear: p.fx[31],
        water: p.fx[30],
        accel: p.fx[33],
        damage: this.o.damage && !p.fx[15],
        wet: [3, 4, 6].includes(this.o.weather) ? 0.8 : 0,
        others: this.cars,
      },
      dt,
    )
    if (event) this.emit(event, p)
    p.stats.travel += Math.abs(v.speed) * dt
    p.x = v.x
    p.z = v.z
    p.y = v.y
    p.speed = v.speed
    p.yaw = v.yaw
  }
  walk(p, k, dt, target = null) {
    const c = this.c,
      ground = c.surface(p.x, p.z)
    p.swim = ground === 'water'
    if (p.frozen) target = null
    let f = k.forward - k.back,
      r = k.right - k.left
    if (target) {
      const dest = yawTo(p, target)
      p.yaw += wrap(dest - p.yaw) * Math.min(1, dt * 9)
      p.pitch = -0.08
      f = 1
      r = 0
      if (dist(p, target) < 1.3) {
        f = 0
        p.auto = false
      }
    }
    if (p.frozen) f = r = 0
    if (p.address && (r || f || k.jump || Math.hypot(p.vx, p.vz) > 2)) {
      p.address = false
      p.charging = p.timing = false
      p.mishit = null
      p.charge = 0
    }
    p.crouch = k.crouch
    if (p.crouch && p.speed > 6 && !p.slide && !p.air) p.slide = 0.62
    const field = this.players.some((t) => t.fx[26] && !this.allied(t, p) && dist(t, p) < 12)
    const max =
      (p.swim ? 3 : p.crouch ? 2 : p.id ? 5.15 / this.pace ** 0.85 : target || k.sprint ? 8.6 : 4.8) *
      (p.fx[10] ? 1.6 : 1) *
      (ground === 'deep' ? 0.82 : 1) *
      (p.slow || field ? 0.48 : 1)
    const dir = target ? yawTo(p, target) : p.yaw,
      v = max / Math.max(1, Math.hypot(f, r)),
      cx = Math.cos(dir),
      sx = Math.sin(dir)
    const blend = 1 - Math.exp(-dt * (p.slide ? 1.4 : p.air ? 4 : 13))
    p.vx += ((r * cx - f * sx) * v - p.vx) * blend
    p.vz += ((-r * sx - f * cx) * v - p.vz) * blend
    if (k.jump && !p.air && !p.jumpDelay && !p.frozen) {
      p.vy = p.fx[12] ? 8.9 : 5.3
      p.jumpDelay = 0.5
      p.air = true
    }
    let x = p.x + dt * p.vx,
      z = p.z + dt * p.vz
    for (let b of this.blocks) {
      if (Math.abs(x - b.x) > b.r + 0.44 || Math.abs(z - b.z) > b.r + 0.44) continue
      const dx = x - b.x,
        dz = z - b.z,
        l = Math.hypot(dx, dz) || 0.01
      if (l >= b.r + 0.38) continue
      if (b.type === 'rock' && (((k.jump || target) && b.h < 2.6) || p.y > c.height(x, z) + b.h - 0.28)) {
        p.y = Math.max(p.y, c.height(x, z) + b.h)
        p.vy = 0
      } else {
        x = b.x + (dx * (b.r + 0.38)) / l
        z = b.z + (dz * (b.r + 0.38)) / l
        if (target) {
          x -= (dz * dt * 5) / l
          z += (dx * dt * 5) / l
        }
      }
    }
    if (c.surface(x, z) !== 'ob' || ground === 'ob') {
      p.x = x
      p.z = z
    } else if (!p.id) this.toast('Course boundary', 0.65)
    const floor = c.height(p.x, p.z) - (p.swim ? 0.78 : 0)
    p.vy -= dt * 14
    if (p.fx[13] && k.jump) p.vy = Math.max(p.vy, -1.55)
    p.y += dt * p.vy
    if (p.y <= floor || (!p.air && p.y - floor < 0.35)) {
      p.y = floor
      p.vy = 0
      p.air = false
    } else p.air = true
    p.speed = Math.hypot(p.vx, p.vz)
    if (
      !p.address &&
      !p.b.moving &&
      !p.air &&
      p.gun < 0 &&
      dist(p, p.b) < 1.78 &&
      !p.delay &&
      ((!f && !r) || target === p.b)
    )
      this.address(p)
  }
  // One nearby opponent can draw a sidearm. It must have time to holster
  // before its own backswing, and the projectile still has to reach the player.
  canCounter(p, wait) {
    return (
      !this.allied(p, this.me) &&
      !p.done &&
      !p.down &&
      !p.frozen &&
      !p.drive &&
      !p.b.moving &&
      !p.cd &&
      !p.fire &&
      !p.reload &&
      !p.fx[48] &&
      !p.hit &&
      !p.grace &&
      !p.swim &&
      !p.air &&
      p.swing < 0 &&
      !p.pending &&
      !p.charge &&
      p.energy >= weapons[0][4] &&
      (!p.strokes || !p.battleWait) &&
      (!p.address || p.delay > this.windupTime(p) + wait + 0.4) &&
      !(this.o.protect && this.c.surface(p.x, p.z) === 'green')
    )
  }
  clearShot(p, target) {
    const dx = target.x - p.x,
      dz = target.z - p.z,
      d = Math.hypot(dx, dz)
    if (d < 0.8 || d > (this.intensity === 2 ? 40 : 27)) return false
    for (const o of this.blocks) {
      const t = clamp(((o.x - p.x) * dx + (o.z - p.z) * dz) / (d * d), 0, 1)
      if (
        Math.hypot(o.x - p.x - dx * t, o.z - p.z - dz * t) < o.r &&
        this.c.height(o.x, o.z) + o.h > p.y + 1.45 + (target.y - p.y - 0.28) * t
      )
        return false
    }
    for (let i = 1; i < d; i++) {
      const t = i / d
      if (this.c.height(p.x + dx * t, p.z + dz * t) > p.y + 1.35 + (target.y - p.y - 0.28) * t) return false
    }
    return true
  }
  planCounter() {
    if (
      !this.intensity ||
      this.threat ||
      this.time < this.nextCounter ||
      this.safe(this.me) ||
      this.me.fx[16]
    )
      return
    // A full-power swing may get hit on the way up or just before contact.
    const wait = (this.intensity === 2 ? 0.5 : 0.9) + this.rand() * 0.62 + (1 - this.o.skill) * 0.1
    const target = this.torso(this.me)
    const actor = this.players
      .filter((p) => this.canCounter(p, wait) && this.clearShot(p, target))
      .sort((a, b) => dist(a, target) - dist(b, target))[0]
    if (actor) {
      const part = ['body', 'leg', 'body', 'arm'][Math.floor(this.rand() * 4)]
      this.threat = { actor, part, at: this.time + wait, drawn: false, fired: false }
    }
  }
  counter(p) {
    const t = this.threat
    if (t?.actor !== p) return false
    const remaining = t.at - this.time,
      target = this.torso(this.me)
    if (t.fired && p.fire && !p.down && !p.done) return true
    if (
      t.fired ||
      !this.windingUp(this.me) ||
      this.safe(this.me) ||
      this.me.fx[16] ||
      !this.canCounter(p, remaining)
    ) {
      if (t.drawn) {
        p.gun = -1
        p.yaw = p.shot?.yaw ?? t.yaw
        p.pitch = t.pitch
      }
      this.threat = null
      return false
    }
    if (remaining > 0.42) return false
    if (!t.drawn) {
      Object.assign(t, { drawn: true, yaw: p.yaw, pitch: p.pitch })
      p.gun = 0
      p.speed = p.vx = p.vz = 0
    }
    // Aim at the current joint. The bolt cannot follow a moving limb.
    // Track the selected limb at 12 Hz and take a fresh sample at release.
    if (!t.sampledAt || this.time - t.sampledAt >= 1 / 12 || remaining <= 0) {
      t.zone = this.golferZones?.(this.me)
        .filter((z) => z.part === t.part && z.aim)
        .sort((a, b) => dist(p, a.b) - dist(p, b.b))[0]
      t.sampledAt = this.time
    }
    const zone = t.zone
    const aim = zone
      ? { x: (zone.a.x + zone.b.x) / 2, y: (zone.a.y + zone.b.y) / 2, z: (zone.a.z + zone.b.z) / 2 }
      : { ...target, y: target.y + 1.17 }
    const d = dist(p, aim),
      flight = d / weapons[0][2]
    p.yaw = yawTo(p, aim)
    p.pitch = Math.atan2(aim.y - p.y - 1.45 + flight * flight, d)
    if (remaining <= 0) {
      if (this.clearShot(p, target)) this.shoot(p)
      t.fired = true
      p.battleWait = (this.intensity === 2 ? 4 : 8) * Math.sqrt(this.pace)
      this.nextCounter = this.time + p.battleWait
    }
    return true
  }
  // Rival decisions are evaluated at a lower rate than ball and vehicle dynamics.
  cpu(p, dt) {
    if (p.b.moving || p.swing >= 0 || p.pending || p.frozen) return
    if (p.address) {
      if (!p.shot) {
        const skill = clamp(
          [0.29, 0.56, 0.82][this.o.skill] + (p.style === 1 ? 0.13 : 0) - (p.style === 5 ? 0.09 : 0),
          0.15,
          0.96,
        )
        p.shot = plan(this.c, p.b, this.hole, this.wind, skill)
        if (p.style === 2 && p.shot.club === 0) p.shot.power = 1
        if (this.chaos && p.shot.club !== 13) p.shot.power /= 1.14
        p.yaw = p.shot.yaw
        p.club = p.shot.club
      }
      const lift = clamp(1 - p.delay / this.windupTime(p), 0, 1)
      p.charge = p.shot.power * lift * lift * (3 - 2 * lift)
      if (!p.delay) this.animateShot(p, p.shot)
      return
    }
    if (p.drive) {
      this.steer(p, blank, dt)
      return
    }
    if (p.delay) return
    let d = dist(p, p.b),
      dc = dist(p, p.cart)
    if (!p.think) {
      p.think = 0.25 + this.rand() * 0.15
      if (p.bag.length && p.bag[0] !== 7) this.use(p)
      if (!p.battleWait && this.intensity && d > 8) {
        const range = p.style === 0 ? 42 : p.style === 3 ? 12 : 26
        let rival = [...this.decoys, ...this.players]
          .filter(
            (t) =>
              !this.allied(t.owner || t, p) && !t.done && !t.fx?.[16] && !t.address && dist(p, t) < range,
          )
          .sort((a, b) => dist(a, p) - dist(b, p))[0]
        if (rival) {
          const gun = p.style === 3 ? 9 : p.weapon
          p.gun = gun
          p.yaw = yawTo(p, rival)
          this.shoot(p, p.yaw, Math.atan2(rival.y - p.y - 0.32, dist(p, rival)))
          p.battleWait = ((this.intensity === 2 ? 3 : 6) + (p.style === 0 ? 0 : 3)) * Math.sqrt(this.pace)
        }
      }
      if (p.style === 4 && !p.detour && d > 25)
        p.detour = this.lootList.find((i) => i.active && dist(p, i) < 11 && dist(i, p.b) < d)
    }
    if (!p.fire) p.gun = -1
    const useCart = !p.abandonCart && d > (p.style === 5 ? 43 : 78) && dc < 28 && p.style !== 4
    if (useCart && dc < 3.8) {
      this.enter(p)
      p.auto = p.drive
      return
    }
    let target = p.detour?.active ? p.detour : useCart ? p.cart : p.b
    this.walk(p, blank, dt, target)
    if (!p.address) {
      p.stuck = dist(p, p.b) < d - 0.01 ? 0 : p.stuck + dt
      if (p.stuck > 2) {
        p.detour = null
        p.abandonCart = true
      }
      if (p.stuck > 5) {
        this.recover(p, p.b)
        p.stuck = 0
      }
    }
  }
  recover(p, origin = p) {
    p.drive = p.auto = false
    for (let i = 0; i < 24; i++) {
      const x = origin.x + Math.sin(i * 2.4) * 2.3,
        z = origin.z + Math.cos(i * 2.4) * 2.3
      if (this.valid(x, z)) {
        p.x = x
        p.z = z
        p.y = this.c.height(x, z)
        break
      }
    }
    p.vx = p.vz = p.vy = 0
    p.grace = 4
    p.health = 100
    p.stats.recoveries++
    p.gun = -1
    p.address = false
    p.pitch = -0.12
    p.yaw = yawTo(p, p.b)
    p.cart.speed = 0
  }
  human(p, k, dt) {
    if (p.swing >= 0 || p.done) return
    if (p.drive) {
      this.steer(p, k, dt)
      return
    }
    if (p.charging) p.charge = Math.min(1, p.charge + dt / (p.club === 13 ? 1.95 : 1.3))
    if (p.timing) {
      p.clock += dt
      p.timingValue = clamp(p.clock * 2.65 - 1, -1, 1)
      if (p.clock > 0.85) this.queue(1)
    }
    if (p.gun >= 0 && k.strike) this.shoot(p)
    if (this.follow > 0 && !p.b.moving) this.follow = Math.max(0, this.follow - dt)
    if (!this.follow && !p.pending) this.walk(p, k, dt, p.auto ? p.b : null)
  }
  step(dt, k = blank) {
    if (!this.started || this.complete) return
    this.time += dt
    if (this.o.mode === 3)
      this.ring = Math.max(
        0,
        this.hole.length + 50 - (Math.max(0, this.time / this.pace - 25) * (this.hole.length + 50)) / 110,
      )
    for (const p of this.players) {
      if (p.done) continue
      const b = p.b
      if (this.o.mode === 3 && dist(p, this.hole.pin) > this.ring + 1 && !b.moving) {
        this.finish(p, true)
        continue
      }
      for (const key of timers) if (p[key]) p[key] = Math.max(0, p[key] - dt)
      for (const key in p.fx) if ((p.fx[key] -= dt) <= 0) delete p.fx[key]
      if (p.down) {
        p.down = Math.max(0, p.down - dt)
        if (!p.down) this.recover(p)
      }
      p.fire = Math.max(0, p.fire - 5 * dt)
      p.energy = Math.min(100, p.energy + dt * (p.fx[21] ? 32 : 9))
      if (p.reload) {
        p.reload = Math.max(0, p.reload - dt)
        if (!p.reload) p.energy = 100
      }
      if (p.swing >= 0) {
        // Time the whoosh to the last third of a second before impact.
        if (p.id && p.pending) {
          const left = this.untilContact(p)
          if (left > 0.32 && left - dt <= 0.32) this.emit('swing', p)
        }
        const rate = p.club === 13 ? 1.32 : 1.08
        p.swing += dt * (p.id ? (p.pending ? 0.64 / this.pace : rate / Math.sqrt(this.pace)) : rate)
        if (p.swing >= 0.32 && p.pending) this.launch(p)
        if (p.swing >= 1) {
          p.swing = -1
          p.address = false
        }
      }
      if (b.moving) {
        const ev = stepBall(this.c, b, this.hole, this.wind, dt)
        if (ev) this.emit(ev, p)
        if (!p.id) {
          if (this.lastPath.length < 5000) this.lastPath.push({ x: b.x, y: b.y, z: b.z })
          this.shotDistance = dist({ x: b.fromX, z: b.fromZ }, b)
        }
        if (!b.moving) this.settle(p)
      }
      const countering = p.id && this.counter(p)
      if (!p.done && !p.down) {
        if (!p.id) this.human(p, k, dt)
        else if (!countering) this.cpu(p, dt)
        this.collect(p)
      }
      if (
        p.id &&
        !p.done &&
        ((p.strokes >= 18 && !b.moving) || (this.me.done && this.time - this.finishTime > 155 * this.pace))
      )
        this.finish(p, true)
    }
    this.battle(dt)
    if (this.me.done && this.time - this.finishTime > 1.7) {
      this.fast = true
      if (this.players.every((p) => p.done)) this.conclude()
    }
  }
}
export const blank = { forward: 0, back: 0, left: 0, right: 0, strike: 0, sprint: 0, crouch: 0, jump: 0 }
