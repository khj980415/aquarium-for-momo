import { test } from 'node:test'
import assert from 'node:assert/strict'
import { world, data, clone } from './helpers.js'
import { createWorld } from '../src/engine/engine.js'
import { checkCriteria } from '../src/engine/stats.js'
import { relationLabel } from '../src/engine/social.js'
import { timeInfo } from '../src/engine/clock.js'
const timeInfoDay = (w) => timeInfo(w.time).day

test('같은 시드 → 같은 로그', () => {
  const a = world().tick(1440 * 2)
  const b = world().tick(1440 * 2)
  assert.deepEqual(a.logs.map((e) => e.text), b.logs.map((e) => e.text))
  assert.ok(a.logs.length > 50)
})

test('다른 시드 → 다른 로그', () => {
  const a = createWorld({ today: null, data: data(), seed: 'a' }).tick(1440)
  const b = createWorld({ today: null, data: data(), seed: 'b' }).tick(1440)
  assert.notDeepEqual(a.logs.map((e) => e.text), b.logs.map((e) => e.text))
})

test('exportState → importState 후 이어서 돌려도 결과가 같다', () => {
  const a = world().tick(600)
  const saved = a.exportState()
  const b = world().importState(JSON.parse(JSON.stringify(saved)))
  a.tick(900)
  b.tick(900)
  assert.deepEqual(b.logs.slice(-50).map((e) => e.text), a.logs.slice(-50).map((e) => e.text))
  assert.deepEqual(b.snapshot(), a.snapshot())
})

test('snapshot 은 화면에 필요한 정보를 담는다', () => {
  const s = world().tick(120).snapshot()
  assert.match(s.time.hhmm, /^\d\d:\d\d$/)
  assert.equal(s.chars.length, 4)
  for (const c of s.chars) {
    assert.ok(c.mood)
    assert.equal(Object.keys(c.needs).length, 4)
    assert.equal(c.relations.length, 3)
  }
  const tei = s.chars.find((c) => c.id === 'tei')
  assert.equal(tei.relations.find((r) => r.to === 'khice').label, '부부')
})

test('catchUp 은 실제 8시간까지만 따라잡고 하이라이트 3~5개를 준다', () => {
  const w = world()
  const r = w.catchUp(20 * 60 * 60 * 1000)
  assert.equal(r.ticks, 8 * 60 * 60)
  assert.equal(r.capped, true)
  assert.ok(r.highlights.length >= 3 && r.highlights.length <= 5, `하이라이트 ${r.highlights.length}개`)
})

test('관계 라벨 계산', () => {
  assert.equal(relationLabel({ familiarity: 10, affection: 90 }), '낯섦')
  assert.equal(relationLabel({ familiarity: 50, affection: 10 }), '아는 사이')
  assert.equal(relationLabel({ familiarity: 80, affection: 70 }), '단짝')
  assert.equal(relationLabel({ familiarity: 80, affection: -50 }), '앙숙')
  assert.equal(relationLabel({ familiarity: 0, affection: -90, label: '부부' }), '부부')
})

test('동시에 밖에 있는 사람은 1명 (같이 외출·따라나서기·정해 둔 일행 제외)', () => {
  const w = world()
  for (let i = 0; i < 1440 * 4; i++) {
    w.tick(1)
    const out = w.list.filter((c) => c.node === 'outside')
    if (out.length > 1) {
      // 둘이 나간 짝이거나, 같은 조합(crew)으로 같이 나간 일행 (버섯 따기 키체·테이·모모 등)
      const party = (c) => [c.id, ...(c.activity?.crew ?? (c.activity?.partner ? [c.activity.partner] : []))].sort().join()
      // 일행 중 아직 현관으로 걸어오는 사람이 있을 수 있으니 밖에 있는 사람이 모두 한 일행이기만 하면 된다
      const together = out.every((c) => party(c) === party(out[0]) && party(out[0]).split(',').includes(c.id))
      assert.ok(together, `${w.clock().hhmm} 밖: ${out.map((c) => c.id)}`)
      for (const c of out) assert.equal(w.whereIs(c), w.whereIs(out[0]), '같이 나가면 같은 장소')
    }
  }
})

