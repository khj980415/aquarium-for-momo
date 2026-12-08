import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { data } from './helpers.js'
import { createWorld } from '../src/engine/engine.js'
import { calStartFor, eorzeaDate, diaryRequest } from '../src/engine/diary.js'
import { readDiaryRequest, describeFact, buildDiaryPrompt, cleanDiaryText, readGeminiDiary, MAX_CHARS } from '../api/_lib/diary.js'
import { createDiaryWriter } from '../src/game/diaryWriter.js'

const voices = JSON.parse(readFileSync(new URL('../data/voices.json', import.meta.url), 'utf8'))
const D = data()
const DEC8 = () => new Date(2026, 11, 8, 12)

test('날짜: 현실 12월 8일에 시작하면 1일째는 그림자 6월 8일, 하루마다 +1, 32일 넘으면 다음 달', () => {
  const start = calStartFor(DEC8(), 1)
  assert.deepEqual(start, { month: 12, day: 8 })
  assert.equal(eorzeaDate(start, 1), '그림자 6월 8일')
  assert.equal(eorzeaDate(start, 2), '그림자 6월 9일')
  assert.equal(eorzeaDate(start, 25), '그림자 6월 32일')
  assert.equal(eorzeaDate(start, 26), '별빛 1월 1일', '그림자 6월 다음은 해가 바뀌어 별빛 1월')
  assert.equal(eorzeaDate(calStartFor(new Date(2026, 0, 3), 1), 1), '별빛 1월 3일')
  assert.equal(eorzeaDate(calStartFor(new Date(2026, 1, 3), 1), 1), '그림자 1월 3일')
  assert.equal(eorzeaDate(null, 3), null)
  // 예전 세이브: 오늘이 지금 게임 날짜(10일째)가 되도록 거꾸로
  assert.equal(eorzeaDate(calStartFor(DEC8(), 10), 10), '그림자 6월 8일')
})

/** 하루를 넘기는 세계. hook: w.onDiary */
function runDay(hook, opts = {}) {
  const w = createWorld({ data: D, seed: 'diary', today: DEC8, ...opts })
  w.onDiary = hook
  w.tick(24 * 60)
  return w
}

test('하루가 끝나면 일기 한 편: 날짜·날씨·그날 일(id 포함), 키체에게 일기를 부탁한다', () => {
  const reqs = []
  const w = runDay((r) => { reqs.push(r); return true })
  const e = w.diary[0]
  assert.equal(e.v, 2)
  assert.equal(e.day, 1)
  assert.equal(e.date, '그림자 6월 8일')
  assert.ok(e.weather.length >= 1)
  assert.ok(e.items.length >= 3 && e.items.length <= 8)
  assert.ok(e.items.every((it) => it.kind && Array.isArray(it.actors)))
  assert.equal(reqs.length, 1)
  assert.deepEqual(Object.keys(reqs[0]).sort(), ['date', 'day', 'facts', 'mood', 'wasOut', 'weather'])
  assert.ok(reqs[0].facts.every((f) => !('text' in f)), '문장은 보내지 않는다')
  assert.ok(w.diaryPending.has(1))
  assert.equal(w.resolveDiary(1, '  오늘은 그이랑 같이 밥을 먹었다.  '), true)
  assert.deepEqual(e.kiche, { text: '오늘은 그이랑 같이 밥을 먹었다.' })
  assert.equal(w.diaryPending.size, 0)
})

test('못 쓰면(null·훅이 false) 피곤해서 정리만, 훅이 없으면(따라잡기) 그대로 두었다가 나중에 다시 부탁', () => {
  const w1 = runDay(() => true)
  w1.resolveDiary(1, null)
  assert.deepEqual(w1.diary[0].kiche, { tired: true })
  const w2 = runDay(() => false)
  assert.deepEqual(w2.diary[0].kiche, { tired: true })
  const w3 = runDay(null)
  assert.equal(w3.diary[0].kiche, undefined)
  let asked = 0
  w3.onDiary = () => { asked++; return true }
  assert.equal(w3.requestDiary(w3.diary[0]), true)
  assert.equal(w3.requestDiary(w3.diary[0]), false, '쓰는 중이면 또 부탁하지 않는다')
  assert.equal(asked, 1)
})

test('따라잡기 동안에는 일기를 부탁하지 않는다', () => {
  let asked = 0
  const w = createWorld({ data: D, seed: 'diary', today: DEC8 })
  w.onDiary = () => { asked++; return true }
  w.catchUp(8 * 60 * 60 * 1000, { ticksPerSecond: 10 })
  assert.equal(asked, 0)
  assert.ok(w.diary.length >= 1)
  assert.ok(w.diary.every((d) => d.kiche === undefined))
})

