import test from 'node:test'
import assert from 'node:assert/strict'
import { Match, blank } from '../src/match.js'
import { course, stream } from '../src/land-course.js'
import { strike } from '../src/physics.js'
import { defaults, dist, weapons } from '../src/rules.js'

const dt = 1 / 120
const exhibition = course('Summit', 3, 0)
function match(options = {}) {
  return new Match(exhibition, { ...defaults, ...options })
}
function tick(m, seconds, keys = blank) {
  for (let frame = 0; frame < Math.round(seconds / dt); frame++) m.step(dt, keys)
}
function finishHole(m, strokes, seconds) {
  m.players.forEach((p, i) => {
    p.strokes = strokes[i]
    m.time = seconds[i]
    m.finish(p)
  })
  m.conclude()
}

test('three-hole exhibition goes from the tee to actual cups, including rival carts and scorecards', (t) => {
  // Use the real charge, release, movement, cup and AI code. Only the
  // player's control decisions and the random source are supplied here.
  t.mock.method(Math, 'random', stream('match test'))
  const m = match({ rivals: 2 })
  const p = m.me
  for (let i = 0; i < 3; i++) {
    if (i) m.begin(i)
    assert.equal(p.strokes, 0)
    assert(!m.started && !p.b.moving)
    m.press()
    for (let frame = 0; frame < 170 * 120 * m.pace && !m.complete; frame++) {
      if (!p.done && !p.b.moving && p.swing < 0 && !p.down) {
        if (p.address) {
          if (!p.charging) m.press()
          if (p.charge >= m.target) m.release()
        } else p.auto = true
      }
      m.step(dt)
    }
    assert(m.complete, 'hole ' + (i + 1) + ' finished')
    assert.equal(m.final, i === 2)
    for (const golfer of m.players) {
      assert(golfer.done && golfer.b.holed && !golfer.missed)
      assert.equal(dist(golfer.b, m.hole.pin), 0)
      assert.equal(golfer.results.length, i + 1)
      assert.equal(golfer.results[i].strokes, golfer.strokes)
      assert(golfer.strokes >= 1 && golfer.end > 0)
    }
    assert.deepEqual(m.players.map((g) => g.place).sort(), [1, 2, 3])
  }
  const r = m.record()
  assert.equal(r.holes.length, 3)
  assert.equal(
    r.strokes,
    r.holes.reduce((n, h) => n + h.strokes, 0),
  )
  assert.equal(r.relative, r.strokes - 12)
  assert.equal(r.score, r.relative)
  assert(r.longest > 150 && r.putts > 0 && r.puttsIn > 0 && r.elapsed > 0)
  assert(m.players.slice(1).some((g) => g.stats.travel > 30))
})

test('strokes decide Battle Golf, tags only break ties, speed adds ten seconds per stroke', () => {
  const battle = match()
  battle.me.stats.tags = 4
  battle.players[1].stats.tags = 20
  finishHole(battle, [3, 4, 3, 5], [35, 45, 50, 55])
  assert.deepEqual(
    battle.ranking().map((p) => p.id),
    [0, 2, 1, 3],
  )
  assert.equal(battle.record().birdies, 1)
  assert(battle.record().won)
  const speed = match({ mode: 1 })
  finishHole(speed, [4, 3, 3, 2], [19, 30, 45, 56])
  assert.equal(speed.record().score, 59)
  assert.equal(speed.ranking()[0], speed.me)
})

test('Team Battle protects allies and awards the lowest team average', () => {
  const m = match({ mode: 2 })
  const [me, rival, partner] = m.players
  m.impact(me, partner, 0)
  assert.equal(partner.health, 100)
  me.gun = 9
  m.shoot(me)
  assert(me.fx[15] && partner.fx[15] && !rival.fx[15])
  finishHole(m, [5, 4, 2, 4], [30, 40, 50, 60])
  assert.deepEqual(m.teams(), [-0.5, 0])
  assert(m.record().won)
})