test('외출하면 장소가 정해진다: 온천은 spa, 물가는 lake. 집에 있으면 home', () => {
  const w = world()
  const seen = {}
  for (let i = 0; i < 1440 * 7; i++) {
    w.tick(1)
    for (const c of w.list) {
      const where = w.whereIs(c)
      if (c.node !== 'outside') assert.equal(where, 'home')
      else (seen[c.activity.id] ??= new Set()).add(where)
    }
  }
  if (seen.long_bath) assert.deepEqual([...seen.long_bath], ['spa'])
  if (seen.waterside_outing) assert.deepEqual([...seen.waterside_outing], ['lake'])
  assert.ok(Object.keys(seen).length > 0, '7일 동안 아무도 안 나갔다')
})

test('키체가 혼자 나가면 테이가 가끔 따라나선다 (늘은 아님)', () => {
  let follows = 0
  let outs = 0
  for (const seed of ['f1', 'f2', 'f3']) {
    const w = world({ seed }).tick(1440 * 7)
    follows += w.stats.chars.tei.follows
    outs += w.stats.chars.khice.outings
  }
  assert.ok(follows > 0, '한 번도 안 따라갔다')
  assert.ok(follows < outs, `${follows}/${outs}`)
})

test('바깥에서 그 장소의 FF14 인물을 만난다. 에스티니앙은 어느 장소에서든', () => {
  const npcs = data().places.npcs
  const where = Object.fromEntries(npcs.map((n) => [n.id, n.spots]))
  const met = new Set()
  for (const seed of ['n1', 'n2', 'n3']) {
    const w = world({ seed })
    for (let t = 0; t < 1440 * 7; t++) {
      w.tick(1)
      const snap = w.snapshot()
      for (const [spot, v] of Object.entries(snap.npcs)) {
        for (const id of v.ids) assert.ok(where[id] === 'any' || where[id].includes(spot), `${id} 가 ${spot} 에`)
        // 인물이 와 있는 장소에는 누군가 있다
        assert.ok(snap.chars.some((c) => c.where === spot), `${spot} 에 아무도 없는데 인물만 있다`)
      }
    }
    for (const l of w.logs) if (l.kind === 'npc') { assert.ok(l.speech?.text, '인물이 말을 안 했다'); met.add(l.speech.speaker) }
  }
  assert.ok(met.size >= 3, `만난 인물: ${[...met]}`)
})

test('바깥 인물 상태는 저장했다 불러와도 그대로', () => {
  const w = world().tick(1440 * 2)
  const w2 = world()
  w2.importState(clone(w.exportState()))
  w.tick(600); w2.tick(600)
  assert.deepEqual(w2.snapshot().npcs, w.snapshot().npcs)
})

test('혈맹 쪽지가 며칠에 한 번 낮에 오고, 받는 사람이 읽는다', () => {
  const d = data()
  const w = world().tick(1440 * 30)
  const n = w.stats.notes ?? 0
  assert.ok(n >= 3 && n <= 10, `30일 동안 쪽지 ${n}통`)
  const [from, to] = d.notes.hours
  for (const l of w.logs.filter((e) => e.kind === 'note')) {
    const h = Number(l.hhmm.slice(0, 2))
    assert.ok(h >= from && h <= to, `쪽지가 ${l.hhmm} 에 왔다`)
    assert.ok(l.speech?.text)
  }
  // 쪽지 사이 간격은 everyDays 안
  const days = w.logs.filter((e) => e.kind === 'note').map((e) => e.day)
  const [lo, hi] = d.notes.everyDays
  for (let i = 1; i < days.length; i++) assert.ok(days[i] - days[i - 1] >= lo && days[i] - days[i - 1] <= hi, `간격 ${days[i] - days[i - 1]}일`)
  const read = w.list.reduce((s, c) => s + w.stats.chars[c.id].notesRead, 0)
  assert.ok(read >= n, `읽은 횟수 ${read} < 받은 쪽지 ${n}`)
  assert.equal(w.snapshot().inbox.length, Math.min(30, w.inbox.length))
})

test('쪽지 상태는 저장했다 불러와도 그대로', () => {
  const w = world().tick(1440 * 9)
  const w2 = world()
  w2.importState(clone(w.exportState()))
  w.tick(1440 * 5); w2.tick(1440 * 5)
  assert.deepEqual(w2.snapshot().inbox, w.snapshot().inbox)
})

