import { test } from 'node:test'
import assert from 'node:assert/strict'
import { world } from './helpers.js'

// B 묶음: 여럿이 모이는 활동 (노래 듣기 · 보드게임 · 다 같이 저녁)

const gathers = (w) => w.logs.filter((e) => e.kind === 'gather')

test('키체가 저녁에 노래하면 홀로 사람들이 모여들고, 모인 사람은 키체 옆에서 듣는다', () => {
  const w = world({ seed: 'd' })
  let seen = 0
  for (let i = 0; i < 1440 * 7; i++) {
    w.tick(1)
    const k = w.chars.khice
    if (k.activity?.id !== 'sing_for_all' || k.activity.phase !== 'do') continue
    for (const o of w.list) {
      const a = o.activity
      if (a?.id === 'hear_song_all' && a.phase === 'do') {
        assert.equal(a.host, 'khice')
        assert.equal(o.node, k.node)
        seen++
      }
    }
  }
  assert.ok(seen > 0, '노래 듣는 사람이 한 번도 없다')
  assert.ok(gathers(w).some((e) => e.text.includes('노래를 들으러')))
})

test('모임은 저녁(늦어도 22시 전)에만, 같은 모임은 하루에 한 번만 열린다', () => {
  for (const seed of ['a', 'b', 'c']) {
    const w = world({ seed })
    w.maxLogs = 100000
    w.tick(1440 * 10)
    const byDay = {}
    for (const e of gathers(w)) {
      const h = +e.hhmm.slice(0, 2)
      assert.ok(h >= 17 && h < 22, `${seed} ${e.hhmm} ${e.text}`) // 저녁 차리기가 21시를 넘겨 끝나면 그때 먹는다
      const k = `${e.day}:${e.text.split(' ')[0]}:${e.text.includes('노래') ? 'song' : e.text.includes('보드게임') ? 'board' : 'dinner'}`
      byDay[`${e.day}:${k.split(':')[2]}`] = (byDay[`${e.day}:${k.split(':')[2]}`] ?? 0) + 1
    }
    for (const [k, n] of Object.entries(byDay)) assert.equal(n, 1, `${seed} ${k} ${n}번`)
  }
})

test('저녁을 차리면 다 같이 식탁에 앉고, 같이 먹은 사람은 배가 찬다', () => {
  const w = world({ seed: 'a' })
  w.maxLogs = 100000
  let fed = 0
  for (let i = 0; i < 1440 * 7; i++) {
    const before = Object.fromEntries(w.list.map((c) => [c.id, c.activity?.id === 'join_dinner' && c.activity.phase === 'do' ? c.needs.배부름 : null]))
    w.tick(1)
    for (const c of w.list) if (before[c.id] != null && c.activity?.id === 'join_dinner' && c.needs.배부름 > before[c.id]) fed++
  }
  assert.ok(gathers(w).some((e) => e.text.includes('저녁 식탁')))
  assert.ok(fed > 0)
})

test('모임 중인 사람에게는 다른 사람이 말 걸러 와서 끊지 않는다', () => {
  const w = world({ seed: 'd' })
  for (let i = 0; i < 1440 * 7; i++) {
    const was = Object.fromEntries(w.list.map((c) => [c.id, c.activity?.noDisturb && c.activity.phase === 'do' && c.activity.endTick > w.time + 1 ? c.activity.id : null]))
    w.tick(1)
    for (const c of w.list) {
      if (!was[c.id] || c.activity?.id === was[c.id]) continue
      assert.notEqual(c.activity?.kind, 'interaction', `${c.id} ${was[c.id]} → ${c.activity?.id}`)
    }
  }
})

test('모임 상태는 저장했다 불러와도 이어진다', () => {
  const w = world({ seed: 'd' })
  w.tick(1440 * 2 + 18 * 60)
  const s = w.exportState()
  const w2 = world({ seed: 'd' })
  w2.importState(JSON.parse(JSON.stringify(s)))
  w.tick(600); w2.tick(600)
  assert.deepEqual(w2.logs.slice(-30).map((e) => e.text), w.logs.slice(-30).map((e) => e.text))
})