test('Royale closes the ring, cuts the weakest finisher and uses time for equal scores', () => {
  const m = match({ mode: 3 })
  m.me.stats.tags = 10
  finishHole(m, [3, 3, 4, 5], [35, 30, 40, 50])
  assert(m.players[3].out)
  assert(!m.final && !m.me.out)
  assert.equal(m.ranking()[0], m.players[1])
  assert.equal(m.record().won, false)
  m.begin(1)
  assert(m.players[3].done && m.players[3].out)
  m.started = true
  m.time = 131 * m.pace
  m.step(dt)
  assert(m.ring < 12 && m.me.missed)
})

test('Classic disables pickups and blasters, Chaos adds pickups, and Free Roam supports driving', () => {
  const classic = match({ mode: 4, assist: 0 })
  classic.toggle()
  assert.equal(classic.me.gun, -1)
  assert.equal(classic.lootList.length, 0)
  classic.me.gun = 0
  classic.shoot(classic.me)
  assert.equal(classic.shots.length, 0)
  assert(classic.record().normal)
  const chaos = match({ mode: 5 })
  assert.equal(chaos.rule, 2)
  assert(chaos.lootList.length > match().lootList.length)
  assert(chaos.target < chaos.guide.power)
  const roam = match({ mode: 6 })
  roam.started = true
  roam.enter(roam.me)
  assert(roam.me.drive)
  tick(roam, 1, { ...blank, forward: 1 })
  assert(roam.me.stats.travel > 1)
  roam.enter(roam.me)
  assert(!roam.me.drive && roam.valid(roam.me.x, roam.me.z))
})

test('all 12 sporting tools spend energy, observe cooldown and apply distinct effects', () => {
  assert.equal(weapons.length, 12)
  for (let i = 0; i < weapons.length; i++) {
    const m = match({ rivals: 1 }),
      [me, rival] = m.players
    me.gun = i
    Object.assign(rival, { x: 0, z: -4, address: false })
    m.shoot(me, 0, 0)
    const energy = 100 - weapons[i][4]
    assert.equal(me.energy, energy)
    assert(me.cd > 0)
    m.shoot(me, 0, 0)
    assert.equal(me.energy, energy)
    if (i === 7) assert(m.shots[0].bounces > 0)
    for (let k = 0; k < 40; k++) m.battle(dt)
    if (i <= 8) assert.equal(rival.health, 100 - weapons[i][5], weapons[i][0])
    if (i === 3) assert(rival.slow > 0)
    if (i === 4) assert(rival.paint > 0)
    if (i === 5) assert(Math.hypot(rival.vx, rival.vz) > 0)
    if (i === 6) assert(rival.frozen > 0)
    if (i === 8) assert(rival.fx[48] > 0)
    if (i === 9) assert(m.safe(me))
    if (i === 10) assert(m.lootList.some((item) => dist(item, me) < 0.1))
    if (i === 11) assert.equal(m.decoys[0].owner, me)
    me.cd = 0
    me.energy = 0
    m.shoot(me)
    assert.equal(me.cd, 0)
  }
})

test('repeat-hit protection, shielded greens and respawning preserve the ball and stroke count', () => {
  const m = match({ rivals: 1 }),
    [me, rival] = m.players
  const lie = { ...me.b }
  Object.assign(me, m.hole.pin)
  m.impact(rival, me, 2)
  assert.equal(me.health, 100)
  Object.assign(me, m.hole.tee)
  me.bag = [10]
  me.strokes = 2
  m.impact(rival, me, 2)
  const first = me.health
  assert(first < 100 && first > 0)
  m.impact(rival, me, 2)
  assert.equal(me.health, first)
  m.time += 2
  m.impact(rival, me, 2)
  assert(me.down > 0 && me.bag.length === 0)
  assert.equal(rival.stats.tags, 1)
  m.started = true
  tick(m, 1.8)
  assert.equal(me.health, 100)
  assert(me.grace > 0 && me.stats.recoveries === 1)
  assert.equal(me.strokes, 2)
  assert.deepEqual(me.b, lie)
  assert(dist(me, me.b) < 4)
})

