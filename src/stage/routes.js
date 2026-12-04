// 이동 경로: 두 지점 사이를 바닥과 계단을 따라 걷는 꺾은선. 순수 함수 (화면 전용, 엔진은 모른다)
// 계단 칸은 왼쪽 아래 → 오른쪽 위로 올라간다 (StoneStage 의 stairPath 와 같은 방향)
import { STAIR, nodeAnchor } from './layout.js'

const LOW_X = STAIR.x + 6
const HIGH_X = STAIR.x + STAIR.w - 6
// 계단 지점 = 한 층 계단(flight). top 은 위층 바닥, bottom 은 아래층 바닥
export const FLIGHTS = {
  stairs_attic: { top: 60, bottom: 240 },
  stairs_up: { top: 240, bottom: 420 },
  stairs_down: { top: 420, bottom: 600 },
}

const top = (f) => ({ x: HIGH_X, y: f.top })
const bottom = (f) => ({ x: LOW_X, y: f.bottom })
const mid = (f) => ({ x: (LOW_X + HIGH_X) / 2, y: (f.top + f.bottom) / 2 })
// 계단 위 지점에서 바닥 높이 y 쪽 끝
const endAt = (f, y) => (Math.abs(f.top - y) < Math.abs(f.bottom - y) ? top(f) : bottom(f))

export function pointOf(node) {
  return FLIGHTS[node] ? mid(FLIGHTS[node]) : nodeAnchor(node)
}

// from → to 한 칸 이동의 꺾은선
export function edgeRoute(from, to) {
  const F = FLIGHTS[from]
  const T = FLIGHTS[to]
  if (F && T) {
    // 계단끼리: 공유하는 층 바닥에서 갈아탄다
    const y = F.bottom === T.top ? F.bottom : F.top
    return [mid(F), endAt(F, y), endAt(T, y), mid(T)]
  }
  if (F) {
    const b = pointOf(to)
    return [mid(F), endAt(F, b.y), b]
  }
  if (T) {
    const a = pointOf(from)
    return [a, endAt(T, a.y), mid(T)]
  }
  return [pointOf(from), pointOf(to)]
}

const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y)
export const routeLength = (pts) => pts.slice(1).reduce((sum, p, i) => sum + dist(pts[i], p), 0)

// 꺾은선 위에서 길이 비율 t(0~1) 지점
export function pointOnRoute(pts, t) {
  if (pts.length === 1) return { ...pts[0] }
  const lens = pts.slice(1).map((p, i) => dist(pts[i], p))
  const total = lens.reduce((a, b) => a + b, 0)
  if (total === 0) return { ...pts[0] }
  let d = Math.max(0, Math.min(1, t)) * total
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const k = lens[i] ? Math.min(1, d / lens[i]) : 0
      return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * k, y: pts[i].y + (pts[i + 1].y - pts[i].y) * k }
    }
    d -= lens[i]
  }
  return { ...pts[pts.length - 1] }
}

// 꺾은선의 t0~t1 구간만 잘라 낸다
export function sliceRoute(pts, t0, t1) {
  const lens = pts.slice(1).map((p, i) => dist(pts[i], p))
  const total = lens.reduce((a, b) => a + b, 0)
  const out = [pointOnRoute(pts, t0)]
  let acc = 0
  for (let i = 0; i < lens.length; i++) {
    acc += lens[i]
    const t = total ? acc / total : 1
    if (t > t0 && t < t1) out.push({ ...pts[i + 1] })
  }
  out.push(pointOnRoute(pts, t1))
  return out
}

// 화면 프레임 사이 보간: 직전 틱 위치(a) → 이번 틱 위치(b) 를 길 따라 잇는 꺾은선.
// a, b 는 computeTargets 결과 (이동 중이면 move = { from, to, t })
export function frameRoute(a, b) {
  const am = a.move
  const bm = b.move
  if (am && bm && am.from === bm.from && am.to === bm.to && bm.t >= am.t) return sliceRoute(edgeRoute(am.from, am.to), am.t, bm.t)
  if (am && bm && am.to === bm.from) return [...sliceRoute(edgeRoute(am.from, am.to), am.t, 1), ...sliceRoute(edgeRoute(bm.from, bm.to), 0, bm.t).slice(1)]
  // 침대·소파에 올라가 있으면(baseY 보다 위) 그 자리에서 바닥으로 내려온 뒤 걷는다
  const down = (p) => [{ x: p.x, y: p.y }, { x: p.x, y: p.baseY ?? p.y }]
  const up = (p) => [{ x: p.x, y: p.baseY ?? p.y }, { x: p.x, y: p.y }]
  if (am && !bm) return [...sliceRoute(edgeRoute(am.from, am.to), am.t, 1), ...up(b)]
  if (!am && bm) return [...down(a), ...sliceRoute(edgeRoute(bm.from, bm.to), 0, bm.t)]
  // 제자리(같은 가구 위에서 자거나 앉아 있음)면 바닥까지 내려갔다 오지 않는다
  if (Math.abs(a.x - b.x) < 0.5) return [{ x: a.x, y: a.y }, { x: b.x, y: b.y }]
  return [...down(a), ...up(b)]
}

// 걷는 속도: 평지 160px/분, 계단(대각선)은 1.6배 더 걸린다. 연결 하나의 걷는 시간 = 이 값으로 계산한 분 (최소 1)
export const WALK_PX_PER_MIN = 160
export const STAIR_COST = 1.6
export function walkMinutes(from, to) {
  const r = edgeRoute(from, to)
  let cost = 0
  for (let i = 1; i < r.length; i++) {
    const l = dist(r[i - 1], r[i])
    cost += Math.abs(r[i].y - r[i - 1].y) > 0.5 ? l * STAIR_COST : l
  }
  return Math.max(1, Math.round(cost / WALK_PX_PER_MIN))
}

// 이번 칸의 남은 부분 + 남은 칸들을 이은 목적지까지의 전체 길 (현실 시각 모드에서 화면만 빨리 걸을 때 쓴다)
export function remainingRoute(move) {
  let pts = sliceRoute(edgeRoute(move.from, move.to), move.t, 1)
  let at = move.to
  for (const n of move.rest ?? []) {
    pts = [...pts, ...edgeRoute(at, n).slice(1)]
    at = n
  }
  return pts
}
export const destOf = (move) => (move.rest?.length ? move.rest[move.rest.length - 1] : move.to)
