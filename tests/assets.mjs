import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const asset = (name) => readFileSync(new URL('../assets/' + name, import.meta.url))
test('indexed course meshes, skinned vertices and material regions stay in bounds', () => {
  for (const [part, size] of Object.entries({ stone: 24, ash: 12, elm: 12, fir: 12, tour: 14 })) {
    const data = asset(part + '.bin'),
      n = data.readUInt32LE(0),
      triangles = data.readUInt32LE(4) * (part === 'tour' ? 1 : 3)
    assert.equal(data.length, 8 + size * n + 2 * triangles)
    const start = 8 + (part === 'stone' ? 12 : size) * n
    for (let i = 0; i < triangles; i++) assert(data.readUInt16LE(start + 2 * i) < n)
    if (part === 'tour') {
      const regions = new Set()
      for (let i = 8; i < start; i += 14) {
        assert(data[i + 10] < 13 && data[i + 11] < 13)
        regions.add(data[i + 13])
      }
      assert.deepEqual([...regions].sort(), [0, 1, 2, 3])
    }
  }
})
test('captured poses include a raised backswing, contact and two continuous locomotion loops', () => {
  const data = asset('tour-motion.bin')
  const point = (frame, joint, axis) => data.readInt16LE(2 * (42 * frame + joint * 3 + axis))
  assert.equal(data.length, 174 * 84)
  for (const hand of [6, 13]) {
    assert(point(40, hand, 1) > point(0, hand, 1) + 350)
    assert(Math.abs(point(65, hand, 2)) < 130)
    assert(point(92, hand, 1) > point(65, hand, 1) + 380)
  }
  for (const [start, end] of [
    [97, 142],
    [143, 173],
  ]) {
    assert(data.subarray(start * 84, (start + 1) * 84).equals(data.subarray(end * 84, (end + 1) * 84)))
    assert(Math.abs(point(start, 2, 2) - point(start, 9, 2)) > 250)
  }
})
