import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spreadOffsets, placeBubbles, MIN_GAP, stageItem, fitOffset } from '../src/stage/overlap.js'
import { ROOMS } from '../src/stage/layout.js'

test('같은 자리에서 같이 걷는 두 사람은 간격을 두고 벌어진다', () => {
  const off = spreadOffsets([{ id: 'khice', x: 300, y: 400 }, { id: 'tei', x: 300, y: 400 }])
  assert.equal(Math.abs((300 + off.khice) - (300 + off.tei)), MIN_GAP)
  assert.equal(off.khice + off.tei, 0, '가운데는 그대로')
  // 매 프레임 같은 순서 (뒤바뀌며 떨리지 않게)
  assert.deepEqual(spreadOffsets([{ id: 'tei', x: 300, y: 400 }, { id: 'khice', x: 300, y: 400 }]), off)
})

test('멀리 있거나 다른 층이면 건드리지 않는다, 셋이 붙어 있으면 줄 세운다', () => {
  assert.deepEqual(spreadOffsets([{ id: 'a', x: 100, y: 400 }, { id: 'b', x: 200, y: 400 }, { id: 'c', x: 100, y: 250 }]), { a: 0, b: 0, c: 0 })
  const off = spreadOffsets([{ id: 'a', x: 500, y: 400 }, { id: 'b', x: 505, y: 402 }, { id: 'c', x: 510, y: 398 }])
  const xs = ['a', 'b', 'c'].map((id, i) => [500, 505, 510][i] + off[id]).sort((p, q) => p - q)
  assert.ok(xs[1] - xs[0] >= MIN_GAP - 0.01 && xs[2] - xs[1] >= MIN_GAP - 0.01, xs.join(','))
})

test('지나가는 사람은 앉거나 누운 사람을 밀지 않는다 (걷는 사람끼리·멈춘 사람끼리만 벌린다)', () => {
  const off = spreadOffsets([stageItem('sit', 312, 420, false), stageItem('walker', 315, 420, true)])
  assert.deepEqual(off, { sit: 0, walker: 0 })
  const two = spreadOffsets([stageItem('a', 312, 420, true), stageItem('b', 315, 420, true)])
  assert.equal(Math.abs(315 + two.b - (312 + two.a)), MIN_GAP)
})

test('누운 사람은 제자리, 옆에 선 사람이 비켜 선다', () => {
  const off = spreadOffsets([stageItem('lie', 312, 420, false, true), stageItem('stand', 320, 420, false)])
  assert.equal(off.lie, 0)
  assert.equal(320 + off.stand - 312, MIN_GAP)
})

test('벽 너머로 밀지 않는다: 다른 방끼리는 안 벌리고, 벽 쪽 무리는 방 안으로', () => {
  // 부엌(560~780)과 회의실(780~960) 벽 양쪽
  assert.deepEqual(spreadOffsets([stageItem('k', 775, 420, true), stageItem('m', 785, 420, true)]), { k: 0, m: 0 })
  const off = spreadOffsets([stageItem('a', 565, 420, true), stageItem('b', 566, 420, true)])
  for (const [id, x] of [['a', 565], ['b', 566]]) assert.ok(x + off[id] >= ROOMS.kitchen.x, `${id} ${x + off[id]}`)
  assert.ok(fitOffset(565, 420, -30) >= ROOMS.kitchen.x - 565)
})

test('계단 위에서는 옆으로 밀지 않는다 (허공에 뜨지 않게)', () => {
  const y = 330 // stairs_up 가운데
  assert.deepEqual(spreadOffsets([stageItem('a', 520, y, true), stageItem('b', 521, y, true)]), { a: 0, b: 0 })
  assert.equal(fitOffset(520, y, 17), 0)
  // 계단참(방 밖 바닥)을 지나는 사람끼리도 층이 다르면 안 벌린다
  assert.deepEqual(spreadOffsets([stageItem('a', 520, 240, true), stageItem('b', 521, 420, true)]), { a: 0, b: 0 })
  // 계단 바로 앞 바닥: 계단 끝까지 남은 거리만큼만
  assert.ok(Math.abs(fitOffset(480, 420, 17)) <= 6.01)
})

const overlaps = (p, q) => Math.abs(p.x - q.x) < (p.w + q.w) / 2 && p.bottom > q.bottom - q.h && p.bottom - p.h < q.bottom

test('말풍선이 겹치면 위로 쌓고, 안 겹치면 그대로 둔다', () => {
  const placed = placeBubbles([
    { id: 'a', x: 300, bottom: 340, w: 200, h: 50 },
    { id: 'b', x: 340, bottom: 340, w: 180, h: 68 },
    { id: 'c', x: 330, bottom: 338, w: 120, h: 32 },
    { id: 'far', x: 800, bottom: 340, w: 100, h: 32 },
  ], { maxX: 1000 })
  for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) assert.ok(!overlaps(placed[i], placed[j]), `${placed[i].id}/${placed[j].id}`)
  assert.equal(placed.find((b) => b.id === 'far').lift, 0)
  assert.ok(placed.some((b) => b.lift > 0))
})

test('말풍선이 무대 밖으로 나가면 안으로 밀어 넣는다', () => {
  const [b] = placeBubbles([{ id: 'a', x: 10, bottom: 100, w: 120, h: 30 }], { minX: 4, maxX: 1000 })
  assert.equal(b.x, 64)
})

test('아이콘 풍선은 그대로 두고 말풍선이 그 위로 피한다', () => {
  const fixed = [{ id: 'icon-x', x: 320, bottom: 340, w: 40, h: 28 }]
  const [b] = placeBubbles([{ id: 'a', x: 300, bottom: 340, w: 160, h: 40 }], { fixed, maxX: 1000 })
  assert.ok(b.bottom <= 340 - 28 - 4)
})

test('위로 쌓다가 무대 위쪽을 넘으면 옆으로 비켜 놓는다', () => {
  // 다락 (머리 위 약 -14), 무대 위쪽 끝 -150. 둘째를 위로 쌓으면 -190 까지 올라가 잘린다
  const placed = placeBubbles([
    { id: 'a', x: 500, bottom: -14, w: 180, h: 86 },
    { id: 'b', x: 510, bottom: -14, w: 180, h: 86 },
  ], { minX: 4, maxX: 996, minY: -146 })
  for (const b of placed) assert.ok(b.bottom - b.h >= -146 - 0.01, `${b.id} top ${b.bottom - b.h}`)
  assert.ok(!overlaps(placed[0], placed[1]))
})
