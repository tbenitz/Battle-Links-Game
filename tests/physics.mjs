import test from 'node:test'
import assert from 'node:assert/strict'
import { clubs, ballAt, strike, stepBall, plan, newCart, stepCart } from '../src/physics.js'
import { course, stream } from '../src/land-course.js'

const dt = 1 / 120,
  calm = { x: 0, z: 0 }
const flat = { height: () => 0, surface: (x, z) => (z > -4 ? 'tee' : 'fairway') }
const green = { ...flat, surface: () => 'green' }
const putt = { club: 13, power: 0.23, yaw: 0 }
const drive = { club: 0, power: 1, yaw: 0 }

function play(c, b, h, shot, wind = calm) {
  strike(c, b, shot)
  const events = []
  for (let i = 0; i < 4000 && b.moving; i++) {
    const event = stepBall(c, b, h, wind, dt)
    if (event) events.push(event)
    assert(Number.isFinite(b.x + b.y + b.z))
  }
  assert(!b.moving, 'simulation settled')
  return { b, events }
}

test('bag has 14 distinct calibrated clubs', () => {
  let prev = Infinity
  assert.equal(clubs.length, 14)
  for (const [club, { range, short }] of clubs.entries()) {
    const c = club === 13 ? green : flat
    const { b } = play(c, ballAt(c, 0, 0), null, { ...drive, club })
    assert(-b.z < prev && Math.abs(-b.z - range) < 1, short)
    prev = -b.z
  }
})

test('shot shaping, wind, timing and terrain have independent effects', () => {
  const shot = (s, c = flat, w = calm) => play(c, ballAt(c, 0, 0), null, { ...drive, ...s }, w).b
  assert(shot({ curve: 1 }).x > 10)
  assert(shot({ curve: -1 }).x < -10)
  assert(shot({ error: -1 }).x < -10)
  assert(shot({}, flat, { x: 6, z: 0 }).x > 5)
  assert(Math.abs(shot({ calm: true }, flat, { x: 6, z: 0 }).x) < 0.01)
  assert(shot({ club: 8, spin: 1 }).z > shot({ club: 8, spin: 0 }).z)
  assert(shot({ boost: 1.2 }).z < shot({}).z)
  assert(shot({}, { ...flat, surface: (x, z) => (z < -30 ? 'sand' : 'tee') }).z > shot({}).z)
  const downhill = { ...green, height: (x, z) => z * 0.026 }
  assert(shot(putt, downhill).z < shot(putt, green).z)
})

test('cup requires crossing the opening at a catchable speed', () => {
  const hit = (x, power) => play(green, ballAt(green, x, 0), { pin: { x: 0, z: -1 } }, { ...putt, power })
  assert(hit(0.01, 0.23).b.holed)
  assert(!hit(0, 0.18).b.holed)
  assert(!hit(0.06, 0.23).b.holed)
  assert.deepEqual(hit(0, 0.8).events, ['rim'])
  assert.deepEqual(hit(0.046, 0.26).events, ['rim'])
})

test('water and boundaries return to the lie, a skip saves one crossing', () => {
  for (const hazard of ['ob', 'water']) {
    const c = { ...flat, surface: (x, z) => (z < -225 && z > -239 ? hazard : flat.surface(x, z)) }
    const { b } = play(c, ballAt(c, 0, 0), null, drive)
    assert.equal(b.penalty, hazard)
    assert.equal(b.z, 0)
    if (hazard === 'water') {
      const skipped = play(c, ballAt(c, 0, 0), null, { ...drive, skip: true })
      assert(skipped.events.includes('skip') && skipped.b.z < -240)
    }
  }
})

test('narrow trunks deflect full speed drives and a ghost bypasses one', () => {
  const c = { ...flat, obstacles: [{ x: 0, z: -4, r: 0.1, h: 8, type: 'tree' }] }
  const hit = play(c, ballAt(c, 0, 0), null, drive)
  assert(hit.events.includes('tree') && hit.b.z > 0)
  assert(play(c, ballAt(c, 0, 0), null, { ...drive, ghost: true }).b.z < -240)
})

test('AI plays tee to cup across 180 holes, with crosswind and elevation', () => {
  const rng = stream('test wind')
  for (let i = 0; i < 10; i++) {
    const c = course('Summit', 18, i)
    for (const h of c.holes) {
      const b = ballAt(c, h.tee.x, h.tee.z),
        wind = { x: 16 * rng() - 8, z: 16 * rng() - 8 }
      for (let stroke = 0; stroke < 10 && !b.holed; stroke++) {
        const shot = plan(c, b, h, wind, 1)
        assert(shot.power > 0 && shot.power <= 1)
        play(c, b, h, shot, wind)
      }
      assert(b.holed, 'theme ' + i + ' hole ' + (h.index + 1))
    }
  }
})

test('all chassis steer, accelerate, brake, jump and respect collisions', () => {
  const tree = { ...flat, obstacles: [{ x: 0, z: -6, r: 0.5, h: 8, type: 'tree' }] }
  for (let type = 0; type < 8; type++) {
    const cart = newCart(tree, 0, 0, 0, type)
    for (let i = 0; i < 180; i++) stepCart(tree, cart, { gas: 1, damage: true }, dt)
    assert(cart.z > -6 && cart.health < 100)
    const moving = newCart(flat, 0, 0, 0, type)
    for (let i = 0; i < 240; i++) stepCart(flat, moving, { gas: 1, turn: 0.25 }, dt)
    assert(moving.x < 0 && moving.yaw > 0)
    for (let i = 0; i < 180; i++) stepCart(flat, moving, { brake: true }, dt)
    assert.equal(moving.speed, 0)
    stepCart(flat, moving, { jump: true }, dt)
    assert(moving.air && moving.y > 0)
    for (let i = 0; i < 240; i++) stepCart(flat, moving, {}, dt)
    assert(!moving.air && moving.y === 0)
  }
})
