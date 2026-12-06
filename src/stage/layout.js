// 돌의 집 단면 좌표. 화면 전용 — 엔진은 모른다.
// 다락방이 생기면서 위로 늘렸다: viewBox 는 (0, top) 에서 시작하는 1000 × h
export const STAGE = { w: 1000, h: 790, top: -150 }
// 지붕: 처마 (20, 74) ~ 꼭대기 (500, ROOF_PEAK) ~ (980, 74)
export const ROOF_PEAK = -150
export const STAIR = { x: 480, w: 80 }
export const GROUND_Y = 420

export const ROOMS = {
  attic: { x: 300, y: -50, w: 400, h: 110 },
  room_couple: { x: 40, y: 70, w: 440, h: 170 },
  room_thancred: { x: 560, y: 70, w: 400, h: 170 },
  entrance: { x: 40, y: 250, w: 100, h: 170 },
  hall: { x: 140, y: 250, w: 340, h: 170 },
  kitchen: { x: 560, y: 250, w: 220, h: 170 },
  meeting: { x: 780, y: 250, w: 180, h: 170 },
  storage: { x: 40, y: 430, w: 440, h: 170 },
  training: { x: 560, y: 430, w: 400, h: 170 },
}
export const BASEMENT = ['storage', 'training']

// 오브젝트: 방마다 id가 겹칠 수 있어서 "방:오브젝트"로 찾는다
export const OBJECTS = {
  'attic:bed_small': { x: 640, w: 96, h: 30, kind: 'bed' },
  'attic:easel': { x: 345, w: 44, h: 70, kind: 'easel' },
  'attic:window_round': { x: 445, w: 40, h: 40, kind: 'roundwin', wall: true },
  'room_couple:bed_double': { x: 140, w: 150, h: 30, kind: 'bed' },
  'room_couple:sewing_table': { x: 300, w: 70, h: 36, kind: 'sewing' },
  'room_couple:wash_basin': { x: 425, w: 46, h: 46, kind: 'basin' },
  'room_thancred:bed': { x: 880, w: 110, h: 30, kind: 'bed' },
  'room_thancred:desk': { x: 660, w: 80, h: 38, kind: 'desk' },
  'hall:fireplace': { x: 192, w: 70, h: 84, kind: 'fireplace' },
  'hall:sofa': { x: 312, w: 110, h: 36, kind: 'sofa' },
  'hall:window': { x: 410, w: 60, h: 64, kind: 'window', wall: true },
  // 크리스마스 트리 자리 (12월에 꾸미면 생긴다, 그 전엔 빈 구석)
  'hall:tree': { x: 452, w: 46, h: 80, kind: 'xmas_tree' },
  'kitchen:stove': { x: 605, w: 60, h: 56, kind: 'stove' },
  'kitchen:dining_table': { x: 715, w: 90, h: 34, kind: 'table' },
  'meeting:map_table': { x: 845, w: 100, h: 36, kind: 'maptable' },
  'meeting:desk': { x: 930, w: 44, h: 38, kind: 'desk' },
  'storage:crates': { x: 150, w: 120, h: 52, kind: 'crates' },
  'storage:weapon_rack': { x: 380, w: 64, h: 74, kind: 'rack' },
  'training:dummy': { x: 760, w: 34, h: 76, kind: 'dummy' },
  'entrance:door': { x: 80, w: 52, h: 104, kind: 'door' },
}
export const SIT_OBJECTS = ['easel', 'sofa', 'dining_table', 'desk', 'sewing_table', 'fireplace', 'map_table']
// 2층 방 창문(장식) — 시간대 빛을 보여준다
export const DECOR_WINDOWS = [
  { room: 'room_couple', x: 220 },
  { room: 'room_thancred', x: 770 },
  { room: 'kitchen', x: 680 },
]

export const floorY = (room) => ROOMS[room].y + ROOMS[room].h

export function nodeAnchor(node) {
  if (node === 'stairs_attic') return { x: 520, y: 150 }
  if (node === 'stairs_up') return { x: 520, y: 330 }
  if (node === 'stairs_down') return { x: 520, y: 510 }
  if (node === 'outside') return { x: -60, y: GROUND_Y }
  const r = ROOMS[node]
  if (!r) return { x: 500, y: 420 }
  return { x: r.x + r.w / 2, y: r.y + r.h }
}

export function objectAnchor(room, object) {
  const o = OBJECTS[`${room}:${object}`]
  if (!o) return null
  return { x: o.x, y: floorY(room) }
}
