import { test } from 'node:test'
import assert from 'node:assert/strict'
import { world, data, clone, REF_SEED } from './helpers.js'
import { createWorld } from '../src/engine/engine.js'
import { fillTokens } from '../src/engine/lines.js'
import { validateData } from '../src/engine/validate.js'

test('{nickname} 토큰을 채운다', () => {
  assert.equal(fillTokens('{nickname}아(야) 놀자', { nickname: '끼끼' }), '끼끼야 놀자')
})

test('모모는 별명으로 부르고, 별명이 없는 상대는 이름으로 부른다', () => {
  const w = world()
  const m = w.chars.momo
  const names = new Set()
  for (let i = 0; i < 200; i++) names.add(w.callName(m, w.chars.khice))
  assert.ok(names.has('끼끼') && names.has('끼 사부'))
  assert.equal(w.callName(m, w.chars.tei), '테이')
  // 별명 특성이 없는 사람은 늘 이름
  assert.equal(w.callName(w.chars.thancred, m), '모모')
})

test('모모는 다락방에서 하루를 시작하고, 다락방은 계단으로 이어진다', () => {
  const w = world()
  assert.equal(w.chars.momo.node, 'attic')
  w.tick(1440)
  assert.ok(w.stats.chars.momo.roomMinutes.attic > 0)
})

test('산크레드는 모모가 건 상호작용을 거절하지 않는다', () => {
  const w = world().tick(1440 * 7)
  assert.equal(w.stats.chars.momo.initiated.thancred?.refused ?? 0, 0)
  assert.equal(w.stats.chars.thancred.initiated.momo?.fight ?? 0, 0)
})

test('흉내 내기: 같은 방 사람이 말하면 모모가 따라 한다', () => {
  const d = clone(data())
  const momo = d.characters.characters.find((c) => c.id === 'momo')
  momo.quirks.find((q) => q.id === 'mimic').params.chance = 1
  d.lines.chat_start = { khice: ['안녕'] }
  const w = createWorld({ today: null, data: d, seed: 'mimic', startTime: 12 * 60 })
  const k = w.chars.khice, m = w.chars.momo
  for (const c of [k, m]) { w.cancel(c, true); c.path = []; c.node = 'hall' }
  w.say(k, 'chat_start', {}, 1)
  assert.equal(w.stats.chars.momo.mimics, 1)
  assert.ok(w.logs.some((e) => e.kind === 'mimic'))
  // 쿨다운 동안은 다시 흉내 내지 않는다
  w.say(k, 'chat_start', {}, 1)
  assert.equal(w.stats.chars.momo.mimics, 1)
})

test('모모가 없던 시절 저장 데이터도 불러와 이어서 돌릴 수 있다', () => {
  const old = world().tick(300).exportState()
  old.chars = old.chars.filter((c) => c.id !== 'momo')
  delete old.stats.chars.momo
  for (const tos of Object.values(old.relations)) delete tos.momo
  delete old.relations.momo
  const w = world().importState(clone(old))
  assert.doesNotThrow(() => w.tick(600))
  assert.equal(w.snapshot().chars.length, 4)
})

test('검증기: 별명 대상이 없는 캐릭터면 오류', () => {
  const d = clone(data())
  d.characters.characters.find((c) => c.id === 'momo').nicknames.nobody = ['누구']
  const { errors } = validateData(d)
  assert.ok(errors.some((e) => e.includes('nicknames') && e.includes('nobody')), errors.join('\n'))
})

test('테이가 자러 가면 집에 있는 키체는 무조건 같이 눕고, 같이 자는 동안은 낙상이 없다', () => {
  for (const seed of ['a', 'b', 'c']) {
    const w = createWorld({ today: null, data: data(), seed })
    const k = w.chars.khice, t = w.chars.tei
    let prevT = w.isAsleep(t)
    for (let i = 0; i < 1440 * 5; i++) {
      w.tick(1)
      const at = w.isAsleep(t)
      if (at && !prevT && w.isHome(k)) assert.equal(k.activity?.kind, 'sleep', `${seed} ${w.clock().day}일째 ${w.clock().hhmm}: 키체가 안 누움`)
      prevT = at
    }
    assert.equal(w.stats.chars.khice.falls.withPartner, 0)
  }
})

test('키체가 자러 갈 때 테이도 졸리면 무조건 같이 눕는다', () => {
  const d = clone(data())
  d.interactions.find((i) => i.id === 'sleep_together').joinChance.tei = 0 // 확률로는 절대 안 따라오게
  const w = createWorld({ today: null, data: d, seed: 'sleepy', startTime: 22 * 60 + 30 })
  const k = w.chars.khice, t = w.chars.tei
  for (const c of [k, t]) { w.cancel(c, true); c.path = []; c.node = 'hall' }
  t.needs.기력 = 20 // 테이도 졸림
  k.needs.기력 = 5 // 키체가 먼저 쓰러지듯 자러 감
  w.tick(1)
  assert.equal(k.activity?.kind, 'sleep')
  assert.equal(t.activity?.kind, 'sleep')
  assert.equal(t.activity.partner, 'khice')
})

test('걷는 시간이 생기기 전 세이브도 이동 중 상태를 이어서 불러온다', () => {
  const w = world()
  let s
  for (let i = 0; i < 3000; i++) {
    w.tick(1)
    s = w.exportState()
    if (s.chars.some((c) => c.path.length > 0)) break
  }
  const old = clone(s)
  for (const c of old.chars) delete c.hopTotal
  const w2 = createWorld({ today: null, data: data(), seed: REF_SEED })
  w2.importState(old)
  for (const c of w2.snapshot().chars) if (c.moving) assert.ok(c.moving.progress >= 0 && c.moving.progress < 1, `${c.id} ${c.moving.progress}`)
  w2.tick(60)
})

test('키체가 급한 욕구(배고픔 등)가 있으면 테이 옆에 눕기와 멈추기를 매 분 반복하지 않는다', () => {
  const w = createWorld({ today: null, data: data(), seed: 'loop', startTime: 4 * 60 + 30 })
  const k = w.chars.khice, t = w.chars.tei
  for (const c of [k, t]) { w.cancel(c, true); c.path = []; c.node = 'hall' }
  t.node = t.def.room
  t.activity = { kind: 'sleep', id: 'sleep', label: '잠자기', tags: ['잠'], phase: 'do', dest: t.def.room,
    startTick: w.time - 300, endTick: w.time + 600, interruptible: false, perMin: {} }
  k.needs.배부름 = 3 // 급한 욕구: 같이 자기로는 안 채워진다
  k.lastWake = null
  const start = w.logs.length
  w.tick(60)
  const lines = w.logs.slice(start).map((e) => e.text)
  const joins = lines.filter((x) => x.includes('옆에 누우러 간다')).length
  const stops = lines.filter((x) => x.includes('같이 자기을(를) 멈춘다') || x.includes('같이 자기를 멈춘다')).length
  assert.ok(joins <= 2, `옆에 눕기 ${joins}번: ${lines.join(' / ')}`)
  assert.ok(stops <= 1, `같이 자기 멈춤 ${stops}번`)
})
