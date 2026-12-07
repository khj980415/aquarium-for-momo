// 화면에서만 쓰는 겹침 풀기. 순수 함수 (시뮬레이션 결과에는 영향 없음).

import { ROOMS, STAIR } from './layout.js'
import { FLIGHTS } from './routes.js'

export const MIN_GAP = 34 // 캐릭터 사이 최소 가로 간격 (무대 px)
const SAME_FLOOR = 24 // 발 높이 차이가 이 안이면 같은 바닥으로 본다
const WALL_PAD = 14 // 벌릴 때 방 벽에서 이만큼은 떨어뜨린다 (몸 반 폭)
const STAIR_LOW = STAIR.x + 6 // routes.js 의 계단 양 끝 x 와 같다
const STAIR_HIGH = STAIR.x + STAIR.w - 6

/**
 * 같은 바닥에서 너무 가까운 캐릭터들을 옆으로 벌린다 (같이 걸어갈 때 한 명이 가려지지 않게).
 * items: [{ id, x, y, group?, min?, max?, fixed? }] (y = 발 위치) → { id: dx }. fixed 는 움직이지 않고 나머지가 비켜 선다
 * group 이 있으면 같은 group 끼리만 벌리고(없으면 발 높이로 같은 바닥끼리), min~max 가 있으면 무리째 그 안으로 밀어 넣는다.
 * 가까운 무리마다 가운데를 기준으로 MIN_GAP 간격으로 늘어세운다. 순서는 x, 같으면 id 순이라 매 프레임 뒤바뀌지 않는다.
 */
export function spreadOffsets(items, gap = MIN_GAP) {
  const out = Object.fromEntries(items.map((it) => [it.id, 0]))
  const rows = []
  for (const it of [...items].sort((a, b) => a.y - b.y)) {
    if (it.group === null) continue // 벌리지 않는 사람 (계단 위 등)
    const row = it.group !== undefined ? rows.find((r) => r.group === it.group) : rows.find((r) => r.group === undefined && Math.abs(r.y - it.y) <= SAME_FLOOR)
    if (row) row.items.push(it)
    else rows.push({ y: it.y, group: it.group, items: [it] })
  }
  for (const row of rows) {
    const sorted = row.items.sort((a, b) => a.x - b.x || (a.id < b.id ? -1 : 1))
    // 가까운 것끼리 묶는다
    const clusters = []
    for (const it of sorted) {
      const last = clusters[clusters.length - 1]
      if (last && it.x - last[last.length - 1].x < gap) last.push(it)
      else clusters.push([it])
    }
    for (const cl of clusters) {
      if (cl.length < 2) continue
      let mid = cl.reduce((s, it) => s + it.x, 0) / cl.length
      // 벽 너머로 밀지 않게 무리째 방 안으로 (방이 좁아 다 못 들어가면 가운데 정렬)
      const half = ((cl.length - 1) / 2) * gap
      const lo = Math.max(...cl.map((it) => it.min ?? -Infinity)), hi = Math.min(...cl.map((it) => it.max ?? Infinity))
      if (hi - lo < 2 * half) mid = (lo + hi) / 2
      else mid = Math.min(Math.max(mid, lo + half), hi - half)
      // 누워 있는 사람(fixed)은 그 자리 그대로 두고 나머지가 양옆으로 비켜 선다
      const fixed = cl.filter((it) => it.fixed)
      if (fixed.length) {
        const fl = fixed[0].x, fr = fixed[fixed.length - 1].x
        const free = cl.filter((it) => !it.fixed)
        const left = free.filter((it) => it.x < (fl + fr) / 2), right = free.filter((it) => it.x >= (fl + fr) / 2)
        left.reverse().forEach((it, i) => { out[it.id] = fl - (i + 1) * gap - it.x })
        right.forEach((it, i) => { out[it.id] = fr + (i + 1) * gap - it.x })
        continue
      }
      cl.forEach((it, i) => { out[it.id] = mid + (i - (cl.length - 1) / 2) * gap - it.x })
    }
  }
  return out
}

/** 발 위치가 있는 방 (바닥 높이가 맞고 가로로 안에 있으면). 없으면 null */
export function roomAtFoot(x, y) {
  for (const [id, r] of Object.entries(ROOMS)) if (x >= r.x && x <= r.x + r.w && Math.abs(y - (r.y + r.h)) < 2) return id
  return null
}

/** 계단 칸 위(바닥이 아닌 곳)에 있으면 그 계단. 없으면 null */
export function flightAt(x, y) {
  if (x < STAIR_LOW - 1 || x > STAIR_HIGH + 1) return null
  for (const [id, f] of Object.entries(FLIGHTS)) if (y > f.top + 0.5 && y < f.bottom - 0.5) return id
  return null
}

/**
 * 무대 위 한 사람을 spreadOffsets 항목으로. 걷는 사람끼리, 멈춘 사람끼리만 벌린다:
 * 지나가는 사람이 앉거나 누워 있는 사람을 밀어내지 않는다 (지나갈 땐 앞으로 스쳐 지나간다).
 * 같은 방 안에서만 벌리고 방 벽 안쪽으로 가둔다. 계단 위에서는 벌리지 않는다 (옆으로 밀면 허공에 뜬다).
 */
