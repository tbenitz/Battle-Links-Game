import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { register } from 'node:module'
import { firstContact, response } from '../src/impact.js'

// Match the browser import map without installing a different Three.js version.
const three = new URL('../vendor/three.module.min.js', import.meta.url)
register(
  'data:text/javascript,' +
    encodeURIComponent(
      `export function resolve(id,ctx,next) {
    return id === 'three' ? {url:${JSON.stringify(three.href)},shortCircuit:true} : next(id,ctx)
  }`,
    ),
)
const T = await import(three.href)
const { makeGolfer } = await import('../src/models.js')
const { prepareTour, hasTour } = await import('../src/tour.js')

test('a fast projectile clips the front arm before the torso and misses empty space', () => {
  const point = (x, y, z = 0) => ({ x, y, z })
  const body = { part: 'body', side: 0, a: point(0, 0), b: point(0, 1), radius: 0.16 }
  const arm = { part: 'arm', side: 1, a: point(-0.35, 0.3), b: point(-0.35, 1), radius: 0.06 }
  const zones = [body, arm]
  const front = firstContact(point(-0.6, 0.44), point(0.6, 0.44), zones)
  assert.equal(front.part, 'arm')
  assert.equal(front.side, 1)
  assert(Math.abs(front.point.x + 0.475) < 1e-10)
  assert.equal(firstContact(point(0.6, 0.44), point(-0.6, 0.44), zones).part, 'body')
  assert.equal(firstContact(point(-0.35, 1.3), point(-0.35, 0.94), zones).part, 'arm')
  assert.equal(firstContact(point(-0.3, 0.74), point(-0.3, 0.74), zones).part, 'arm')
  assert.equal(firstContact(point(-0.6, 0.55, 0.5), point(0.6, 0.55, 0.5), zones), null)
})

test('the animated joints follow both sides, planted foot and wrist recovery on the actual tour rig', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => new Response(await readFile(url)))
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  await prepareTour()
  assert(hasTour())
  const model = makeGolfer()
  const stance = { x: 1.5, z: -3, y: 0, yaw: 1.1, charge: 0.7, swing: -1, address: true }
  const pose = (state) => model.userData.hitZones({ ...stance, ...state }, 0)
  const neutral = pose({})
  assert.equal(neutral.length, 12)
  const joint = (zones, part, side) => zones.filter((z) => z.part === part && z.side === side)[1].b
  for (const side of [-1, 1]) {
    const state = {
      flinch: 0.89,
      reaction: { part: 'leg', side, dx: 1, dz: 0, severity: 0.8, duration: 1.16 },
    }
    const buckled = pose(state)
    assert(joint(buckled, 'leg', side).y > joint(neutral, 'leg', side).y + 0.05)
    assert(joint(buckled, 'leg', -side).distanceTo(joint(neutral, 'leg', -side)) < 0.001)
    assert(buckled[0].a.y < neutral[0].a.y - 0.08)
    state.reaction.part = 'arm'
    state.reaction.duration = 0.89
    state.flinch = 0.75
    const twist = pose(state)
    assert(joint(twist, 'arm', side).distanceTo(joint(neutral, 'arm', side)) > 0.065)
    assert.equal(Math.abs(response({ ...state, swing: 0.32 }).jerk), 0)
    assert.equal(response({ ...state, flinch: 0 }), null)
    assert(joint(pose({ ...state, flinch: 0 }), 'arm', side).distanceTo(joint(neutral, 'arm', side)) < 0.001)
  }
})