test('쓰다듬기·간식: 기분이 오르고, 쿨다운·하루 간식 수·외출 중엔 안 된다', () => {
  const w = world().tick(60 * 4) // 10:30 쯤, 다들 깨어 있다
  const c = w.list.find((x) => w.isHome(x) && !w.isAsleep(x))
  const before = c.needs.즐거움
  const r = w.touch(c.id, 'pet')
  assert.ok(r.ok)
  assert.ok(c.needs.즐거움 > before || before >= 99)
  assert.equal(w.touch(c.id, 'pet').reason, '방금 쓰다듬었다')
  w.tick(31)
  // 30분 사이에 밖에 나가거나 잠들 수도 있으니 쿨다운 사유만 본다
  assert.notEqual(w.touch(c.id, 'pet').reason, '방금 쓰다듬었다', '30분 뒤엔 다시 된다')
  // 간식: 같은 사람은 3시간 쿨다운, 집 전체로 하루 3번까지
  const d = w.list.find((x) => w.isHome(x) && !w.isAsleep(x))
  assert.ok(w.touch(d.id, 'snack').ok)
  assert.equal(w.touch(d.id, 'snack').reason, '방금 간식을 먹었다')
  w.snackDay = { day: timeInfoDay(w), n: 3 }
  w.tick(181)
  if (w.isHome(d) && !w.isAsleep(d)) assert.equal(w.touch(d.id, 'snack').reason, '오늘 간식은 3번까지')
  const out = w.list.find((x) => !w.isHome(x))
  if (out) assert.equal(w.touch(out.id, 'pet').reason, '밖에 나가 있다')
  // 저장/불러오기에 남는다
  const w2 = world(); w2.importState(clone(w.exportState()))
  assert.deepEqual(w2.touches, w.touches)
})

test('장난감 주기·깨우기: 장난감은 깨어 있을 때만, 깨우기는 잘 때만', () => {
  const w = world().tick(60 * 4)
  const c = w.list.find((x) => w.isHome(x) && !w.isAsleep(x))
  assert.equal(w.touch(c.id, 'wake').reason, '깨어 있다')
  const before = c.needs.즐거움
  assert.ok(w.touch(c.id, 'toy').ok)
  assert.ok(c.needs.즐거움 > before || before >= 99)
  assert.equal(w.touch(c.id, 'toy').reason, '방금 장난감을 받았다')
  // 새벽 3시: 자는 사람을 깨운다
  const n = world().tick(60 * 20)
  const s = n.list.find((x) => n.isAsleep(x))
  assert.ok(s, '새벽엔 누군가 자고 있다')
  assert.equal(n.touch(s.id, 'toy').reason, '자는 중이다')
  const wakes = n.stats.chars[s.id].wakeTimes.length
  assert.ok(n.touch(s.id, 'wake').ok)
  assert.ok(!n.isAsleep(s), '깨우면 바로 일어난다')
  assert.equal(n.stats.chars[s.id].wakeTimes.length, wakes, '억지로 깬 건 기상 통계에 안 들어간다')
  assert.equal(n.stats.chars[s.id].woken, 1)
  n.tick(60 * 3) // 깨워도 엔진은 계속 돈다
})

test('테이→키체 상호작용에서 투닥거림이 나오지 않는다', () => {
  const w = world().tick(1440 * 7)
  assert.equal(w.stats.chars.tei.initiated.khice?.fight ?? 0, 0)
})

test('1단계 완료 기준 (시드 5개 × 7일, 기준마다 3개 이상 통과)', () => {
  // 린 편지처럼 하루 확률로 정해지는 기준은 시드 하나로는 운에 갈린다 (활동이 늘면 난수 순서가 바뀐다).
  // 24개 시드로 보면 기준 미달은 6판에 1판꼴이라, 시드 3개 중 2개는 운 나쁘면 같이 걸린다 → 5개 중 3개로
  const runs = ['c', 'a', 'b', 'd', 'e'].map((seed) => checkCriteria(world({ seed }).tick(1440 * 7)))
  const failed = runs[0].filter((_, i) => runs.filter((r) => !r[i].ok).length > 2)
  assert.deepEqual(failed, [], failed.map((f) => `${f.text} (${f.detail})`).join('\n'))
})

