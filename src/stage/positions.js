// 엔진 스냅샷 → 무대 위 목표 좌표·포즈. 순수 함수.
import { nodeAnchor, objectAnchor, SIT_OBJECTS, OBJECTS } from './layout.js'
import { edgeRoute, pointOnRoute } from './routes.js'
import { actPoseFor } from '../sprites.js'

// 가구 위에 올라가는 높이 (눕기·앉기)
const LIFT = { bed: { lie: 30 }, sofa: { lie: 22, sit: 14 } }

export function poseOf(c) {
  if (c.asleep || (c.activity?.id === 'nap' && c.activity.phase === 'do')) return 'lie'
  if (c.moving) return 'walk'
  if (c.activity?.phase === 'do' && SIT_OBJECTS.includes(c.object)) return 'sit'
  return 'stand'
}

export function computeTargets(snapshot) {
  const out = {}
  const groups = {}
  for (const c of snapshot.chars) {
    const pose = poseOf(c)
    let p
    let move = null
    if (c.moving) {
      // 바닥과 계단을 따라 걷는다 (직선으로 벽을 뚫지 않게)
      move = { from: c.moving.from, to: c.moving.to, t: c.moving.progress, rest: c.moving.rest ?? [] }
      p = pointOnRoute(edgeRoute(move.from, move.to), move.t)
    } else if (c.node === 'outside') {
      p = nodeAnchor('outside')
    } else {
      p = (c.object && objectAnchor(c.node, c.object)) || nodeAnchor(c.node)
      const key = `${c.node}:${c.object ?? '-'}`
      ;(groups[key] ??= []).push(c.id)
    }
    const kind = c.object && !c.moving ? OBJECTS[`${c.node}:${c.object}`]?.kind : null
    const lift = (kind && LIFT[kind]?.[pose]) ?? 0
    const act = c.activity?.phase === 'do' ? actPoseFor(c.id, pose, c.activity.id) : null
    out[c.id] = { ...p, y: p.y - lift, baseY: p.y, pose, act, hidden: c.node === 'outside', move }
  }
  // 같은 자리에 겹치면 옆으로 벌린다
  for (const ids of Object.values(groups)) {
    if (ids.length < 2) continue
    const gap = 52
    ids.forEach((id, i) => { out[id].x += (i - (ids.length - 1) / 2) * gap })
  }
  return out
}
