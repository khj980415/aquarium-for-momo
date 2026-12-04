import test from 'node:test'
import assert from 'node:assert/strict'
import { edgeRoute, pointOnRoute, frameRoute, FLIGHTS } from '../src/stage/routes.js'
import { computeTargets } from '../src/stage/positions.js'
import { STAIR } from '../src/stage/layout.js'
import { data } from './helpers.js'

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

test('틱 사이 보간: 소파에서 내려와 걸을 때 비스듬히 가로지르지 않는다', () => {
  const a = { x: 290, y: 398, baseY: 420 } // 소파 위
  const b = { x: 200, y: 420, baseY: 420 }
  const r = frameRoute(a, b)
  for (let i = 1; i < r.length; i++) assert.ok(r[i].x === r[i - 1].x || r[i].y === r[i - 1].y, '가로·세로로만 움직임')
})
