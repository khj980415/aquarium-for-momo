import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
const expect = (v) => ({ toBe: (w) => assert.equal(v, w) })
import { existsSync } from 'node:fs'
import { ACT_SPRITES, ACT_POSES, actPoseFor, spriteFor } from '../src/sprites.js'

describe('행동별 포즈', () => {
  it('앉아서 하는 행동에만 붙는다', () => {
    expect(actPoseFor('khice', 'sit', 'read_book')).toBe('read')
    expect(actPoseFor('khice', 'stand', 'read_book')).toBe(null)
    expect(actPoseFor('tei', 'sit', 'sew_clothes')).toBe(null) // 테이 바느질 그림은 없음
    expect(spriteFor('momo', 'sit', 1, 'draw')).toBe('sprites/momo/draw2.png')
  })
  it('적어 둔 포즈 그림 파일이 다 있다', () => {
    const acts = new Set(Object.values(ACT_POSES))
    for (const [id, list] of Object.entries(ACT_SPRITES)) {
      for (const act of list) {
        expect(acts.has(act)).toBe(true)
        for (const n of [1, 2]) assert.ok(existsSync(`public/sprites/${id}/${act}${n}.png`), `${id}/${act}${n}`)
      }
    }
  })
})
