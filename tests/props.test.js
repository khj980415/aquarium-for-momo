import test from 'node:test'
import assert from 'node:assert/strict'
import { data } from './helpers.js'
import { makePropRuns, PROP_PX, PROP_CELLS } from '../src/stage/props.js'
import { ICON_TEXT } from '../src/stage/icons.js'

// D 묶음: 활동 아이콘은 글자 대신 픽셀 그림
const d = data()
const propRuns = makePropRuns(d.gifts.items)

test('행동·상호작용·사건이 쓰는 아이콘마다 픽셀 그림이 있다', () => {
  const used = new Set([...d.actions, ...d.interactions].map((a) => a.icon).filter(Boolean))
  for (const ev of d.events.events ?? d.events) if (ev.icon) used.add(ev.icon)
  for (const k of used) assert.ok(propRuns(k)?.length, `${k} 그림 없음`)
  for (const k of Object.keys(ICON_TEXT)) assert.ok(propRuns(k)?.length, `${k} 그림 없음 (icons.js)`)
})

test('직접 그린 활동 아이콘은 10×10 칸이고 쓰는 색이 모두 정의돼 있다', () => {
  for (const [k, p] of Object.entries(PROP_PX)) {
    if (!p.px) continue
    assert.equal(p.px.length, PROP_CELLS - 2, k)
    for (const row of p.px) {
      assert.equal(row.length, PROP_CELLS - 2, `${k}: ${row}`)
      for (const ch of row) if (ch !== '.') assert.ok(p.colors[ch], `${k}: 색 ${ch} 없음`)
    }
  }
})

test('모르는 아이콘은 null (글자 풍선으로 돌아간다)', () => {
  assert.equal(propRuns('없는아이콘'), null)
})