test('ball interference obeys rule, cooldown, cap, ball guard and protected approach', () => {
  const m = match(),
    [me, rival] = m.players
  m.deflect(rival, me, 5)
  assert(!rival.b.moving && !rival.deflects)
  m.rule = 1
  m.deflect(rival, me, 5)
  assert(!rival.b.moving)
  rival.b.moving = true
  m.deflect(rival, me, 0)
  assert.equal(rival.deflects, 0)
  m.deflect(rival, me, 7)
  assert.equal(rival.deflects, 1)
  m.deflect(rival, me, 7)
  assert.equal(rival.deflects, 1)
  m.rule = 2
  m.time = 14
  rival.b.moving = false
  rival.fx[32] = 10
  m.deflect(rival, me, 0)
  assert.equal(rival.deflects, 1)
  delete rival.fx[32]
  m.deflect(rival, me, 0)
  assert(rival.b.moving && rival.deflects === 2)
  m.time = 30
  m.deflect(rival, me, 0)
  assert.equal(rival.deflects, 2)
  rival.deflects = 0
  Object.assign(rival.b, m.hole.pin)
  m.deflect(rival, me, 5)
  assert.equal(rival.deflects, 0)
})

test('stacked pickups respect two inventory slots and a Blink requires returning to the ball', () => {
  const m = match({ items: 0 }),
    p = m.me
  for (const id of [14, 10, 25, 6]) m.loot(p.x, p.z, id)
  for (let i = 0; i < 4; i++) m.collect(p)
  assert.deepEqual(p.bag, [14, 10])
  assert.equal(m.lootList.filter((x) => x.active).length, 2)
  m.use(p)
  assert(dist(p, p.b) > 18 && !p.address)
  m.press()
  assert(!p.charging && !p.pending)
  m.use(p)
  assert(p.fx[10] > 0)
})

test('out of bounds costs one penalty, shield blocks it and a Mulligan restores the prior score', () => {
  for (const shield of [false, true]) {
    const m = match({ rivals: 1 }),
      p = m.me
    m.players[1].delay = 30
    if (shield) {
      p.bag = [8]
      m.use(p)
    }
    p.yaw = Math.PI / 2
    m.press()
    tick(m, 1.4)
    m.release()
    tick(m, 12)
    assert.equal(p.b.penalty, 'ob')
    assert.equal(dist(p.b, m.hole.tee), 0)
    assert.equal(p.strokes, shield ? 1 : 2)
    assert.equal(p.stats.ob, shield ? 0 : 1)
    assert(!p.fx[8])
    p.bag = [7]
    m.use(p)
    assert.equal(p.strokes, 0)
    assert.equal(p.stats.ob, 0)
    assert.equal(p.b.penalty, '')
  }
})

test('precision and simulation wait for the timing input before launching', () => {
  for (const swing of [1, 2]) {
    const m = match({ swing })
    m.press()
    tick(m, 0.6)
    m.release()
    assert(m.me.timing && !m.me.b.moving && !m.me.pending)
    tick(m, 0.375)
    m.press()
    assert(Math.abs(m.me.pending.error) < 0.05)
    tick(m, 0.4)
    assert(m.me.b.moving && m.me.strokes === 1)
  }
})

test('a player can enter a cart, drive to the actual lie, and address the next shot', (t) => {
  t.mock.method(Math, 'random', stream('cart showcase'))
  const m = match({ intensity: 0 }),
    p = m.me
  m.press()
  tick(m, 1.4)
  m.release()
  tick(m, 17)
  assert.equal(p.strokes, 1)
  assert(!p.b.moving && !p.address)
  const lie = { ...p.b }
  m.enter(p)
  assert(p.drive && dist(p, p.cart) < 0.01)
  p.auto = true
  for (let i = 0; i < 120 * 55 && !p.address; i++) m.step(dt)
  assert(p.stats.travel > 150 && !p.drive && p.address)
  assert.equal(dist(p, p.b), 0)
  assert.deepEqual(p.b, lie)
  assert.equal(p.strokes, 1)
})

