import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeSettings, DEFAULT_SETTINGS, BUBBLE_PRESETS, CHOICES } from '../src/game/settings.js'
import { exportSave, parseSave } from '../src/game/save.js'
import { world } from './helpers.js'

test('설정: 모르는 값·빈 값은 기본값으로 돌아간다', () => {
  assert.deepEqual(normalizeSettings(null), DEFAULT_SETTINGS)
  const s = normalizeSettings({ ui: 'light', theme: 'wood', bubbles: 'loud', startSpeed: 3, extra: 1 })
  assert.equal(s.ui, 'light')
  assert.equal('theme' in s, false) // 없앤 설정(나무집)은 버린다
  assert.equal(s.bubbles, 'normal')
  assert.equal(s.startSpeed, '3')
  assert.equal('extra' in s, false)
})

test('설정: 말풍선 프리셋이 선택지마다 있다', () => {
  for (const v of CHOICES.bubbles) assert.ok(BUBBLE_PRESETS[v], v)
  assert.equal(BUBBLE_PRESETS.off.max, 0)
})

test('세이브 내보내기 → 가져오기를 하면 같은 상태로 이어진다', () => {
  const a = world()
  a.tick(600)
  const p = parseSave(exportSave(a, 3))
  assert.equal(p.speed, 3)
  const b = world({ seed: p.seed })
  b.importState(p.state)
  a.tick(120); b.tick(120)
  assert.deepEqual(b.snapshot().time, a.snapshot().time)
  assert.deepEqual(b.snapshot().chars.map((c) => c.node), a.snapshot().chars.map((c) => c.node))
})

test('세이브 가져오기: 엉뚱한 글은 한국어 오류', () => {
  assert.throws(() => parseSave('안녕'), /세이브 글을 읽지 못했어요/)
  assert.throws(() => parseSave('{"a":1}'), /돌의 집 세이브가 아닌/)
})