export function stageItem(id, x, y, walking, lying = false) {
  if (flightAt(x, y)) return { id, x, y, group: null }
  const room = roomAtFoot(x, y)
  const fixed = lying || undefined // 침대·소파에 누운 사람은 밀지 않는다
  if (!room) return { id, x, y, group: `${Math.round(y)}:${walking ? 'walk' : 'still'}`, fixed } // 계단참 등 방 밖 바닥: 층(발 높이)마다 따로
  const r = ROOMS[room]
  return { id, x, y, group: `${room}:${walking ? 'walk' : 'still'}`, min: r.x + WALL_PAD, max: r.x + r.w - WALL_PAD, fixed }
}

/**
 * 부드럽게 따라가던 벌림 값 dx 를 실제로 얼마나 쓸지. 계단 위에서는 0 (허공에 뜨지 않게),
 * 계단 바로 앞 바닥에서는 계단 끝까지 남은 거리만큼만 (계단에 올라서는 순간 툭 끊기지 않게), 방 안이면 벽 안쪽까지.
 */
export function fitOffset(x, y, dx) {
  if (!dx || flightAt(x, y)) return 0
  for (const f of Object.values(FLIGHTS)) {
    const ex = Math.abs(y - f.bottom) < 2 ? STAIR_LOW : Math.abs(y - f.top) < 2 ? STAIR_HIGH : null
    if (ex == null) continue
    const near = Math.abs(x - ex)
    if (near < MIN_GAP) dx = Math.sign(dx) * Math.min(Math.abs(dx), near)
  }
  const room = roomAtFoot(x, y)
  if (room) {
    const r = ROOMS[room]
    // 벽 쪽으로 미는 만큼만 줄인다 (원래 벽에 붙어 서 있던 사람을 반대로 끌어오지는 않는다)
    dx = dx > 0 ? Math.max(0, Math.min(dx, r.x + r.w - WALL_PAD - x)) : Math.min(0, Math.max(dx, r.x + WALL_PAD - x))
  }
  return dx
}

/**
 * 말풍선이 서로 가리지 않게 자리를 잡는다.
 * bubbles: [{ id, x, bottom, w, h }] (x = 가운데, bottom = 꼬리 끝 높이) → [{ ...b, x, bottom, lift }]
 * 머리 높이가 낮은(화면 아래쪽) 것부터 놓고, 이미 놓인 풍선과 겹치면 그 위로 올린다. lift 는 올라간 거리 (꼬리를 늘려 그린다).
 * 무대 밖으로 나가면 가로로 밀어 넣는다. fixed: 피해야 할 고정 상자 [{ x, bottom, w, h }].
 * minY: 무대 위쪽 끝. 위로 쌓다가 여기를 넘으면 옆으로 비켜 놓고, 그래도 자리가 없으면 위쪽 끝에 붙인다.
 */
export function placeBubbles(bubbles, { minX = 0, maxX = Infinity, minY = -Infinity, pad = 4, fixed = [] } = {}) {
  const placed = [...fixed] // 움직이지 않는 것 (아이콘 풍선 등) — 피해서 놓는다
  const own = []
  const clampX = (x, w) => Math.min(Math.max(x, minX + w / 2), maxX - w / 2)
  const hitAt = (x, bottom, b) => placed.find((p) => Math.abs(p.x - x) < (p.w + b.w) / 2 + pad && bottom > p.bottom - p.h - pad && bottom - b.h < p.bottom + pad)
  // x 에서 겹치지 않을 때까지 위로 올린 높이
  const stackAt = (x, b) => {
    let bottom = b.bottom
    for (let guard = 0; guard < placed.length + 1; guard++) {
      const hit = hitAt(x, bottom, b)
      if (!hit) break
      bottom = hit.bottom - hit.h - pad
    }
    return bottom
  }
  const order = [...bubbles].sort((a, b) => b.bottom - a.bottom || a.x - b.x || (a.id < b.id ? -1 : 1))
  for (const b of order) {
    const x0 = clampX(b.x, b.w)
    let x = x0
    let bottom = stackAt(x0, b)
    if (bottom - b.h < minY) {
      // 위가 막혔다: 겹치는 상자 양옆에서 위로 넘치지 않는 가장 가까운 자리를 찾는다
      const tries = placed.flatMap((p) => [p.x - (p.w + b.w) / 2 - pad, p.x + (p.w + b.w) / 2 + pad])
        .map((cx) => clampX(cx, b.w))
        .sort((p, q) => Math.abs(p - x0) - Math.abs(q - x0))
      const ok = tries.map((cx) => ({ cx, bt: stackAt(cx, b) })).find((t) => t.bt - b.h >= minY)
      if (ok) { x = ok.cx; bottom = ok.bt } else bottom = Math.min(b.bottom, minY + b.h)
    }
    const p = { ...b, x, bottom, lift: b.bottom - bottom }
    placed.push(p)
    own.push(p)
  }
  const byId = Object.fromEntries(own.map((p) => [p.id, p]))
  return bubbles.map((b) => byId[b.id])
}
