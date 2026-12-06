import test from 'node:test'
import assert from 'node:assert/strict'
import { world } from './helpers.js'
import { EMOTE_KINDS, walkMinutesFor } from '../src/engine/emotes.js'
import { emoteRuns, EMOTE_PX, EMOTE_CELLS, MOOD_EMOTES } from '../src/stage/emotes.js'
import { MOODS } from '../src/engine/needs.js'

test('감정 아이콘: 엔진이 아는 종류마다 9×9 픽셀 그림이 있다', () => {
  for (const k of EMOTE_KINDS) {
    assert.ok(emoteRuns(k)?.length, `${k} 그림 없음`)
    assert.equal(EMOTE_PX[k].px.length, EMOTE_CELLS - 2, k)
    for (const row of EMOTE_PX[k].px) assert.equal(row.length, EMOTE_CELLS - 2, `${k}: ${row}`)
  }
  for (const m of Object.keys(MOOD_EMOTES)) {
    assert.ok(MOODS.includes(m), m)
    for (const k of MOOD_EMOTES[m]) assert.ok(EMOTE_KINDS.includes(k), k)
  }
})

test('w.emote: 스냅샷에 실리고 시간이 지나면 사라진다', () => {
  const w = world()
  assert.equal(w.emote('khice', 'nope'), false)
  assert.equal(w.emote('nobody', 'heart'), false)
  assert.ok(w.emote('khice', 'heart', { minutes: 3 }))
  const em = () => w.snapshot().chars.find((c) => c.id === 'khice').emote
  assert.equal(em().kind, 'heart')
  w.tick(3)
  assert.equal(em(), null)
})

test('쓰다듬으면 하트가 뜬다', () => {
  const w = world()
  const c = w.list.find((x) => w.isHome(x) && !w.isAsleep(x))
  assert.ok(w.touch(c.id, 'pet').ok)
  assert.equal(w.snapshot().chars.find((x) => x.id === c.id).emote.kind, 'heart')
})

test('기분에 따른 걸음: 졸리면 느리고 신나면 빠르다 (최소 1분)', () => {
  assert.ok(walkMinutesFor(5, '졸림') > walkMinutesFor(5, '평온'))
  assert.ok(walkMinutesFor(5, '신남') < walkMinutesFor(5, '평온'))
  assert.equal(walkMinutesFor(1, '신남'), 1)
})

test('하루 동안 상호작용 결과로 감정 아이콘이 뜬다', () => {
  const w = world()
  const seen = new Set()
  for (let i = 0; i < 1440; i++) {
    w.tick(1)
    for (const c of w.snapshot().chars) if (c.emote) seen.add(c.emote.kind)
  }
  assert.ok(seen.size >= 2, [...seen].join(','))
})
