// 화면에서만 쓰는 겹침 풀기. 순수 함수 (시뮬레이션 결과에는 영향 없음).

export const MIN_GAP = 34 // 캐릭터 사이 최소 가로 간격 (무대 px)
const SAME_FLOOR = 24 // 발 높이 차이가 이 안이면 같은 바닥으로 본다

/**
 * 같은 바닥에서 너무 가까운 캐릭터들을 옆으로 벌린다 (같이 걸어갈 때 한 명이 가려지지 않게).
 * items: [{ id, x, y }] (y = 발 위치) → { id: dx }
 * 가까운 무리마다 가운데를 기준으로 MIN_GAP 간격으로 늘어세운다. 순서는 x, 같으면 id 순이라 매 프레임 뒤바뀌지 않는다.
 */
export function spreadOffsets(items, gap = MIN_GAP) {
  const out = Object.fromEntries(items.map((it) => [it.id, 0]))
  const rows = []
  for (const it of [...items].sort((a, b) => a.y - b.y)) {
    const row = rows.find((r) => Math.abs(r.y - it.y) <= SAME_FLOOR)
    if (row) row.items.push(it)
    else rows.push({ y: it.y, items: [it] })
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
      const mid = cl.reduce((s, it) => s + it.x, 0) / cl.length
      cl.forEach((it, i) => { out[it.id] = mid + (i - (cl.length - 1) / 2) * gap - it.x })
    }
  }
  return out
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
