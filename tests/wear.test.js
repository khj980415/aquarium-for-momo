import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { wearingFor, WEARABLES } from '../src/engine/wear.js'
import { world } from './helpers.js'

const acc = JSON.parse(readFileSync(new URL('../data/accessories.json', import.meta.url)))

test('악세사리가 없으면 아무것도 안 한다', () => {
  assert.equal(wearingFor('khice', [], 3), null)
  assert.equal(wearingFor('khice', [{ id: 'cookie', from: 'tei', day: 3 }], 3), null)
})

test('선물 받은 날엔 받은 악세사리를 바로 한다', () => {
  const got = [{ id: 'ribbon', from: 'khice', day: 2 }, { id: 'brooch', from: 'tei', day: 5 }]
  assert.equal(wearingFor('momo', got, 5), 'brooch')
})

test('다른 날엔 가진 것 중 하나를 하거나 안 하고, 같은 날엔 늘 같다', () => {
  const got = WEARABLES.map((id, i) => ({ id, from: 'tei', day: 1 + i }))
  const seen = new Set()
  let none = 0
  for (let day = 10; day < 110; day++) {
    const w = wearingFor('khice', got, day)
    assert.equal(w, wearingFor('khice', got, day))
    if (w) seen.add(w); else none++
  }
  assert.equal(seen.size, WEARABLES.length, '100일이면 네 가지 다 한 번은 한다')
  assert.ok(none > 10 && none < 70, `안 하는 날 ${none}`)
})

test('겹그림: 서 있기·걷기·앉기 포즈는 네 가지 모두, 64×96 안에 있다', () => {
  for (const [cid, poses] of Object.entries(acc.overlays)) {
    for (const pose of ['stand', 'walk1', 'walk2', 'sit']) {
      for (const item of WEARABLES) assert.ok(poses[pose]?.[item]?.length, `${cid} ${pose} ${item}`)
    }
    for (const items of Object.values(poses)) {
      for (const runs of Object.values(items)) {
        for (const [x, y, w, c] of runs) {
          assert.ok(x >= 0 && x + w <= 64 && y >= 0 && y < 96, `${cid} ${x},${y}`)
          assert.match(c, /^#[0-9a-f]{6}$/)
        }
      }
    }
  }
})

test('스냅샷에 오늘 하고 있는 악세사리가 실린다', () => {
  const w = world()
  const c = w.list[0]
  c.giftsGot.push({ id: 'scarf', from: 'khice', day: 1 })
  const snap = w.snapshot().chars.find((x) => x.id === c.id)
  assert.equal(snap.wearing, 'scarf')
})