test('키체가 밖에 있을 때 생긴 일은 전해 들은 일로 표시', () => {
  const w = createWorld({ data: D, seed: 'diary', today: DEC8 })
  w.chars.khice.node = 'outside'
  const e = w.log({ kind: 'event', importance: 3, actors: [], text: 'x', key: 'event_parcel' })
  const own = w.log({ kind: 'action', importance: 2, actors: ['khice'], text: 'y' })
  assert.equal(e.heard, true)
  assert.equal(own.heard, undefined)
})

test('저장했다 불러와도 날짜·일기·오늘 재료가 그대로, 예전 세이브는 오늘 날짜에 맞춘다', () => {
  const w = runDay(() => true)
  w.resolveDiary(1, '일기')
  const s = w.exportState()
  const w2 = createWorld({ data: D, seed: 'diary', today: DEC8 })
  w2.importState(s)
  assert.deepEqual(w2.calStart, w.calStart)
  assert.deepEqual(w2.diary, w.diary)
  delete s.calStart
  const w3 = createWorld({ data: D, seed: 'diary', today: () => new Date(2026, 11, 20) })
  w3.importState(s)
  assert.equal(eorzeaDate(w3.calStart, 2), '그림자 6월 20일')
})

test('달력 없는 테스트 세계(today: null)는 날짜 없이', () => {
  const w = runDay(null, { today: null })
  assert.equal(w.diary[0].date, null)
})

// ─── 서버 ───

test('서버: 요청 검사 — 모르는 캐릭터·이상한 id·날짜는 버린다, 사실은 10개까지', () => {
  const body = {
    date: '그림자 6월 8일', weather: ['맑음', '<b>'], mood: '신남', wasOut: true,
    facts: [
      { kind: 'interaction', key: 'give_gift', actors: ['tei', 'khice', 'nobody'], outcome: 'great', gift: 'flowers', hhmm: '10:00' },
      { kind: 'event', key: 'DROP TABLE', actors: [] },
      ...Array.from({ length: 20 }, () => ({ kind: 'laugh', actors: ['momo'] })),
    ],
  }
  const r = readDiaryRequest(body, D)
  assert.equal(r.date, '그림자 6월 8일')
  assert.deepEqual(r.weather, ['맑음'])
  assert.equal(r.facts.length, 10)
  assert.deepEqual(r.facts[0].actors, ['tei', 'khice'])
  assert.equal(r.facts[1].key, null)
  assert.equal(readDiaryRequest({ date: '아무 말이나' }, D).date, null)
  assert.equal(readDiaryRequest(null, D).error, '본문이 없습니다')
})

test('서버: 사실 → 한 줄. 테이는 "그이", 키체는 "나", 전해 들은 일 표시, 모르는 건 버린다', () => {
  const f = (o) => describeFact({ actors: [], outcome: null, gift: null, hhmm: null, heard: false, key: null, ...o }, D)
  const gift = f({ kind: 'interaction', key: 'give_gift', actors: ['tei', 'khice'], outcome: 'great', gift: 'flowers', hhmm: '10:00' })
  assert.ok(gift.startsWith('10:00 그이(테이)와 나(키체)'), gift)
  assert.ok(gift.includes('아주 즐겁게') && gift.includes('꽃다발'))
  assert.ok(f({ kind: 'event', key: 'event_parcel', heard: true }).includes('택배 도착') )
  assert.ok(f({ kind: 'event', key: 'event_parcel', heard: true }).includes('전해 들음'))
  assert.ok(f({ kind: 'npc', key: 'npc_tataru', actors: ['momo'] }).includes('타타루'))
  assert.equal(f({ kind: 'interaction', key: 'no_such_thing', actors: ['momo'] }), null)
  assert.equal(f({ kind: 'weird' }), null)
})

test('실제 7일 시뮬레이션: 일기에 넘기는 그날 일 대부분을 서버가 문장으로 바꾼다', () => {
  const w = createWorld({ data: D, seed: 3, today: DEC8 })
  const reqs = []
  w.onDiary = (r) => { reqs.push(r); return true }
  w.tick(7 * 24 * 60)
  const facts = reqs.flatMap((r) => readDiaryRequest(r, D).facts)
  const ok = facts.filter((x) => describeFact(x, D)).length
  assert.ok(facts.length >= 30)
  assert.ok(ok / facts.length >= 0.85, `${ok}/${facts.length}`)
})

