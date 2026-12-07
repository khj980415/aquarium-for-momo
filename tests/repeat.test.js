import { test } from 'node:test'
import assert from 'node:assert/strict'
import { world, clone } from './helpers.js'
import { repeatMul, todayCount, REPEAT_DECAY } from '../src/engine/brain.js'

test('같은 날 같은 활동은 할수록 덜 고른다 (잠은 제외, 먹기·장난은 약하게)', () => {
  assert.equal(repeatMul({ id: 'x' }, 0), 1)
  assert.equal(repeatMul({ id: 'x' }, 2), REPEAT_DECAY ** 2)
  assert.equal(repeatMul({ id: 'sleep', sleep: true }, 3), 1)
  assert.ok(repeatMul({ id: 'x', tags: ['먹기'] }, 1) > REPEAT_DECAY)
  assert.ok(repeatMul({ id: 'x', tags: ['장난'] }, 1) > REPEAT_DECAY)
  assert.equal(repeatMul({ id: 'x', repeatDecay: 0.9 }, 1), 0.9)
})

test('오늘 횟수는 날이 바뀌면 새로 세고, 저장/불러오기에 남는다', () => {
  const w = world({ seed: 'a' }).tick(600)
  const c = w.chars.tei
  const day = c.today.day
  const some = Object.keys(c.today.counts)[0]
  assert.ok(some && todayCount(c, some, day) >= 1)
  assert.equal(todayCount(c, some, day + 1), 0)
  const w2 = world({ seed: 'a' })
  w2.importState(clone(w.exportState()))
  assert.deepEqual(w2.chars.tei.today, c.today)
})

test('하루 최다 반복 활동이 하루 4번을 넘지 않는다 (시드 2개 × 7일 평균)', () => {
  const seeds = ['a', 'b'], days = 7, sum = {}
  for (const seed of seeds) {
    const w = world({ seed }).tick(1440 * days)
    for (const c of w.list) for (const [id, n] of Object.entries(w.stats.chars[c.id].actionCount)) sum[`${c.id}:${id}`] = (sum[`${c.id}:${id}`] ?? 0) + n / seeds.length / days
  }
  const top = Object.entries(sum).sort((a, b) => b[1] - a[1])[0]
  assert.ok(top[1] <= 4, `${top[0]} 하루 ${top[1].toFixed(1)}번`)
})
