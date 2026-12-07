import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld } from '../src/engine/engine.js'
import { loadData } from '../data/load-node.js'
import { calendarInfo, stepDecor, emptyDecor, eventAllowed, SNOW_GROUND, SEASON_WEATHER } from '../src/engine/season.js'
import { triggerEvent } from '../src/engine/events.js'
import { clone } from './helpers.js'

const DEC_10 = () => new Date(2026, 11, 10, 12)
const DEC_25 = () => new Date(2026, 11, 25, 9)
const JUL_1 = () => new Date(2026, 6, 1, 12)

test('현실 날짜로 계절·크리스마스를 정한다', () => {
  assert.equal(calendarInfo(new Date(2026, 11, 6)).season, '겨울')
  assert.equal(calendarInfo(new Date(2027, 1, 28)).season, '겨울')
  assert.equal(calendarInfo(new Date(2026, 3, 1)).season, '봄')
  assert.equal(calendarInfo(new Date(2026, 11, 6)).christmas, true)
  assert.equal(calendarInfo(new Date(2026, 11, 6)).xmasDay, false)
  assert.equal(calendarInfo(new Date(2026, 11, 24)).xmasDay, true)
  assert.equal(calendarInfo(null).season, null)
})

test('여름엔 눈이 안 오고 겨울엔 눈이 자주 온다', () => {
  assert.equal(SEASON_WEATHER.여름.눈, 0)
  const count = (today) => {
    const w = createWorld({ data: loadData(), seed: 'season', today })
    let snow = 0
    for (let i = 0; i < 30 * 24; i++) { w.tick(60); if (w.weather.current === '눈') snow++ }
    return snow
  }
  assert.equal(count(JUL_1), 0)
  assert.ok(count(DEC_10) > 24 * 3, '겨울 한 달에 눈 오는 시간이 사흘 이상')
})

test('눈이 쌓이고 녹는다. 다 녹으면 눈사람도 녹는다', () => {
  const d = emptyDecor()
  const cal = calendarInfo(new Date(2026, 11, 10))
  for (let i = 0; i < SNOW_GROUND; i++) stepDecor(d, '눈', cal, i)
  assert.ok(d.snow >= SNOW_GROUND)
  d.snowman = { at: 0, by: [], ready: true }
  let melted = false
  for (let i = 0; i < 200 && !melted; i++) melted = stepDecor(d, '맑음', cal, 100 + i).some((x) => x.kind === 'snowman_melt')
  assert.ok(melted)
  assert.equal(d.snowman, null)
})

test('사건 조건: 계절·행사·쌓인 눈·장식', () => {
  const dec = calendarInfo(new Date(2026, 11, 10))
  const jul = calendarInfo(new Date(2026, 6, 10))
  const d = emptyDecor()
  assert.equal(eventAllowed({ holiday: 'christmas' }, dec, d), true)
  assert.equal(eventAllowed({ holiday: 'christmas' }, jul, d), false)
  assert.equal(eventAllowed({ snowGround: true }, dec, d), false)
  d.snow = SNOW_GROUND
  assert.equal(eventAllowed({ snowGround: true }, dec, d), true)
  assert.equal(eventAllowed({ needsDecor: 'tree' }, dec, d), false)
  d.tree = { at: 0, by: [], ready: true }
  assert.equal(eventAllowed({ decor: 'tree' }, dec, d), false, '트리는 한 번만')
})

test('12월엔 트리를 꾸미고, 트리는 감정·스냅샷·저장에 남는다', () => {
  const w = createWorld({ data: loadData(), seed: 'xmas', today: DEC_10, startTime: 12 * 60 })
  const ev = w.eventList.find((e) => e.id === 'xmas_tree')
  const who = triggerEvent(w, ev)
  assert.ok(who.length >= 1)
  assert.equal(w.snapshot().decor.tree, 'building')
  w.tick(90)
  assert.equal(w.snapshot().decor.tree, 'done')
  assert.ok(w.logs.some((l) => l.text.includes('전나무')))
  const w2 = createWorld({ data: w.data, seed: 'xmas', today: DEC_10 }).importState(clone(w.exportState()))
  assert.equal(w2.snapshot().decor.tree, 'done')
})

test('반응하면 머리 위에 감정이 뜬다', () => {
  const w = createWorld({ data: loadData(), seed: 'xmas-emote', today: DEC_10, startTime: 12 * 60 })
  const ev = w.eventList.find((e) => e.id === 'xmas_tree')
  const who = triggerEvent(w, ev)
  let seen = false
  for (let i = 0; i < 30 && !seen; i++) { w.tick(1); seen = who.some((id) => w.chars[id].emote?.kind === 'sparkle') }
  assert.ok(seen)
})

test('12월이 지나면 트리를 치우고, 25일엔 트리 밑 선물이 생길 수 있다', () => {
  let now = DEC_25()
  const w = createWorld({ data: loadData(), seed: 'xmas-day', today: () => now, startTime: 8 * 60 })
  w.decor.tree = { at: 0, by: [], ready: true }
  const ev = w.eventList.find((e) => e.id === 'xmas_presents')
  assert.ok(eventAllowed(ev, w.cal, w.decor))
  triggerEvent(w, ev)
  assert.equal(w.snapshot().decor.presents, 'building')
  now = new Date(2027, 0, 2, 9)
  w.tick(61)
  assert.equal(w.decor.tree, null)
  assert.equal(w.decor.presents, null)
})

