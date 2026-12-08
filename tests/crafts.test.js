import { test } from 'node:test'
import assert from 'node:assert/strict'
import { world, clone } from './helpers.js'

const KINDS = ['clothes', 'doll', 'hanky']

test('키체 바느질: 2주 지나면 작품이 몇 개 쌓이고, 종류는 옷·인형·자수 손수건 중 하나', () => {
  // 한 시드만 보면 기분·걸음 같은 작은 규칙 변화에도 RNG 흐름이 바뀌어 1~5개로 흔들린다 → 세 시드 평균 2개 이상
  const totals = ['b', 'c'].map((seed) => {
    const kk = world({ seed }).tick(1440 * 14).chars.khice
    return Object.values(kk.crafts.counts).reduce((a, b) => a + b, 0)
  })
  const w = world({ seed: 'a' }).tick(1440 * 14)
  const k = w.chars.khice
  const total = Object.values(k.crafts.counts).reduce((a, b) => a + b, 0)
  totals.push(total)
  assert.ok(total >= 1 && totals.reduce((a, b) => a + b, 0) >= 6, `작품 ${totals.join('/')}개`)
  for (const id of Object.keys(k.crafts.counts)) assert.ok(KINDS.includes(id), id)
  assert.equal(k.outfit, k.crafts.counts.clothes ?? 0) // 옷차림 = 지은 옷 수
  assert.ok(w.logs.some((l) => l.kind === 'complete' && /완성했다! \(.+ \d+(벌|개|장)째\)/.test(l.text)))
})

test('카드용 스냅샷: 키체에게만 작품 수가 실린다', () => {
  const w = world({ seed: 'a' }).tick(1440 * 7)
  const snap = w.snapshot()
  const k = snap.chars.find((c) => c.id === 'khice')
  assert.deepEqual(k.crafts.items.map((x) => x.id), KINDS)
  assert.equal(k.crafts.total, k.crafts.items.reduce((a, x) => a + x.n, 0))
  for (const c of snap.chars.filter((c) => c.id !== 'khice')) assert.equal(c.crafts, null)
})

test('저장·불러오기에 작품 수가 남고, 작품 세기 전 세이브는 지은 옷 수를 옷으로 옮긴다', () => {
  const w = world({ seed: 'a' }).tick(1440 * 10)
  const s = w.exportState()
  const w2 = world({ seed: 'a' }); w2.importState(clone(s))
  assert.deepEqual(w2.chars.khice.crafts, w.chars.khice.crafts)

  const old = clone(s)
  for (const c of old.chars) { delete c.crafts; if (c.id === 'khice') { c.outfit = 3; c.progress = { sew_clothes: 200 } } }
  const w3 = world({ seed: 'a' }); w3.importState(old)
  assert.deepEqual(w3.chars.khice.crafts.counts, { clothes: 3 })
  assert.equal(w3.chars.khice.crafts.next.sew_clothes, 'clothes') // 짓던 시간은 옷으로 이어서
})