test('a tag does not teleport the victim down the fairway or reset a drive', () => {
  const m = match(),
    [p, r] = m.players
  p.b.x = 1
  p.b.z = -210
  p.address = false
  p.strokes = 1
  m.impact(r, p, 2)
  m.time += 2
  m.impact(r, p, 2)
  m.started = true
  tick(m, 1.9)
  assert(dist(p, m.hole.tee) < 5)
  assert.equal(p.strokes, 1)
  assert.equal(p.b.z, -210)
})

test('a real bolt spoils the queued drive without restarting the swing or moving the lie', () => {
  const m = match({ rivals: 1 }),
    [p, r] = m.players
  m.toggle()
  tick(m, 4)
  assert.equal(r.charge, 0)
  for (let i = 0; i < 120 * 12 && !r.pending; i++) m.step(dt)
  assert(r.pending)
  const ball = { ...r.b },
    planned = { ...r.pending },
    target = m.torso(r)
  m.shoot(p, Math.atan2(p.x - target.x, p.z - target.z), -0.1)
  tick(m, 0.18)
  assert(r.flinch > 0 && r.swing > 0)
  assert.match(m.message, /Downswing/)
  assert.deepEqual(r.pending, planned)
  assert.equal(r.strokes, 0)
  assert.deepEqual(r.b, ball)
  strike(m.c, ball, planned)
  tick(m, m.untilContact(r) + 0.04)
  assert(r.b.moving)
  assert.equal(r.strokes, 1)
  assert.equal(r.mishit, null)
  assert(Math.hypot(r.b.vx, r.b.vz) < 0.9 * Math.hypot(ball.vx, ball.vz))
  assert(Math.abs(Math.atan2(r.b.vx, -r.b.vz) - Math.atan2(ball.vx, -ball.vz)) > 0.03)
  const launched = { ...r.b }
  m.impact(m.players[0], r, 0) // repeat-hit protection
  assert.deepEqual(r.b, launched)
  tick(m, 1.1)
  const flight = { ...r.b },
    hp = r.health
  m.impact(p, r, 0)
  assert(r.health < hp)
  assert.deepEqual(r.b, flight)
  assert.equal(r.mishit, null)
  assert.equal(r.strokes, 1)
})
test('both sides lose more power and direction the closer a hit lands to impact', () => {
  const shot = { power: 0.9, club: 0, yaw: 0, spin: 0, curve: 0 }
  function hit(id, phase, side = 1, club = 0) {
    const m = match({ rivals: 1 }),
      p = m.players[id],
      a = m.players[1 - id]
    Object.assign(p, { club, yaw: 0, charge: 0.1, charging: !id, delay: m.windupTime(p) * 0.9 })
    a.x = p.x + side * 3
    if (phase != null) {
      m.animateShot(p, { ...shot, club })
      p.swing = phase * 0.32
    }
    m.impact(a, p, 0)
    const planned = { ...shot, club }
    const result = m.adjustedShot(p, planned)
    assert.deepEqual(m.adjustedShot(p, planned), result)
    return result
  }
  for (const phase of [null, 0.1, 0.95]) {
    const human = hit(0, phase),
      rival = hit(1, phase)
    assert.equal(human.power, rival.power)
    assert.equal(human.yaw, rival.yaw)
    assert(Math.abs(human.curve - rival.curve) < 1e-12)
  }
  const early = hit(0, null),
    mid = hit(0, 0.1),
    late = hit(0, 0.95),
    putt = hit(0, 0.95, 1, 13)
  assert(shot.power > early.power && early.power > mid.power && mid.power > late.power)
  assert(early.yaw > 0 && mid.yaw > early.yaw && late.yaw > mid.yaw)
  assert.equal(hit(1, 0.95, -1).yaw, -late.yaw)
  assert(putt.power > late.power && putt.yaw < late.yaw && putt.curve === 0)
  assert(late.curve < mid.curve)
})
test('backswing hits respect protected greens, shields, team rules and classic mode', () => {
  for (const rule of ['green', 'shield', 'team', 'classic', 'normal']) {
    const m = match({ rivals: 2, mode: rule === 'classic' ? 4 : rule === 'team' ? 2 : 0 }),
      r = m.players[2]
    m.started = true
    r.delay = 0.95
    m.step(dt)
    assert(m.windingUp(r))
    if (rule === 'green') Object.assign(r, m.hole.pin)
    if (rule === 'shield') r.fx[15] = 3
    m.impact(m.me, r, 0)
    assert(m.windingUp(r))
    assert.equal(!!r.mishit, rule === 'normal')
    tick(m, m.untilContact(r) + 0.04)
    assert.equal(r.strokes, 1)
  }
})
test('a nearby rival draws, fires an actual bolt at the charging player and resumes golf', () => {
  const m = match(),
    p = m.me
  m.press()
  const { actor, at } = m.threat
  tick(m, at - 0.2)
  assert.equal(actor.gun, 0)
  assert.equal(p.health, 100)
  tick(m, 0.4)
  assert(p.charging && p.mishit && p.health < 100)
  assert(m.nextCounter > m.time)
  m.release()
  const predicted = m.adjustedShot(p, p.pending)
  tick(m, 0.35)
  assert.equal(p.strokes, 1)
  assert(p.b.moving)
  assert.equal(m.flightYaw, predicted.yaw)
  assert.equal(actor.gun, -1)
  assert.equal(m.threat, null)
  tick(m, m.untilContact(actor) + 0.04)
  assert.equal(actor.strokes, 1)
})
test('quick swings, cover, camouflage, shields, cooldown and disabled combat prevent counter fire', () => {
  for (const rule of [
    'quick',
    'cover',
    'hidden',
    'shield',
    'cooldown',
    'off',
    'classic',
    'far',
    'team',
    'busy',
  ]) {
    const m = match({
      rivals: rule === 'team' ? 2 : 1,
      mode: rule === 'team' ? 2 : rule === 'classic' ? 4 : 0,
      intensity: rule === 'off' ? 0 : 1,
    })
    const [p, r] = m.players
    if (rule === 'cover') m.blocks = [{ x: (r.x + p.x - 0.61) / 2, z: (r.z + p.z) / 2, h: 4, r: 0.25 }]
    if (rule === 'hidden') p.fx[16] = 5
    if (rule === 'shield') p.fx[15] = 5
    if (rule === 'cooldown') m.nextCounter = 3
    if (rule === 'far') r.x += 55
    if (rule === 'team') r.done = true
    if (rule === 'busy') r.delay = 1
    m.press()
    if (rule === 'quick') {
      assert(m.threat)
      tick(m, 0.2)
      m.release()
    } else assert.equal(m.threat, null, rule)
    tick(m, 1.9)
    assert.equal(m.threat, null)
    assert.equal(p.health, 100)
    assert.equal(p.mishit, null)
    assert.equal(r.energy, 100)
  }
})
test('timing inputs and assistance cannot undo a hit, and only the strongest hit applies', () => {
  for (const swing of [0, 1, 2]) {
    const m = match({ swing, rivals: 3 }),
      [p, a, b, c] = m.players
    m.nextCounter = 10
    m.press()
    tick(m, 0.55)
    m.impact(a, p, 6)
    assert(!p.frozen && p.charging)
    const first = p.mishit
    m.release()
    if (swing) {
      assert(p.timing)
      tick(m, 0.38)
      m.press()
    }
    assert.equal(p.mishit, first)
    tick(m, 0.24)
    m.impact(b, p, 0)
    const strongest = p.mishit
    assert(strongest.loss > first.loss)
    m.impact(c, p, 0)
    assert.equal(p.mishit, strongest)
    const shot = m.adjustedShot(p, p.pending)
    assert.equal(shot.power, p.pending.power * (1 - strongest.loss / 100))
    tick(m, 0.1)
    assert.equal(m.flightYaw, shot.yaw)
    assert.equal(p.strokes, 1)
    assert.deepEqual(m.adjustedShot(p, shot), shot)
  }
})
test('a tag or shockwave during either backswing lets the ball launch once before recovery', () => {
  for (const id of [0, 1]) {
    const m = match({ rivals: 1, interference: 2 }),
      p = m.players[id],
      a = m.players[1 - id]
    m.nextCounter = 10
    if (!id) m.press()
    else {
      m.toggle()
      p.delay = 1
    }
    tick(m, 0.5)
    assert(m.windingUp(p))
    p.health = 10
    a.gun = 5
    m.shoot(a)
    assert.equal(p.tagAfter, a.id)
    assert.equal(p.down, 0)
    assert.equal(p.deflects, 0)
    assert(!p.b.moving && p.address && p.mishit)
    tick(m, id ? m.untilContact(p) + 0.04 : 1.1)
    assert(p.down > 0 && p.b.moving)
    assert.equal(p.strokes, 1)
    assert.equal(a.stats.tags, 1)
    tick(m, 2)
    assert.equal(p.down, 0)
    assert.equal(p.strokes, 1)
  }
})
test('counter hits use arrival time during a released swing and a last-second shield blocks them', () => {
  for (const shield of [false, true]) {
    const m = match({ rivals: 1 }),
      p = m.me
    m.press()
    const { at, actor } = m.threat
    tick(m, at - 0.2)
    m.release()
    const planned = { ...p.pending }
    for (let i = 0; i < 32 && !m.shots.length; i++) m.step(dt)
    assert.equal(m.shots[0]?.owner, actor)
    if (shield) {
      p.fx[15] = 3
    }
    tick(m, 0.07)
    assert.deepEqual(p.pending, planned)
    if (shield) assert.equal(p.mishit, null)
    else assert(p.mishit.loss > 20)
    tick(m, 0.1)
    assert.equal(p.strokes, 1)
    assert.equal(m.flightYaw === planned.yaw, shield)
  }
})