test('사 온 음식을 든 채로 잠들지 않는다', () => {
  for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
    const w = createWorld({ today: null, data: data(), seed })
    let carried = 0
    for (let i = 0; i < 1440 * 5; i++) {
      w.tick(1)
      for (const c of w.list) {
        if (c.carrying) carried++
        assert.ok(!(w.isAsleep(c) && c.carrying), `${seed} ${c.id} 가 ${c.carrying} 를 든 채 자고 있다 (t=${w.time})`)
      }
    }
  }
})

test('음식을 든 채 자던 예전 저장본도 다음 틱에 내려놓는다', () => {
  const w = world().tick(60)
  const k = w.chars.khice
  w.cancel(k, true)
  k.activity = { kind: 'sleep', id: 'sleep', label: '잠자기', tags: ['잠'], phase: 'do', startTick: w.time, endTick: w.time + 300, perMin: {}, interruptible: false }
  k.carrying = 'food'
  w.tick(1)
  assert.equal(k.carrying, null)
  assert.ok(w.logs.some((e) => e.text.includes('사 온 음식을')))
})

test('여럿이 나가는 외출은 정해 둔 조합으로만 (산크레드는 모모가 조를 때만 끼어든다)', () => {
  const rules = {
    '숲에서 버섯·산딸기 따기': [['khice', 'momo'], ['khice', 'tei'], ['khice', 'tei', 'momo'], ['khice'], ['momo']],
    '들꽃 꺾으러 가기': [['khice', 'tei'], ['khice', 'momo'], ['khice', 'tei', 'momo']],
    '호수에서 낚시·물수제비': [['momo'], ['tei'], ['thancred'], ['momo', 'tei'], ['momo', 'thancred'], ['tei', 'thancred'], ['momo', 'tei', 'thancred']],
  }
  const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x))
  let seen = 0
  for (const seed of ['a', 'b', 'c', 'd']) {
    const w = world({ seed, maxLogs: Infinity }).tick(1440 * 14)
    for (const e of w.logs) {
      const m = e.kind === 'outing' && e.text.match(/나갔다 \((.+)\)$/)
      if (!m || !rules[m[1]]) continue
      seen++
      // 모모가 조르면 산크레드가 따라붙을 수 있다
      const crew = e.actors.includes('momo') && !rules[m[1]].some((r) => same(r, e.actors)) ? e.actors.filter((x) => x !== 'thancred') : e.actors
      assert.ok(rules[m[1]].some((r) => same(r, crew)), `${m[1]}: ${e.actors.join('+')}`)
    }
  }
  assert.ok(seen > 10)
})

test('모모가 같이 가자고 조르면 산크레드는 따라가거나 거절한다', () => {
  let yes = 0, no = 0
  for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
    const w = world({ seed }).tick(1440 * 14)
    yes += w.stats.chars.momo.invitesAccepted ?? 0
    no += w.stats.chars.momo.invitesRefused ?? 0
  }
  assert.ok(yes > 0 && no > 0, `수락 ${yes} / 거절 ${no}`)
})

test('같이 하던 걸 마치면 그 짝과는 잠깐 각자 지낸다 (키체·테이는 20분, 나머지는 40분)', () => {
  const w = world({ seed: 'a' })
  const ended = {}
  const prev = {}
  for (let i = 0; i < 1440 * 4; i++) {
    w.tick(1)
    for (const c of w.list) {
      const a = c.activity
      const key = a?.kind === 'interaction' ? [c.id, a.partner].sort().join('-') : null
      if (prev[c.id] && prev[c.id] !== key) ended[prev[c.id]] = w.time
      if (key && prev[c.id] !== key && ended[key] != null) {
        const gap = w.time - ended[key]
        const min = key === 'khice-tei' ? 20 : 40
        if (!w.interactions.get(a.id)?.sleep && !w.interactions.get(a.id)?.fixedOutcome) assert.ok(gap >= min, `${key} ${a.id} ${gap}분 만에 또`)
      }
      prev[c.id] = key
    }
  }
})
