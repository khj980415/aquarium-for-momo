// 엔진 스냅샷 → 무대 위 목표 좌표·포즈. 순수 함수.
import { nodeAnchor, objectAnchor, SIT_OBJECTS, OBJECTS } from './layout.js'
import { edgeRoute, pointOnRoute } from './routes.js'
import { actPoseFor } from '../sprites.js'

// 가구 위에 올라가는 높이 (눕기·앉기)
// 무릎베개 때 누운 사람 몸 가운데 ~ 앉은 사람 사이 거리
const LAP_OFFSET = 24

const LIFT = { bed: { lie: 30 }, sofa: { lie: 22, sit: 14 } }

// 무릎베개: 먼저 청한 사람(initiator)이 상대 무릎을 베고 눕는다. 무릎을 내준 사람은 앉아 있다
const LAP_ACTS = ['lap_pillow']
const isLapSleeper = (c) => LAP_ACTS.includes(c.activity?.id) && c.activity.phase === 'do' && c.activity.role === 'initiator'

export function poseOf(c) {
  if (c.asleep || (c.activity?.id === 'nap' && c.activity.phase === 'do') || isLapSleeper(c)) return 'lie'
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
  // 무릎베개: 누운 사람 머리가 앉은 사람 무릎 위에 오게 붙이고, 머리를 그쪽으로 돌린다
  for (const c of snapshot.chars) {
    if (!isLapSleeper(c) || c.moving) continue
    const lap = out[c.activity.partner]
    const partner = snapshot.chars.find((o) => o.id === c.activity.partner)
    if (!lap || !partner || partner.moving || partner.node !== c.node || partner.object !== c.object) continue
    const me = out[c.id]
    const dir = me.x <= lap.x ? 1 : -1 // 누운 그림은 오른쪽이 머리
    me.x = lap.x - dir * LAP_OFFSET
    me.face = dir
    me.lap = true
    lap.lap = true
  }
  return out
}