test('rival pace lengthens setup and both swing phases without slowing the player', () => {
  const timings = []
  for (const pace of [0, 1, 2]) {
    const m = match({ pace, rivals: 1, intensity: 0 }),
      [p, r] = m.players
    m.press()
    tick(m, 0.65)
    assert(Math.abs(p.charge - 0.5) < 0.01)
    m.release()
    tick(m, 0.31)
    assert.equal(p.strokes, 1)
    while (!r.charge && m.time < 20) m.step(dt)
    assert(r.charge > 0)
    const begin = m.time,
      count = m.untilContact(r)
    while (!r.pending && m.time < 24) m.step(dt)
    assert(r.pending)
    const top = m.time
    while (!r.strokes && m.time < 27) m.step(dt)
    assert.equal(r.strokes, 1)
    assert(Math.abs(m.time - begin - count) < 0.02)
    timings.push([begin, top - begin, m.time - top])
  }
  assert.equal(defaults.pace, 1)
  for (let i = 0; i < 3; i++) {
    assert(timings[1][i] > timings[0][i] * 1.8)
    assert(timings[2][i] > timings[1][i] * 1.35)
  }
})
test('the point of impact changes the power and direction tradeoff for either golfer', () => {
  function sample(id, part, side) {
    const m = match({ rivals: 1 }),
      p = m.players[id],
      a = m.players[1 - id]
    m.animateShot(p, { club: 0, power: 1, yaw: 0, curve: 0, spin: 0 })
    p.swing = 0.28
    m.impact(a, p, 0, { part, side, vx: 1, vz: 0 })
    assert.equal(p.reaction.side, side)
    assert.equal(p.mishit.part, part)
    assert.equal(p.strokes, 0)
    return m.adjustedShot(p, p.pending)
  }
  for (const id of [0, 1]) {
    const leg = sample(id, 'leg', 1),
      arm = sample(id, 'arm', -1),
      body = sample(id, 'body', 1)
    assert(leg.power < body.power && body.power < arm.power)
    assert(Math.abs(arm.yaw) > Math.abs(body.yaw) && Math.abs(body.yaw) > Math.abs(leg.yaw))
    assert(Math.abs(arm.curve) > Math.abs(body.curve))
  }
})
