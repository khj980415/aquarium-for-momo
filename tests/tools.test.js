import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { toolRuns, bubblesFor } from '../src/stage/tools.js'

describe('손에 든 도구', () => {
  it('서서 요리할 때만 도구가 생긴다', () => {
    assert.ok(toolRuns('khice', 'stand', 'cook').length > 0)
    assert.equal(toolRuns('khice', 'sit', 'cook').length, 0)
    assert.equal(toolRuns('khice', 'stand', 'read_book').length, 0)
  })
  it('도구는 그림 칸 안에 있다', () => {
    for (const c of ['khice', 'tei', 'momo', 'thancred']) for (const a of ['cook', 'cook_dinner', 'bake_cookies', 'wash'])
      for (const [x, y, w] of toolRuns(c, 'stand', a)) assert.ok(x >= 0 && y >= 0 && x + w <= 72 && y < 96, `${c} ${a}`)
  })
  it('씻을 때 비눗방울', () => {
    assert.equal(bubblesFor('stand', 'wash'), true)
    assert.equal(bubblesFor('stand', 'cook'), false)
  })
})