test('달력 없이(today: null) 돌리면 계절 행사가 안 일어난다', () => {
  const w = createWorld({ data: loadData(), seed: 'c', today: null })
  w.tick(1440 * 5)
  for (const id of ['xmas_tree', 'xmas_presents', 'hot_cocoa']) assert.equal(w.stats.events[id] ?? 0, 0, id)
})

test('계절 장식은 그 계절이 끝나면 치운다 (봄 꽃병, 핼러윈 호박)', () => {
  const d = emptyDecor()
  d.flowers = { at: 0, by: [], ready: true }
  d.pumpkin = { at: 0, by: [], ready: true }
  const out1 = stepDecor(d, '맑음', calendarInfo(new Date(2026, 3, 10)), 1)
  assert.ok(d.flowers, '봄에는 그대로')
  assert.ok(out1.some((x) => x.kind === 'pumpkin_gone'), '핼러윈이 아니면 호박은 치움')
  stepDecor(d, '맑음', calendarInfo(new Date(2026, 5, 1)), 2)
  assert.equal(d.flowers, null)
})

test('핼러윈은 10월 24~31일', () => {
  assert.equal(calendarInfo(new Date(2026, 9, 23)).halloween, false)
  assert.equal(calendarInfo(new Date(2026, 9, 31)).halloween, true)
})

test('계절마다 그 계절 사건만 일어날 수 있다', () => {
  const data = loadData()
  const pool = (date) => {
    const w = createWorld({ data, seed: 's', today: () => date })
    return w.eventList.filter((e) => e.season || e.holiday).filter((e) => eventAllowed(e, w.cal, w.decor)).map((e) => e.id)
  }
  assert.ok(pool(new Date(2026, 3, 5)).includes('spring_flowers'))
  assert.ok(!pool(new Date(2026, 3, 5)).includes('watermelon'))
  assert.ok(pool(new Date(2026, 6, 5)).includes('watermelon'))
  assert.ok(pool(new Date(2026, 9, 5)).includes('harvest_basket'))
  assert.ok(!pool(new Date(2026, 9, 5)).includes('halloween'))
  assert.ok(pool(new Date(2026, 9, 30)).includes('halloween'))
})

test('들꽃 꺾기: 돌아와서 식탁 꽃병에 꽂고, 이틀 뒤 치운다 (겨울엔 호랑가시)', () => {
  const w = createWorld({ data: loadData(), seed: 'vase', today: () => new Date(2026, 11, 7) })
  const c = w.chars.khice
  const def = w.actions.get('arrange_vase')
  assert.ok(def?.triggerOnly && def.placesDecor === 'vase')
  w.cancel(c, true)
  c.activity = { kind: 'action', id: 'pick_flowers', label: '들꽃 꺾으러 가기', tags: ['외출'], phase: 'out', spot: 'meadow',
    goesOut: true, startTick: w.time, endTick: w.time + 1, interruptible: true }
  c.node = 'outside'; c.path = []
  w.tick(1)
  assert.equal(c.activity?.id, 'arrange_vase', '돌아오자마자 꽃병에 꽂으러 간다')
  for (let i = 0; i < 120 && !w.decor.vase; i++) w.tick(1)
  assert.equal(w.snapshot().decor.vase, 'done')
  assert.equal(w.snapshot().decor.vaseVariant, 'holly')
  const firstAt = w.decor.vase.at
  w.tick(2 * 1440)
  // 이틀 사이 누가 또 꽃을 꺾어 와 새로 꽂았을 수는 있다. 처음 꽂은 꽃병만 치워졌으면 된다
  assert.ok(w.decor.vase == null || w.decor.vase.at > firstAt, JSON.stringify(w.decor.vase))
})

test('한밤중에 깬 사람은 부엌에 다녀와서 다시 잔다', () => {
  const data = loadData()
  data.actions.find((a) => a.id === 'midnight_kitchen').nightWake = 1
  const w = createWorld({ data, seed: 'night', today: null })
  w.tick(1440)
  while (w.clock().hour !== 21) w.tick(1) // 밤 9시부터 (게임은 아침에 시작한다)
  let who = null
  for (let i = 0; i < 600 && !who; i++) {
    w.tick(1)
    who = w.list.find((c) => c.activity?.id === 'midnight_kitchen') ?? null
  }
  assert.ok(who, '누군가 자다 깬다')
  for (let i = 0; i < 120 && !w.isAsleep(who); i++) w.tick(1)
  assert.ok(w.isAsleep(who), '부엌 다녀와서 다시 잔다')
  // 하룻밤에 한 번만 깬다
  for (let i = 0; i < 180; i++) { w.tick(1); assert.notEqual(who.activity?.id, 'midnight_kitchen', '같은 밤에 또 깨면 안 된다') }
})
