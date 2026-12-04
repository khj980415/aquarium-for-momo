import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateData } from '../src/engine/validate.js'
import { data, clone } from './helpers.js'

test('기본 데이터는 오류가 없다', () => {
  const { errors } = validateData(data())
  assert.deepEqual(errors, [])
})

test('잘못된 키를 잡는다', () => {
  const d = clone(data())
  d.actions[0].plcae = 'hall'
  const { errors } = validateData(d)
  assert.ok(errors.some((e) => e.includes('알 수 없는 키 "plcae"')), errors.join('\n'))
})

test('없는 장소 참조를 잡는다', () => {
  const d = clone(data())
  d.actions.find((a) => a.id === 'read_book').place = 'library'
  const { errors } = validateData(d)
  assert.ok(errors.some((e) => e.includes('장소 "library"') && e.includes('places.json 에 없습니다')), errors.join('\n'))
})

test('없는 오브젝트를 잡는다', () => {
  const d = clone(data())
  d.actions.find((a) => a.id === 'read_book').object = 'piano'
  const { errors } = validateData(d)
  assert.ok(errors.some((e) => e.includes('오브젝트 "piano"')), errors.join('\n'))
})

test('범위를 벗어난 수치를 잡는다', () => {
  const d = clone(data())
  d.characters.characters[0].traits.활력 = 150
  d.actions.find((a) => a.id === 'read_book').duration = [90, 30]
  const { errors } = validateData(d)
  assert.ok(errors.some((e) => e.includes('traits.활력: 0~100 범위를 벗어났습니다')), errors.join('\n'))
  assert.ok(errors.some((e) => e.includes('최소(90)가 최대(30)보다 큽니다')), errors.join('\n'))
})

test('없는 특성·시그니처·캐릭터 참조를 잡는다', () => {
  const d = clone(data())
  d.characters.characters[0].quirks.push({ id: 'can_fly', params: {} })
  d.characters.characters[0].signature.push('fly_away')
  d.characters.relations.push({ from: 'khice', to: 'ryne', affection: 10 })
  const { errors } = validateData(d)
  assert.ok(errors.some((e) => e.includes('엔진에 없는 특성 "can_fly"')))
  assert.ok(errors.some((e) => e.includes('행동 "fly_away"') && e.includes('actions.json 에 없습니다')))
  assert.ok(errors.some((e) => e.includes('to "ryne"') && e.includes('없는 캐릭터입니다')))
})

test('없는 시간대·욕구·성격 축을 잡는다', () => {
  const d = clone(data())
  const a = d.actions.find((x) => x.id === 'read_book')
  a.time = ['새벽']
  a.effects.행복 = 3
  a.traits.용기 = 0.5
  const { errors } = validateData(d)
  assert.ok(errors.some((e) => e.includes('없는 시간대 "새벽"')))
  assert.ok(errors.some((e) => e.includes('없는 욕구 "행복"')))
  assert.ok(errors.some((e) => e.includes('없는 성격 축 "용기"')))
})

test('대사 토큰 오류를 잡는다', () => {
  const d = clone(data())
  d.lines.read_book.khice = ['{who}이(가) 읽는다']
  const { errors } = validateData(d)
  assert.ok(errors.some((e) => e.includes('알 수 없는 토큰 {who}')))
})
