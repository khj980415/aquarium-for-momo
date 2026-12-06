import { test } from 'node:test'
import assert from 'node:assert/strict'
import { world, data, clone } from './helpers.js'
import { createWorld } from '../src/engine/engine.js'
import { pickConversation, startConversation, recordEpisode, TURN_GAP } from '../src/engine/talk.js'
import { validateData } from '../src/engine/validate.js'
import { collectLineKeys } from '../src/engine/lineKeys.js'

/** 대화 하나만 있는 세계. 두 사람을 홀에 세워 둔다 */
function setup(conv, lines, ids = ['khice', 'momo']) {
  const d = clone(data())
  d.conversations = { chance: 1, conversations: [conv] }
  Object.assign(d.lines, lines)
  const w = createWorld({ today: null, data: d, seed: 'talk', startTime: 12 * 60 })
  for (const c of w.list) { w.cancel(c, true); c.path = []; c.node = 'hall' }
  const [a, b] = ids.map((id) => w.chars[id])
  return { w, a, b, chat: w.interactions.get('chat') }
}
const spoken = (w, since) => w.logs.filter((e) => e.speech && e.tick >= since).map((e) => [e.speech.speaker, e.speech.text, e.tick])

test('대화는 a → b → a 순서로 몇 분 간격을 두고 이어진다', () => {
  const { w, a, b, chat } = setup(
    { id: 't', interactions: ['chat'], a: ['khice'], b: ['momo'], turns: ['a', 'b', 'a'] },
    { conv_t_1: { khice: ['하나'] }, conv_t_2: { momo: ['둘'] }, conv_t_3: { khice: ['셋'] } },
  )
  const pick = pickConversation(w, a, b, chat, 'good', '낮')
  assert.equal(pick?.conv.id, 't')
  const t0 = w.time
  startConversation(w, pick)
  for (let i = 0; i < 7; i++) { a.activity = null; b.activity = null; w.tick(1); for (const c of [a, b]) { w.cancel(c, true); c.path = []; c.node = 'hall' } }
  const got = spoken(w, t0).filter(([, t]) => ['하나', '둘', '셋'].includes(t))
  assert.deepEqual(got.map(([s, t]) => `${s}:${t}`), ['khice:하나', 'momo:둘', 'khice:셋'])
  assert.deepEqual(got.map(([, , tick]) => tick - t0), [0, TURN_GAP, TURN_GAP * 2])
})

test('한 대화 안에서는 각 턴의 같은 번째 문장끼리 나온다', () => {
  for (let k = 0; k < 10; k++) {
    const { w, a, b, chat } = setup(
      { id: 'v', interactions: ['chat'], a: ['khice'], b: ['momo'], turns: ['a', 'b'] },
      { conv_v_1: { khice: ['A1', 'A2'] }, conv_v_2: { momo: ['B1', 'B2'] } },
    )
    w.rng.next = ((n) => () => n)((k % 2) / 2 + 0.01) // 변형 번호를 바꿔 가며
    const t0 = w.time
    startConversation(w, pickConversation(w, a, b, chat, 'good', '낮'))
    w.talks[0].turns.forEach((t) => (t.at = w.time)) // 바로 다 말하게
    w.tick(1)
    const texts = spoken(w, t0).map(([, t]) => t).filter((t) => /^[AB][12]$/.test(t))
    assert.equal(texts.length, 2)
    assert.equal(texts[0][1], texts[1][1], texts.join(','))
  }
})

test('한쪽이 다른 방으로 가 버리면 대화는 거기서 끝난다', () => {
  const { w, a, b, chat } = setup(
    { id: 'g', interactions: ['chat'], a: ['khice'], b: ['momo'], turns: ['a', 'b', 'a'] },
    { conv_g_1: { khice: ['하나'] }, conv_g_2: { momo: ['둘'] }, conv_g_3: { khice: ['셋'] } },
  )
  startConversation(w, pickConversation(w, a, b, chat, 'good', '낮'))
  b.node = 'kitchen'
  w.tick(TURN_GAP * 3)
  assert.equal(w.talks.length, 0)
  assert.ok(!w.logs.some((e) => e.speech?.text === '둘'))
})

