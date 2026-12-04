// 방 단위 지점 그래프 이동 (BFS). 타일 길찾기는 쓰지 않는다.

export const HOP_MINUTES = 2 // 걷는 시간이 적혀 있지 않은 연결의 기본값 (게임 분)
export const OUTSIDE = 'outside'
export const ENTRANCE = 'entrance'

export function buildGraph(places) {
  const adj = new Map()
  const add = (n) => { if (!adj.has(n)) adj.set(n, []) }
  for (const r of places.rooms) add(r.id)
  for (const [a, b] of places.links) {
    add(a); add(b)
    if (!adj.get(a).includes(b)) adj.get(a).push(b)
    if (!adj.get(b).includes(a)) adj.get(b).push(a)
  }
  return adj
}

// 연결마다 걷는 시간 (links 의 세 번째 값, 화면 거리로 계산해 둔 분). 양방향 같음
export function buildHopMinutes(places) {
  const m = new Map()
  for (const [a, b, min] of places.links) {
    const v = Number.isInteger(min) && min > 0 ? min : HOP_MINUTES
    m.set(`${a}>${b}`, v)
    m.set(`${b}>${a}`, v)
  }
  return m
}

/** from → to 경로. from은 빼고 to는 포함. 같은 곳이면 []. 못 가면 null */
export function findPath(adj, from, to) {
  if (from === to) return []
  if (!adj.has(from) || !adj.has(to)) return null
  const prev = new Map([[from, null]])
  const queue = [from]
  while (queue.length) {
    const cur = queue.shift()
    if (cur === to) break
    for (const n of adj.get(cur)) {
      if (!prev.has(n)) { prev.set(n, cur); queue.push(n) }
    }
  }
  if (!prev.has(to)) return null
  const path = []
  for (let n = to; n !== from; n = prev.get(n)) path.unshift(n)
  return path
}
