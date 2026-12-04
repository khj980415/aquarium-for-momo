// 엔진 스냅샷 → 무대 위 목표 좌표·포즈. 순수 함수.
import { nodeAnchor, objectAnchor, SIT_OBJECTS, OBJECTS } from './layout.js'

// 가구 위에 올라가는 높이 (눕기·앉기)
const LIFT = { bed: { lie: 30 }, sofa: { lie: 22, sit: 14 } }

const lerp = (a, b, t) => a + (b - a) * t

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
    if (c.moving) {
      const a = nodeAnchor(c.moving.from)
      const b = nodeAnchor(c.moving.to)
      p = { x: lerp(a.x, b.x, c.moving.progress), y: lerp(a.y, b.y, c.moving.progress) }
    } else if (c.node === 'outside') {
      p = nodeAnchor('outside')
    } else {
      p = (c.object && objectAnchor(c.node, c.object)) || nodeAnchor(c.node)
      const key = `${c.node}:${c.object ?? '-'}`
      ;(groups[key] ??= []).push(c.id)
    }
    const kind = c.object && !c.moving ? OBJECTS[`${c.node}:${c.object}`]?.kind : null
    const lift = (kind && LIFT[kind]?.[pose]) ?? 0
    out[c.id] = { ...p, y: p.y - lift, pose, hidden: c.node === 'outside' }
  }
  // 같은 자리에 겹치면 옆으로 벌린다
  for (const ids of Object.values(groups)) {
    if (ids.length < 2) continue
    const gap = 52
    ids.forEach((id, i) => { out[id].x += (i - (ids.length - 1) / 2) * gap })
  }
  return out
}
