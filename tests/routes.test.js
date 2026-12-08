import test from 'node:test'
import assert from 'node:assert/strict'
import { edgeRoute, pointOnRoute, frameRoute, FLIGHTS, walkMinutes } from '../src/stage/routes.js'
import { computeTargets } from '../src/stage/positions.js'
import { STAIR } from '../src/stage/layout.js'
import { data, world } from './helpers.js'
import { walkMinutesFor } from '../src/engine/emotes.js'

const FLOORS = [60, 240, 420, 600]
const inStair = (p) => p.x >= STAIR.x && p.x <= STAIR.x + STAIR.w
// 모든 점은 어느 층 바닥 위에 있거나, 계단칸 안에 있어야 한다 (허공·벽 속을 가로지르지 않음)
const onWalkable = (p) => FLOORS.some((y) => Math.abs(p.y - y) < 0.5) || inStair(p)

test('모든 연결 칸의 경로가 바닥이나 계단 위로만 지나간다', () => {
  const links = data().places.links
  for (const [a, b] of [...links, ...links.map(([x, y]) => [y, x])]) {
    const r = edgeRoute(a, b)
    for (let t = 0; t <= 1.0001; t += 0.02) {
      const p = pointOnRoute(r, t)
      assert.ok(onWalkable(p), `${a}→${b} t=${t.toFixed(2)} (${p.x.toFixed(0)},${p.y.toFixed(0)})`)
    }
    // 층이 다른 구간(대각선)은 계단칸 안에서만
    for (let i = 1; i < r.length; i++) {
      if (Math.abs(r[i].y - r[i - 1].y) > 0.5) assert.ok(inStair(r[i]) && inStair(r[i - 1]), `${a}→${b} 계단 밖 대각선`)
    }
  }
})

test('방 → 계단 → 다른 층 방으로 이어지는 경로가 끊기지 않는다', () => {
  const r1 = edgeRoute('room_couple', 'stairs_up')
  const r2 = edgeRoute('stairs_up', 'hall')
  assert.deepEqual(r1[r1.length - 1], r2[0])
  assert.equal(Object.keys(FLIGHTS).length, 3)
})

test('틱 사이 보간: 칸을 넘어가는 순간에도 길을 따라간다', () => {
  const a = { x: 0, y: 0, move: { from: 'room_couple', to: 'stairs_up', t: 0.5 } }
  const b = { x: 0, y: 0, move: { from: 'stairs_up', to: 'hall', t: 0 } }
  const r = frameRoute(a, b)
  for (let t = 0; t <= 1; t += 0.05) assert.ok(onWalkable(pointOnRoute(r, t)))
})

test('computeTargets: 이동 중인 캐릭터 좌표가 길 위에 있다', () => {
  const snap = { chars: [{ id: 'khice', node: 'room_couple', moving: { from: 'room_couple', to: 'stairs_up', progress: 0.7 } }] }
  const t = computeTargets(snap)
  assert.ok(onWalkable(t.khice))
  assert.equal(t.khice.pose, 'walk')
})

test('computeTargets: 무릎베개는 베는 사람이 누워 앉은 사람 쪽으로 머리를 둔다', () => {
  const act = (role, partner) => ({ id: 'lap_pillow', kind: 'interaction', phase: 'do', role, partner })
  const snap = { chars: [
    { id: 'khice', node: 'hall', object: 'sofa', activity: act('initiator', 'tei') },
    { id: 'tei', node: 'hall', object: 'sofa', activity: act('target', 'khice') },
  ] }
  const t = computeTargets(snap)
  assert.equal(t.khice.pose, 'lie')
  assert.equal(t.tei.pose, 'sit')
  assert.equal(t.khice.face, Math.sign(t.tei.x - t.khice.x), '머리(누운 그림 오른쪽)가 무릎 쪽')
  assert.ok(Math.abs(t.tei.x - t.khice.x) < 30, '붙어 있다')
  // 아직 걸어오는 중이면 평소처럼
  snap.chars[0].activity.phase = 'walk'
  assert.notEqual(computeTargets(snap).khice.pose, 'lie')
})

