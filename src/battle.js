import { dist, yawTo, clamp, weapons, powers } from './rules.js'
import { ballAt } from './physics.js'
import { firstContact } from './impact.js'

// Effects live on the golfer. Durations count down on the match clock.
export class Arena {
  constructor(c, options, audio) {
    this.c = c
    this.o = options
    this.audio = audio
    // Scale only the rivals' play. Player controls and ball physics stay real time.
    this.pace = [1, 1.85, 2.6][options.pace] ?? 1.85
    this.classic = options.mode === 4
    this.intensity = this.classic ? 0 : options.intensity
    this.chaos = options.mode === 5
    this.rule = this.chaos ? 2 : options.interference
  }
  emit(s, p = this.me) {
    if (!this.fast) this.audio?.play(s, 1 / (1 + dist(this.me, p) * 0.12))
  }
  toast(text, t = 2.6) {
    this.message = text
    this.until = this.time + t
  }
  burst(at, color, size = 1) {
    if (!this.fast) this.flashes.push({ x: at.x, y: at.y + 0.45, z: at.z, color, size, life: 0.4 })
  }
  loot(x, z, id) {
    this.lootList.push({ x, z, y: this.c.height(x, z) + 0.85, id, active: true })
  }
  populate() {
    this.lootList = []
    this.shots = []
    this.decoys = []
    this.flashes = []
    if (!this.o.items || this.classic) return
    const { tee, length, dir, center } = this.hole
    for (let i = 0; i < length; i += this.chaos || this.o.items === 2 ? 7 : 16) {
      const z = tee.z + (i + 6) * dir,
        x = i === 0 ? tee.x + 3.2 : center(z) + (this.rand() - 0.5) * 22
      if (this.c.surface(x, z) !== 'water')
        this.loot(x, z, i === 0 ? 10 : Math.floor(this.rand() * (this.intensity ? powers.length : 15)))
    }
    for (let d = 20; d < length - 8; d += 42) {
      const z = tee.z + dir * d
      this.loot(tee.x, z, [11, 15, 27, 29, 28, 31, 30, 33][Math.floor(this.rand() * 8)])
    }
  }
  collect(p) {
    if (p.bag.length >= 2) return
    for (let item of this.lootList)
      if (item.active && dist(p, item) < (p.drive ? 3 : 1.95)) {
        p.stats.pickups++
        p.bag.push(item.id)
        item.active = false
        p.collect = 0.68
        this.burst(item, 0xd4ff44)
        if (!p.id) {
          this.emit('pickup')
          this.toast('Collected  ·  ' + powers[item.id])
        }
        break
      }
  }
  use(p) {
    const id = p.bag[0],
      b = p.b
    if (id == null || p.fx[48] || p.done || p.pending) return
    if (id === 7) {
      if (!p.last || b.moving) {
        if (!p.id) this.toast('Wait for a completed shot')
        return
      }
      const { x, z, stats, strokes } = p.last
      p.b = ballAt(this.c, x, z)
      p.strokes = strokes
      for (const k of ['putts', 'longest', 'drives', 'fairways', 'water', 'ob']) p.stats[k] = stats[k]
      p.last = null
      if (!p.id) {
        this.lastPath = []
        p.address = p.charging = p.timing = false
        p.charge = 0
        p.mishit = null
        this.recommend()
      }
    } else if (id === 14) {
      const x = p.x - Math.sin(p.yaw) * 20,
        z = p.z - Math.cos(p.yaw) * 20
      if (p.drive || !this.valid(x, z)) {
        if (!p.id) this.toast('Blink needs clear ground on foot')
        return
      }
      Object.assign(p, {
        x,
        z,
        y: this.c.height(x, z),
        address: false,
        charging: false,
        timing: false,
        charge: 0,
        mishit: null,
      })
    } else if (id === 17) this.decoy(p)
    else if (id === 25) p.energy = 100
    else
      p.fx[id] =
        id < 10
          ? Infinity
          : [12, 12, 15, 14, 0, 8, 12, 0, 14, 20, 15, 15, 18, 16, 15, 0, 8, 20, 15, 16, 14, 12, 25, 16][
              id - 10
            ]
    if (id === 29) p.auto = true
    p.bag.shift()
    this.emit('power', p)
    this.burst(p, 0x51fff0)
    if (!p.id) this.toast(powers[id] + ' activated')
  }
  decoy(p) {
    this.decoys.push({ x: p.x + 2, z: p.z - 2, y: p.y, owner: p, life: 6 })
  }
  safe(p) {
    return (
      p.done ||
      p.tagAfter != null ||
      p.down > 0 ||
      (!p.id && this.follow > 0 && this.intensity === 1) ||
      p.fx[15] > 0 ||
      p.grace > 0 ||
      (this.o.protect && this.c.surface(p.x, p.z) === 'green')
    )
  }
  allied(a, b) {
    return a === b || (this.o.mode === 2 && a.id % 2 === b.id % 2)
  }
  // At address the simulation origin is the ball. Aim at the golfer's chest.
  torso(p) {
    if (!p.address || p.drive || p.gun >= 0) return p
    return { x: p.x - 0.61 * Math.cos(p.yaw), y: p.y, z: p.z + 0.61 * Math.sin(p.yaw) }
  }
  windingUp(p) {
    return !!(
      p.address &&
      p.gun < 0 &&
      !p.done &&
      !p.down &&
      !p.b.moving &&
      (p.charging || p.timing || p.pending || (p.id && p.charge > 0))
    )
  }
  windupTime(p) {
    return (p.club === 13 ? 1.22 : 1.65) * this.pace
  }
  untilContact(p) {
    return this.pace * 0.5 * (p.pending ? 1 - p.swing / 0.32 : 1) + (p.pending ? 0 : p.delay)
  }
  disturb(a, p, contact) {
    // Use the phase at the time the projectile arrives, even if power was
    // locked earlier. A later, more disruptive hit replaces the first one.
    const down = !!p.pending
    const progress = clamp(down ? p.swing / 0.32 : p.id ? 1 - p.delay / this.windupTime(p) : p.charge, 0, 1)
    const severity = down ? 0.5 + 0.5 * progress : 0.12 + 0.38 * progress
    if (p.mishit && p.mishit.severity >= severity) return
    const from = this.torso(a),
      to = this.torso(p)
    const vx = contact?.vx ?? to.x - from.x,
      vz = contact?.vz ?? to.z - from.z
    const len = Math.hypot(vx, vz) || 1
    const dx = (vx * Math.cos(p.yaw) - vz * Math.sin(p.yaw)) / len
    const dz = (vx * Math.sin(p.yaw) + vz * Math.cos(p.yaw)) / len
    const direction = dx <= 0 ? 1 : -1
    const part = contact?.part ?? 'body',
      side = contact?.side || Math.sign(dz) || 1
    const leg = part === 'leg',
      arm = part === 'arm'
    // A buckled knee costs drive through the ground. A glancing blow
    // to the swing plane twists the club face and adds side spin.
    const powerScale = leg ? 1.45 : arm ? 0.84 : 1
    const angleScale = leg ? 0.68 : arm ? 1.55 : 1
    const putt = p.club === 13
    const factor = putt ? (this.intensity === 1 ? 0.32 : 0.54) : 1
    const loss = Math.round((down ? 12 + 12 * progress : 4 + 8 * progress) * factor * powerScale)
    const degrees = (direction * Math.round(85 * severity ** 1.5 * factor * angleScale)) / 10
    const phase = down
      ? progress > 0.68
        ? 'Late hit'
        : 'Downswing'
      : progress > 0.84
        ? 'At the top'
        : 'Backswing'
    const feedback = leg ? 'Knee buckled' : arm ? 'Arm hit' : part === 'head' ? 'Head hit' : 'Body hit'
    const text =
      feedback +
      ' · ' +
      phase +
      ' · ' +
      Math.abs(degrees).toFixed(1) +
      '° ' +
      (direction > 0 ? 'left' : 'right') +
      ' · −' +
      loss +
      '% power'
    p.mishit = {
      severity,
      loss,
      degrees,
      part,
      side,
      curve: putt ? 0 : -direction * 0.54 * severity ** 2 * angleScale,
      text,
      by: a.id,
    }
    p.flinch = leg ? 1.16 : 0.89
    p.reaction = { part, side, dx, dz, severity, duration: p.flinch }
    if (!a.id || !p.id) this.toast((p.id ? p.name : a.name) + ' · ' + text, 2.5)
  }
  adjustedShot(p, shot) {
    const hit = p.mishit
    if (!hit) return { ...shot }
    return {
      ...shot,
      power: shot.power * (1 - hit.loss / 100),
      yaw: shot.yaw + (hit.degrees * Math.PI) / 180,
      curve: clamp((shot.curve || 0) + hit.curve, -1.5, 1.5),
    }
  }
  tag(a, p) {
    p.tagAfter = null
    a.stats.tags++
    p.down = p.fx[19] ? 0.5 : 1.7
    p.drive = p.auto = p.address = p.charging = p.timing = false
    p.pending = p.mishit = null
    p.charge = 0
    p.swing = -1
    if (p.bag.length) this.loot(p.x, p.z, p.bag.pop())
    if (!a.id) {
      this.emit('tag')
      this.toast('Tagged  ·  ' + p.name)
    }
    if (!p.id) this.toast('Tagged by ' + a.name + '  ·  Recovering', 1.6)
  }
  impact(a, p, k, contact = null) {
    if (!this.intensity || this.safe(p) || this.allied(a, p) || p.hitBy[a.id] > this.time) return
    p.hitBy[a.id] = this.time + (this.intensity === 1 ? 1.4 : 0.58)
    const swinging = this.windingUp(p)
    const putt = p.address && p.club === 13,
      factor = putt ? 0.33 : 1
    p.health -= weapons[k][5] * factor
    p.hit = 0.25
    if (k === 3 && !p.fx[20]) p.slow = 3 * factor
    if (k === 4) p.paint = 1.8 * factor
    if (k === 5 && !swinging) {
      let y = yawTo(a, p),
        speed = (a.fx[23] ? 26 : 15) * factor
      p.vx -= Math.sin(y) * speed
      p.vz -= Math.cos(y) * speed
      p.vy = 4 * factor
      if (p.drive) p.cart.speed *= -0.4
    }
    if (k === 6 && !swinging && !p.fx[20]) p.frozen = 1.35 * factor
    if (k === 8 && !p.fx[18]) p.fx[48] = 4 * factor
    if (!contact) this.burst(p, weapons[k][6])
    this.emit('hit', p)
    if (swinging) {
      this.disturb(a, p, contact)
      // Even a tag must let the affected ball leave the club first.
      if (p.health <= 0) {
        p.health = 0
        p.tagAfter = a.id
        if (!p.id && !p.pending) {
          p.charging = false
          this.queue(p.timing ? p.timingValue : 0)
        }
      }
      return
    }
    if (!a.id) this.toast('Hit  ·  ' + p.name, 1)
    if (!p.id) this.toast(a.name + '  ·  ' + weapons[k][0], 1.3)
    if (p.health <= 0) this.tag(a, p)
  }
  deflect(p, at, k) {
    const b = p.b
    if (
      !this.rule ||
      this.windingUp(p) ||
      b.holed ||
      p.fx[32] ||
      p.deflects >= 2 ||
      p.guard > this.time ||
      dist(b, this.hole.pin) < 12
    )
      return
    if (this.rule === 1 && (!b.moving || (k !== 5 && k !== 7))) return
    if (!b.moving) {
      b.fromX = b.x
      b.fromZ = b.z
      b.age = 0
      b.penalty = ''
      p.address = false
      p.pending = null
      p.charging = p.timing = false
      p.charge = 0
    }
    const y = yawTo(at, b)
    b.vx -= Math.sin(y) * 4
    b.vz -= Math.cos(y) * 4
    b.vy = Math.max(2, b.vy)
    b.moving = true
    b.rolling = false
    p.guard = this.time + 13
    p.deflects++
    if (!p.id) this.toast('Ball deflected  ·  13 s protection')
  }
  shoot(p, yaw = p.yaw, pitch = p.pitch) {
    const k = p.gun
    if (
      !this.intensity ||
      k < 0 ||
      p.down ||
      p.frozen ||
      p.done ||
      p.fx[48] ||
      p.cd > 0 ||
      p.reload > 0 ||
      p.pending ||
      p.drive
    )
      return
    const [, , speed, cd, cost, , color] = weapons[k]
    if (p.energy < cost) {
      if (!p.id) this.toast('Recharge your blaster', 0.6)
      return
    }
    p.cd = cd * (p.fx[24] ? 0.55 : 1)
    p.energy -= cost
    p.fire = 1
    this.emit('gun' + k, p)
    if (k === 5) {
      let r = p.fx[23] ? 21 : 12
      for (let t of this.players)
        if (!this.allied(p, t)) {
          if (dist(t, p) < r) this.impact(p, t, k)
          if (dist(t.b, p) < r) this.deflect(t, p, k)
        }
      this.burst(p, color, r)
    } else if (k === 9) {
      for (let t of this.players) if (this.allied(p, t) && dist(p, t) < 20) t.fx[15] = 4
      this.emit('shield', p)
    } else if (k === 10) {
      for (let l of this.lootList)
        if (l.active && dist(l, p) < 40) Object.assign(l, { x: p.x, z: p.z, y: p.y + 1 })
      this.burst(p, color, 6)
    } else if (k === 11) this.decoy(p)
    else {
      let vx = -Math.sin(yaw) * Math.cos(pitch),
        vz = -Math.cos(yaw) * Math.cos(pitch),
        vy = Math.sin(pitch)
      const height = p.id ? 1.45 : p.slide ? 0.87 : p.crouch ? 1.08 : 1.62
      this.shots.push({
        x: p.x + vx * 0.6,
        y: p.y + height + vy * 0.6,
        z: p.z + vz * 0.6,
        vx: vx * speed,
        vy: vy * speed,
        vz: vz * speed,
        owner: p,
        k,
        color,
        life: k === 1 ? 0.58 : 2.5,
        bounces: (k === 7 ? 4 : 0) + (p.fx[22] ? 2 : 0),
      })
    }
  }
  battle(dt) {
    for (let a of [this.flashes, this.decoys])
      for (let i = a.length - 1; i >= 0; i--) if ((a[i].life -= dt) <= 0) a.splice(i, 1)
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i],
        start = { x: s.x, y: s.y, z: s.z }
      s.x += s.vx * dt
      s.z += s.vz * dt
      s.y += s.vy * dt
      s.vy -= (s.k === 7 ? 11 : 2) * dt
      s.life -= dt
      let floor = this.c.height(s.x, s.z)
      if (s.y < floor + 0.09) {
        if (s.bounces-- > 0) {
          s.vy = Math.max(6, -s.vy * 0.88)
          s.y = floor + 0.12
        } else s.life = 0
      }
      for (const p of this.players)
        if (!this.allied(s.owner, p) && !p.done) {
          if (this.rule && dist(s, p.b) < 1 && Math.abs(s.y - p.b.y) < 1) this.deflect(p, s, s.k)
          let contact = null
          if (this.golferZones && this.windingUp(p)) {
            if (dist(s, p) > 2.3 + Math.hypot(s.vx, s.vz) * dt) continue
            contact = firstContact(start, s, this.golferZones(p))
            if (!contact) continue
            contact.vx = s.vx
            contact.vz = s.vz
            Object.assign(s, contact.point)
          } else if (dist(s, this.torso(p)) >= (p.drive ? 1.5 : 0.57) || s.y - p.y >= 2 || s.y < p.y - 0.1)
            continue
          this.impact(s.owner, p, s.k, contact)
          s.life = 0
          break
        }
      for (const d of this.decoys)
        if (!this.allied(s.owner, d.owner) && dist(s, d) < 0.9) {
          s.life = 0
          d.life = 0
        }
      if (s.life <= 0) {
        this.flashes.push({ x: s.x, y: s.y, z: s.z, color: s.color, size: 0.19, life: 0.27 })
        this.shots.splice(i, 1)
      }
    }
  }
}
