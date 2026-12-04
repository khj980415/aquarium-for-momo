import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildGraph, findPath } from '../src/engine/movement.js'
import { data } from './helpers.js'

test('BFS 경로: 2층 방 → 지하 훈련 공간', () => {
  const g = buildGraph(data().places)
  assert.deepEqual(findPath(g, 'room_couple', 'training'), ['stairs_up', 'hall', 'stairs_down', 'training'])
  assert.deepEqual(findPath(g, 'hall', 'hall'), [])
  assert.equal(findPath(g, 'hall', 'nowhere'), null)
})