test('일화를 꺼내는 대화: 싸운 뒤 화해, 같은 사람이 같은 일을 두 번 꺼내지 않는다', () => {
  const { w, a, b, chat } = setup(
    { id: 'm', interactions: ['chat'], recall: { kind: 'fight', involves: ['a', 'b'], only: true }, turns: ['a', 'b'] },
    { conv_m_1: { default: ['미안'] }, conv_m_2: { default: ['나도'] } },
  )
  assert.equal(pickConversation(w, a, b, chat, 'good', '낮'), null, '싸운 적이 없으면 안 나온다')
  recordEpisode(w, 'fight', [a, b])
  let pick = null
  for (let i = 0; i < 30 && !pick; i++) pick = pickConversation(w, a, b, chat, 'good', '낮')
  assert.equal(pick?.conv.id, 'm')
  startConversation(w, pick)
  w.talkCooldowns = {}
  for (let i = 0; i < 30; i++) assert.equal(pickConversation(w, a, b, chat, 'good', '낮'), null)
  // 상대 쪽은 아직 안 꺼냈으니 꺼낼 수 있다
  let back = null
  for (let i = 0; i < 30 && !back; i++) back = pickConversation(w, b, a, chat, 'good', '낮')
  assert.equal(back?.a, b)
})

test('조건: 시간대·날씨·결과가 안 맞으면 고르지 않는다', () => {
  const { w, a, b, chat } = setup(
    { id: 'c', interactions: ['chat'], when: { time: ['밤'], weather: ['비'] }, outcomes: ['good'], turns: ['a', 'b'] },
    { conv_c_1: { default: ['x'] }, conv_c_2: { default: ['y'] } },
  )
  w.weather.current = '비'
  assert.equal(pickConversation(w, a, b, chat, 'good', '낮'), null)
  assert.equal(pickConversation(w, a, b, chat, 'fight', '밤'), null)
  assert.ok(pickConversation(w, a, b, chat, 'great', '밤'), "'great' 은 'good' 으로도 맞는다")
  w.weather.current = '맑음'
  assert.equal(pickConversation(w, a, b, chat, 'good', '밤'), null)
})

test('"(…)" 로 쓴 대사는 제스처 말풍선이 된다', () => {
  const { w, a } = setup({ id: 'p', turns: ['a', 'b'] }, { conv_p_1: { default: ['(손을 흔든다)'] }, conv_p_2: { default: ['안녕'] } })
  const s = w.say(a, 'conv_p_1', {}, 1, { raw: true })
  assert.deepEqual([s.style, s.text], ['gesture', '손을 흔든다'])
})

test('실제 데이터: 대화가 7일 동안 여러 번 나오고, 모든 대화 대사 키가 있다', () => {
  const w = world().tick(1440 * 7)
  const total = Object.values(w.stats.conversations ?? {}).reduce((x, y) => x + y, 0)
  assert.ok(total >= 20, `대화 ${total}번`)
  const d = data()
  for (const { key, speakers } of collectLineKeys(d).filter((k) => k.key.startsWith('conv_'))) {
    for (const s of speakers) assert.ok(d.lines[key]?.[s] || d.lines[key]?.default || Object.keys(d.lines[key] ?? {}).some((k) => k.startsWith(`${s}>`)), `${key} / ${s}`)
  }
})

test('검증기: 잘못된 대화 정의를 잡는다', () => {
  const d = clone(data())
  d.conversations.conversations.push({ id: 'Bad-ID', interactions: ['nope'], turns: ['a'], recall: { kind: 'dream' } })
  const { errors } = validateData(d)
  for (const part of ['id 는', '없는 상호작용 "nope"', 'turns', 'recall.kind']) assert.ok(errors.some((e) => e.includes(part)), part)
})

test('대화 기능 전 저장 데이터도 불러와 이어서 돌린다', () => {
  const old = world().tick(300).exportState()
  delete old.episodes; delete old.talks; delete old.talkCooldowns
  const w = world().importState(clone(old))
  assert.doesNotThrow(() => w.tick(1440))
})
