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

test('받은 선물은 종류마다 한 번만 모음에 남고, 저장·불러오기에도 유지된다', () => {
  const w = world().tick(1440 * 30)
  let total = 0
  for (const c of w.list) {
    const ids = c.giftsGot.map((g) => g.id)
    assert.equal(new Set(ids).size, ids.length, `${c.id}: 중복 ${ids}`)
    total += ids.length
  }
  assert.ok(total > 0, '한 달 동안 누군가는 선물을 받는다')
  // 같은 종류를 여러 번 받은 기록이 있어도 모음은 하나
  const s = w.exportState()
  const w2 = world()
  w2.importState(JSON.parse(JSON.stringify(s)))
  for (const c of w.list) assert.deepEqual(w2.chars[c.id].giftsGot, c.giftsGot)
  const snap = w2.snapshot()
  assert.ok(snap.chars.some((c) => c.giftsGot.length && c.giftsGot[0].fromName))
})

test('선물 일화를 AI 에 보낼 때 고른 물건 이름이 같이 간다', async () => {
  const { readRequest } = await import('../api/_lib/special.js')
  const d = data()
  const r = readRequest({ conv: 'gift_thanks', a: 'tei', b: 'khice', episode: { kind: 'gift', item: 'give_gift', gift: 'flowers' } }, d)
  assert.equal(r.episode.label, '꽃다발')
})