test('서버: 프롬프트 — 키체 말투, 그이 호칭, 길이, 날짜·날씨·사실', () => {
  const req = readDiaryRequest({ date: '그림자 6월 8일', weather: ['맑음', '비'], mood: '신남', facts: [{ kind: 'event', key: 'event_parcel', actors: [] }] }, D)
  const { system, user } = buildDiaryPrompt(req, D, voices)
  assert.ok(system.includes('키체') && system.includes('"그이"') && system.includes('500자'))
  assert.ok(user.includes('그림자 6월 8일') && user.includes('맑음 → 비') && user.includes('택배 도착'))
})

const gem = (text, finishReason = 'STOP') => ({ candidates: [{ finishReason, content: { parts: [{ text }] } }] })

test('서버: 응답 꺼내기 — 짧으면 null, 길면 문장 끝에서 자름, 마크다운 기호 지움', () => {
  const para = '오늘은 그이랑 아침부터 같이 빵을 구웠다! 냄새가 너무 좋아서 다 굽기도 전에 하나 집어 먹었지. '
  assert.equal(readGeminiDiary(gem(JSON.stringify({ text: '짧다' }))), null)
  const ok = readGeminiDiary(gem(JSON.stringify({ text: `**${para.repeat(3)}**` })))
  assert.ok(ok && !ok.includes('*'))
  const long = cleanDiaryText(para.repeat(12))
  assert.ok(long.length <= MAX_CHARS && /[.!?…]$/.test(long))
  assert.equal(readGeminiDiary(gem(JSON.stringify({ text: para.repeat(3) }), 'SAFETY')), null)
  assert.equal(readGeminiDiary(gem('not json')), null)
})

test('서버: 키가 있으면 일기를 돌려주고, 실패·키 없음은 204, 이상한 본문은 400', async () => {
  const saved = process.env.GEMINI_API_KEY
  const { POST } = await import('../api/diary.js')
  const body = JSON.stringify({ date: '그림자 6월 8일', facts: [{ kind: 'laugh', actors: ['momo'] }] })
  const call = (fetchImpl, b = body) => POST(new Request('http://x/api/diary', { method: 'POST', body: b }), { fetchImpl })
  delete process.env.GEMINI_API_KEY
  assert.equal((await call(async () => { throw new Error('부르면 안 됨') })).status, 204)
  process.env.GEMINI_API_KEY = 'test-key'
  const text = '모모가 갑자기 웃음이 터져서 다 같이 한참 웃었다. 뭐가 그렇게 웃겼는지는 끝까지 모르겠어. 그래도 그 웃음소리 덕분에 집 안이 환해진 기분이었다. 그이도 옆에서 어깨를 들썩이며 같이 웃었지. 내일은 맛있는 거 해 먹어야지!'
  const ok = await call(async (url, init) => {
    assert.ok(!url.includes('test-key'))
    assert.ok(JSON.parse(init.body).contents[0].parts[0].text.includes('모모'))
    return new Response(JSON.stringify(gem(JSON.stringify({ text }))), { status: 200 })
  })
  assert.equal(ok.status, 200)
  assert.equal((await ok.json()).text, text)
  assert.equal((await call(async () => new Response('{}', { status: 500 }))).status, 204)
  assert.equal((await call(async () => new Response('{}'), 'not json')).status, 400)
  if (saved == null) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = saved
})

// ─── 브라우저 ───

test('브라우저: 답을 resolveDiary 로 넘기고, 꺼 두었거나 상한이면 부르지 않고, 404 면 그 뒤로 안 부른다', async () => {
  const store = new Map()
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  const got = []
  const w = { resolveDiary: (day, text) => got.push([day, text]) }
  let status = 200
  const fetchImpl = async () => new Response(JSON.stringify({ text: '일기' }), { status })
  let on = true
  const writer = createDiaryWriter({ fetchImpl, storage, dailyCap: 2, enabled: () => on })
  const hook = writer.hook(w)
  assert.equal(hook({ day: 1 }), true)
  await new Promise((r) => setTimeout(r, 0))
  assert.deepEqual(got, [[1, '일기']])
  on = false
  assert.equal(hook({ day: 2 }), false)
  on = true
  status = 404
  assert.equal(hook({ day: 2 }), true)
  await new Promise((r) => setTimeout(r, 0))
  assert.deepEqual(got[1], [2, null])
  assert.equal(writer.available, false)
  assert.equal(hook({ day: 3 }), false)
})

test('요청 모양: diaryRequest 는 항목마다 id 만', () => {
  const r = diaryRequest({ day: 2, date: 'x', weather: [], mood: null, out: false, items: [{ hhmm: '10:00', text: '문장', kind: 'laugh', actors: ['momo'] }] })
  assert.deepEqual(r.facts[0], { kind: 'laugh', key: null, actors: ['momo'], outcome: null, gift: null, hhmm: '10:00', heard: false })
})
