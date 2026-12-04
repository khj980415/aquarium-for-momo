import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRng } from '../src/engine/rng.js'

test('같은 시드 → 같은 수열', () => {
  const a = createRng('momo'), b = createRng('momo')
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next())
})

test('다른 시드 → 다른 수열', () => {
  const a = createRng(1), b = createRng(2)
  assert.notEqual(a.next(), b.next())
})

test('상태 저장·복원', () => {
  const a = createRng(7)
  a.next(); a.next()
  const s = a.getState()
  const x = a.next()
  a.setState(s)
  assert.equal(a.next(), x)
})

test('int 는 양 끝을 포함한다', () => {
  const r = createRng(3)
  const seen = new Set()
  for (let i = 0; i < 500; i++) seen.add(r.int(1, 3))
  assert.deepEqual([...seen].sort(), [1, 2, 3])
})
