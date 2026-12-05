import { test } from 'node:test'
import assert from 'node:assert/strict'
import { world, data } from './helpers.js'

test('선물 아이템 그림은 10×10 칸이고 쓰는 색이 모두 정의돼 있다', () => {
  for (const it of data().gifts.items) {
    assert.equal(it.px.length, 10, it.id)
    for (const row of it.px) {
      assert.equal(row.length, 10, `${it.id}: ${row}`)
      for (const ch of row) if (ch !== '.') assert.ok(it.colors[ch], `${it.id}: 색 ${ch} 없음`)
    }
  }
})

test('선물하기 기록에 고른 물건(id)과 이름이 남는다', () => {
  const w = world().tick(1440 * 14)
  const gifts = data().gifts.items
  const logs = w.logs.filter((e) => e.kind === 'interaction' && e.gift)
  assert.ok(logs.length > 0, '2주 동안 선물이 한 번은 있어야 한다')
  for (const e of logs) {
    const g = gifts.find((x) => x.id === e.gift)
    assert.ok(g, e.gift)
    assert.ok(e.text.includes(g.label), e.text)
  }
})