test('틱 사이 보간: 소파에서 내려와 걸을 때 비스듬히 가로지르지 않는다', () => {
  const a = { x: 290, y: 398, baseY: 420 } // 소파 위
  const b = { x: 200, y: 420, baseY: 420 }
  const r = frameRoute(a, b)
  for (let i = 1; i < r.length; i++) assert.ok(r[i].x === r[i - 1].x || r[i].y === r[i - 1].y, '가로·세로로만 움직임')
})

test('걷는 시간: places.json 의 값이 무대 거리로 계산한 값과 같다 (다르면 npm run walk-minutes)', () => {
  for (const [a, b, m] of data().places.links) assert.equal(m, walkMinutes(a, b), `${a}↔${b}`)
})

test('걷는 시간: 긴 연결일수록 오래 걸리고, 엔진도 그만큼 걸려 도착한다', () => {
  assert.ok(walkMinutes('hall', 'meeting') > walkMinutes('hall', 'entrance'))
  const w = world()
  let cur = null // 지금 건너는 칸 { from, to, start }
  let checked = 0
  for (let i = 0; i < 3000 && checked < 15; i++) {
    w.tick(1)
    const k = w.snapshot().chars.find((x) => x.id === 'khice')
    const m = k.moving
    if (!m) { cur = null; continue }
    if (cur && (cur.from !== m.from || cur.to !== m.to)) {
      // 멈추지 않고 다음 칸으로 넘어간 순간: 앞 칸에 걸린 시간 = 그 연결의 걷는 시간
      if (m.from === cur.to && m.progress === 0 && cur.fromStart) {
        // 기분에 따라 걸음이 빨라지거나 느려진다 (engine/emotes.js MOOD_WALK_MUL)
        assert.equal(w.time - cur.start, walkMinutesFor(walkMinutes(cur.from, cur.to), cur.mood), `${cur.from}→${cur.to} (${cur.mood})`)
        checked++
      }
      cur = null
    }
    if (!cur) cur = { from: m.from, to: m.to, start: w.time, fromStart: m.progress === 0, mood: k.mood }
  }
  assert.ok(checked >= 3, `확인한 칸 ${checked}개`)
})

test('남은 길: 이번 칸 나머지 + 남은 칸들이 끊기지 않고 목적지까지 이어진다', async () => {
  const { remainingRoute, destOf } = await import('../src/stage/routes.js')
  const move = { from: 'room_couple', to: 'stairs_up', t: 0.5, rest: ['hall', 'kitchen'] }
  const r = remainingRoute(move)
  assert.equal(destOf(move), 'kitchen')
  assert.deepEqual(r[0], pointOnRoute(edgeRoute('room_couple', 'stairs_up'), 0.5))
  assert.deepEqual(r[r.length - 1], edgeRoute('hall', 'kitchen').at(-1))
  for (let t = 0; t <= 1; t += 0.02) assert.ok(onWalkable(pointOnRoute(r, t)))
})

test('틱 사이 보간: 침대 위에서 가만히 자는 동안 위아래로 움직이지 않는다', () => {
  const bed = { x: 640, y: 30, baseY: 60 }
  const r = frameRoute(bed, { ...bed })
  for (let t = 0; t <= 1; t += 0.05) assert.deepEqual(pointOnRoute(r, t), { x: 640, y: 30 })
  // 침대 위에서 자세만 바뀌어 높이가 달라져도 바닥까지 내려가지 않는다
  const r2 = frameRoute({ x: 290, y: 406, baseY: 420 }, { x: 290, y: 398, baseY: 420 })
  for (let t = 0; t <= 1; t += 0.05) assert.ok(pointOnRoute(r2, t).y <= 406)
})
